import type {
  FirestoreFieldsMap,
  FirestoreValue,
  WorkerBlogFaq,
  WorkerBlogPost,
  WorkerBlogReference,
  WorkerBlogSection,
  WorkerEnv,
  WorkerMediaAsset,
  WorkerSitemapBlogEntry,
} from './types';
import {
  OWNER_NAME,
  decodeBase64ToBytes,
  isValidDocId,
  isValidImageSignature,
  normalizeIsoDate,
} from './utils';

const DEFAULT_FIREBASE_PROJECT_ID = 'rapid-edge-dw2pc';
const DEFAULT_FIREBASE_DATABASE_ID =
  'ai-studio-manishkumarkashy-a1f00f7d-855d-4c08-bc0c-89ff5164cf52';
const FIRESTORE_TIMEOUT_MS = 8000;

function getFirestoreBaseUrl(env: WorkerEnv): string {
  const projectId = (env.FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_PROJECT_ID).trim();
  const databaseId = (env.FIREBASE_DATABASE_ID || DEFAULT_FIREBASE_DATABASE_ID).trim();
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents`;
}

function fsStr(fields: FirestoreFieldsMap | undefined, key: string): string {
  return (fields?.[key]?.stringValue || '').trim();
}

function fsRawStr(fields: FirestoreFieldsMap | undefined, key: string): string {
  return fields?.[key]?.stringValue || '';
}

function fsBool(fields: FirestoreFieldsMap | undefined, key: string): boolean {
  return fields?.[key]?.booleanValue === true;
}

function fsNum(fields: FirestoreFieldsMap | undefined, key: string): number | undefined {
  const val = fields?.[key];
  if (!val) return undefined;
  if (typeof val.doubleValue === 'number' && Number.isFinite(val.doubleValue)) {
    return val.doubleValue;
  }
  if (typeof val.integerValue === 'string' && val.integerValue.trim() !== '') {
    const parsed = Number(val.integerValue);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function fsStrList(fields: FirestoreFieldsMap | undefined, key: string): string[] {
  const values = fields?.[key]?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  return values
    .map((v: FirestoreValue) => (v.stringValue || '').trim())
    .filter(Boolean);
}

function fsMapList(fields: FirestoreFieldsMap | undefined, key: string): FirestoreFieldsMap[] {
  const values = fields?.[key]?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  const maps: FirestoreFieldsMap[] = [];
  for (const v of values) {
    if (v.mapValue?.fields) {
      maps.push(v.mapValue.fields);
    }
  }
  return maps;
}

function decodeSections(fields: FirestoreFieldsMap): WorkerBlogSection[] {
  const rawMaps = fsMapList(fields, 'sections');
  return rawMaps
    .map((m, idx): WorkerBlogSection => {
      const level = fsStr(m, 'headingLevel') === 'h3' ? 'h3' : 'h2';
      const heading = fsStr(m, 'heading');
      const body = fsRawStr(m, 'body');
      const id = fsStr(m, 'id') || `section-${idx + 1}`;
      const imageUrl = fsStr(m, 'imageUrl') || undefined;
      const imageAlt = fsStr(m, 'imageAlt') || undefined;
      const imageCaption = fsStr(m, 'imageCaption') || undefined;
      return {
        id,
        headingLevel: level,
        heading,
        body,
        imageUrl,
        imageAlt,
        imageCaption,
      };
    })
    .filter((s) => Boolean(s.heading || s.body.trim()));
}

function decodeFaqs(fields: FirestoreFieldsMap): WorkerBlogFaq[] {
  const rawMaps = fsMapList(fields, 'faqs');
  return rawMaps
    .map((m): WorkerBlogFaq => ({
      question: fsStr(m, 'question'),
      answer: fsStr(m, 'answer'),
    }))
    .filter((f) => Boolean(f.question && f.answer));
}

function decodeReferences(fields: FirestoreFieldsMap): WorkerBlogReference[] {
  const rawMaps = fsMapList(fields, 'references');
  return rawMaps
    .map((m): WorkerBlogReference => {
      const rawRel = fsStr(m, 'rel');
      const rel: WorkerBlogReference['rel'] =
        rawRel === 'nofollow' || rawRel === 'sponsored' ? rawRel : 'default';
      const newTabVal = m.newTab?.booleanValue;
      return {
        title: fsStr(m, 'title'),
        url: fsStr(m, 'url'),
        note: fsStr(m, 'note') || undefined,
        rel,
        newTab: newTabVal !== false,
      };
    })
    .filter((r) => Boolean(r.title && r.url));
}

/**
 * Queries published, non-noindex blog posts from Firestore via public REST API (no secrets required).
 * Returns null if Firestore cannot be reached so callers can degrade gracefully.
 */
export async function fetchPublishedBlogEntries(
  env: WorkerEnv
): Promise<WorkerSitemapBlogEntry[] | null> {
  const url = `${getFirestoreBaseUrl(env)}:runQuery`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(FIRESTORE_TIMEOUT_MS),
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'blogPosts' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          select: {
            fields: [
              { fieldPath: 'slug' },
              { fieldPath: 'title' },
              { fieldPath: 'cardExcerpt' },
              { fieldPath: 'metaDescription' },
              { fieldPath: 'introduction' },
              { fieldPath: 'category' },
              { fieldPath: 'author' },
              { fieldPath: 'featuredImageUrl' },
              { fieldPath: 'updatedDate' },
              { fieldPath: 'publishedDate' },
              { fieldPath: 'noindex' },
            ],
          },
        },
      }),
    });

    if (!res.ok) return null;

    const rows = (await res.json()) as Array<{
      document?: {
        name?: string;
        updateTime?: string;
        fields?: FirestoreFieldsMap;
      };
    }>;

    if (!Array.isArray(rows)) return null;

    const entries: WorkerSitemapBlogEntry[] = [];
    for (const row of rows) {
      const fields = row.document?.fields;
      if (!fields) continue;
      // Exclude any post explicitly marked noindex from sitemap, RSS, and llms.txt
      if (fsBool(fields, 'noindex')) continue;

      const slug = fsStr(fields, 'slug') || row.document?.name?.split('/').pop() || '';
      if (!isValidDocId(slug)) continue;

      const publishedDate = normalizeIsoDate(fsStr(fields, 'publishedDate'));
      const updatedDate = normalizeIsoDate(fsStr(fields, 'updatedDate'));
      const docUpdated = normalizeIsoDate(row.document?.updateTime);
      const lastmod = updatedDate || publishedDate || docUpdated;

      const description =
        fsStr(fields, 'metaDescription') ||
        fsStr(fields, 'cardExcerpt') ||
        fsStr(fields, 'introduction').slice(0, 220);

      entries.push({
        slug,
        title: fsStr(fields, 'title') || slug,
        description,
        category: fsStr(fields, 'category') || 'Editorial',
        author: fsStr(fields, 'author') || OWNER_NAME,
        publishedDate: publishedDate || lastmod,
        lastmod,
        imageUrl: fsStr(fields, 'featuredImageUrl') || undefined,
      });
    }

    entries.sort((a, b) =>
      (b.publishedDate || b.lastmod || '').localeCompare(a.publishedDate || a.lastmod || '')
    );

    return entries;
  } catch {
    return null;
  }
}

/**
 * Queries published document slugs for portfolio collections (projects, journal, hiking)
 * to populate the full-site sitemap.xml.
 */
export async function fetchPublishedCollectionSlugs(
  env: WorkerEnv,
  collectionId: 'projects' | 'journal' | 'hiking'
): Promise<string[] | null> {
  const url = `${getFirestoreBaseUrl(env)}:runQuery`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(FIRESTORE_TIMEOUT_MS),
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          select: {
            fields: [{ fieldPath: 'slug' }],
          },
        },
      }),
    });

    if (!res.ok) return null;

    const rows = (await res.json()) as Array<{
      document?: {
        name?: string;
        fields?: FirestoreFieldsMap;
      };
    }>;

    if (!Array.isArray(rows)) return null;

    const slugs: string[] = [];
    for (const row of rows) {
      const slug =
        fsStr(row.document?.fields, 'slug') || row.document?.name?.split('/').pop() || '';
      if (isValidDocId(slug)) {
        slugs.push(slug);
      }
    }
    return slugs;
  } catch {
    return null;
  }
}

/**
 * Fetches a single blog post document by slug via public Firestore REST API.
 * Only returns posts whose status is 'published' or 'unlisted' (matching Firestore security rules).
 */
export async function fetchBlogPostBySlug(
  env: WorkerEnv,
  slug: string
): Promise<WorkerBlogPost | null> {
  if (!isValidDocId(slug)) return null;

  const url = `${getFirestoreBaseUrl(env)}/blogPosts/${encodeURIComponent(slug)}`;
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(FIRESTORE_TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      fields?: FirestoreFieldsMap;
      updateTime?: string;
    };
    const fields = json.fields;
    if (!fields) return null;

    const status = fsStr(fields, 'status');
    if (status !== 'published' && status !== 'unlisted') {
      return null;
    }

    const rawTwitterCard = fsStr(fields, 'twitterCard');
    const twitterCard: 'summary' | 'summary_large_image' =
      rawTwitterCard === 'summary' ? 'summary' : 'summary_large_image';

    return {
      slug: fsStr(fields, 'slug') || slug,
      title: fsStr(fields, 'title') || slug,
      seoTitle: fsStr(fields, 'seoTitle'),
      metaDescription: fsStr(fields, 'metaDescription'),
      cardExcerpt: fsStr(fields, 'cardExcerpt'),
      focusKeyword: fsStr(fields, 'focusKeyword'),
      secondaryKeywords: fsStrList(fields, 'secondaryKeywords'),
      featuredImageUrl: fsStr(fields, 'featuredImageUrl'),
      featuredImageAlt: fsStr(fields, 'featuredImageAlt'),
      featuredImageCaption: fsStr(fields, 'featuredImageCaption'),
      featuredImageCredit: fsStr(fields, 'featuredImageCredit'),
      featuredImageLicense: fsStr(fields, 'featuredImageLicense'),
      author: fsStr(fields, 'author') || OWNER_NAME,
      authorBio: fsStr(fields, 'authorBio'),
      publishedDate: normalizeIsoDate(fsStr(fields, 'publishedDate')) || '',
      updatedDate: normalizeIsoDate(fsStr(fields, 'updatedDate')) || '',
      category: fsStr(fields, 'category') || 'Editorial',
      tags: fsStrList(fields, 'tags'),
      introduction: fsRawStr(fields, 'introduction'),
      keyTakeaways: fsStrList(fields, 'keyTakeaways'),
      sections: decodeSections(fields),
      conclusionHeading: fsStr(fields, 'conclusionHeading'),
      conclusion: fsRawStr(fields, 'conclusion'),
      faqs: decodeFaqs(fields),
      references: decodeReferences(fields),
      seriesName: fsStr(fields, 'seriesName'),
      seriesPart: fsNum(fields, 'seriesPart'),
      status,
      canonicalUrl: fsStr(fields, 'canonicalUrl'),
      noindex: fsBool(fields, 'noindex'),
      ogTitle: fsStr(fields, 'ogTitle'),
      ogDescription: fsStr(fields, 'ogDescription'),
      ogImageUrl: fsStr(fields, 'ogImageUrl'),
      twitterCard,
      documentUpdateTime: json.updateTime,
    };
  } catch {
    return null;
  }
}

/**
 * Fetches an uploaded compressed image asset from Firestore `mediaAssets/{id}`,
 * validates its base64 prefix and binary magic bytes, and returns raw bytes for HTTP delivery.
 */
export async function fetchMediaAssetById(
  env: WorkerEnv,
  id: string
): Promise<WorkerMediaAsset | null> {
  if (!isValidDocId(id)) return null;

  const url = `${getFirestoreBaseUrl(env)}/mediaAssets/${encodeURIComponent(id)}`;
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(FIRESTORE_TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      updateTime?: string;
      fields?: FirestoreFieldsMap;
    };
    const dataUrl = json.fields?.dataUrl?.stringValue || '';
    const match = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) return null;

    const contentType = match[1] as WorkerMediaAsset['contentType'];
    const bytes = decodeBase64ToBytes(match[2]);
    if (!bytes || !isValidImageSignature(bytes, contentType)) {
      return null;
    }

    const versionTag = json.updateTime ? json.updateTime.replace(/[^0-9A-Za-z]/g, '').slice(0, 14) : '';
    const etag = `"media-${id}-${bytes.byteLength}${versionTag ? `-${versionTag}` : ''}"`;

    return {
      bytes,
      contentType,
      etag,
    };
  } catch {
    return null;
  }
}

import express from 'express';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const OWNER_EMAIL = (process.env.OWNER_EMAIL || 'manishkumarkashyap14@gmail.com').trim().toLowerCase();
const OWNER_NAME = 'Manish Kumar Kashyap';
const BRAND_TITLE = 'The Manish Experience';
const DEFAULT_SITE_DESCRIPTION =
  'A digital home for everything Manish Kumar Kashyap creates, experiences, learns, contributes, and chooses to share.';
const DEFAULT_OG_IMAGE_PATH = '/src/assets/images/og_social_card_1796923290505.jpg';

const DEFAULT_PROJECT_SLUGS = [
  'the-manish-experience-v1',
  'ecoware-venture-study',
  'community-social-impact-initiative',
];

const DEFAULT_JOURNAL_SLUGS = [
  'designing-a-quiet-digital-home',
  'mountain-trails-and-summit-log',
  'botanical-architectural-sketch-study',
  'v1-platform-launch-note',
  'field-notes-and-quiet-moments',
  'behind-the-scenes-journal-curation',
];

const DEFAULT_HIKING_SLUGS = ['mountain-summit-log-template'];

interface SitemapBlogEntry {
  slug: string;
  title?: string;
  description?: string;
  category?: string;
  author?: string;
  publishedDate?: string;
  lastmod?: string;
  imageUrl?: string;
}

const DEFAULT_BLOG_ENTRIES: SitemapBlogEntry[] = [
  {
    slug: 'building-an-seo-ready-personal-blog-architecture',
    title: 'Building an SEO-Ready Personal Blog Architecture from Backend to Frontend',
    description:
      'A practical guide to designing a personal blog with dynamic XML sitemaps, crawlable robots.txt, clean heading structure, and BlogPosting JSON-LD structured data.',
    category: 'Engineering & Web',
    author: OWNER_NAME,
    publishedDate: '2026-12-06',
    lastmod: '2026-12-06',
  },
  {
    slug: 'designing-calm-digital-products-for-real-people',
    title: 'Designing Calm Digital Products That Respect Attention and Time',
    description:
      'Practical principles for building focused, readable, and accessible web interfaces that avoid visual noise while staying fast and helpful.',
    category: 'Product & Design',
    author: OWNER_NAME,
    publishedDate: '2026-12-02',
    lastmod: '2026-12-02',
  },
];

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
  firestoreDatabaseId?: string;
}

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseConfig: FirebaseAppletConfig = {};
try {
  if (fs.existsSync(firebaseConfigPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
  }
} catch {
  firebaseConfig = {};
}
const firebaseApiKey = typeof firebaseConfig.apiKey === 'string' ? firebaseConfig.apiKey : '';

const VALID_ENQUIRY_TYPES = new Set([
  'Professional Opportunity',
  'Project Collaboration',
  'Business Enquiry',
  'Community Initiative',
  'General Conversation',
]);

// Proxy-aware in-memory rate limiter with periodic pruning & size cap
const rateLimitWindowMs = 15 * 60 * 1000;
const maxRequestsPerWindow = 8;
const MAX_TRACKED_IPS = 5000;
const ipRequests = new Map<string, number[]>();

function pruneRateLimitMap(now: number) {
  for (const [ip, timestamps] of ipRequests.entries()) {
    const active = timestamps.filter((ts) => now - ts < rateLimitWindowMs);
    if (active.length === 0) {
      ipRequests.delete(ip);
    } else {
      ipRequests.set(ip, active);
    }
  }
  if (ipRequests.size > MAX_TRACKED_IPS) {
    const excess = ipRequests.size - MAX_TRACKED_IPS;
    let removed = 0;
    for (const key of ipRequests.keys()) {
      ipRequests.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

setInterval(() => pruneRateLimitMap(Date.now()), 5 * 60 * 1000).unref();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (ipRequests.size > MAX_TRACKED_IPS) {
    pruneRateLimitMap(now);
  }
  const history = (ipRequests.get(ip) || []).filter((ts) => now - ts < rateLimitWindowMs);
  if (history.length >= maxRequestsPerWindow) {
    ipRequests.set(ip, history);
    return true;
  }
  history.push(now);
  ipRequests.set(ip, history);
  return false;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

// Validate external webhook URL to prevent SSRF against internal/private network hosts
function isSafeExternalWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80:')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// Verify binary file signature (magic bytes) for PNG, JPEG, and WebP
function isValidImageSignature(buffer: Buffer, mime: string): boolean {
  if (buffer.length < 12) return false;
  if (mime === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function assertInsideDir(targetPath: string, baseDir: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Invalid file path outside allowed directory.');
  }
  return resolvedTarget;
}

async function verifyAdminRequest(req: express.Request): Promise<{ ok: boolean; error?: string }> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { ok: false, error: 'Missing Authorization Bearer token.' };
  }
  if (!firebaseApiKey) {
    return { ok: false, error: 'Firebase API key is not configured on the server.' };
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
      }
    );
    if (!lookupRes.ok) {
      return { ok: false, error: 'Invalid or expired authentication token.' };
    }
    const data = await lookupRes.json();
    const user = Array.isArray(data.users) ? data.users[0] : null;
    const email = typeof user?.email === 'string' ? user.email.toLowerCase() : '';
    if (!user || email !== OWNER_EMAIL || user.emailVerified !== true) {
      return { ok: false, error: 'Forbidden: verified owner account required.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to verify authentication token.' };
  }
}

function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function sanitizeSlug(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 80) || 'asset';
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getBaseUrl(req: express.Request): string {
  const configuredAppUrl = process.env.APP_URL?.trim().replace(/\/$/, '');
  if (configuredAppUrl) return configuredAppUrl;
  const proto = req.protocol || 'https';
  const host = req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function resolvePublicImageUrl(rawUrl: string | undefined, baseUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`;
  }
  const fsMediaMatch = /^firestore-media:\/\/([a-zA-Z0-9_-]{2,128})$/.exec(trimmed);
  if (fsMediaMatch) {
    return `${baseUrl}/api/media/${encodeURIComponent(fsMediaMatch[1])}`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return `${baseUrl}${trimmed}`;
  }
  return `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`;
}

// --- Cached Media Delivery from Firestore mediaAssets ---
interface CachedMediaEntry {
  buffer: Buffer;
  contentType: string;
  etag: string;
}
const MAX_MEDIA_CACHE_ENTRIES = 60;
const mediaMemoryCache = new Map<string, CachedMediaEntry>();

function setMediaCache(id: string, entry: CachedMediaEntry) {
  if (mediaMemoryCache.has(id)) {
    mediaMemoryCache.delete(id);
  } else if (mediaMemoryCache.size >= MAX_MEDIA_CACHE_ENTRIES) {
    const oldestKey = mediaMemoryCache.keys().next().value;
    if (oldestKey) mediaMemoryCache.delete(oldestKey);
  }
  mediaMemoryCache.set(id, entry);
}

async function fetchMediaAssetFromFirestore(id: string): Promise<CachedMediaEntry | null> {
  const cached = mediaMemoryCache.get(id);
  if (cached) {
    // Refresh LRU order
    setMediaCache(id, cached);
    return cached;
  }

  if (!firebaseConfig.projectId || !firebaseConfig.firestoreDatabaseId || !firebaseApiKey) {
    return null;
  }

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents/mediaAssets/${encodeURIComponent(id)}?key=${encodeURIComponent(firebaseApiKey)}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const docData = (await res.json()) as {
      updateTime?: string;
      fields?: {
        dataUrl?: { stringValue?: string };
        contentType?: { stringValue?: string };
      };
    };
    const dataUrl = docData.fields?.dataUrl?.stringValue || '';
    const match = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) return null;
    const contentType = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (!isValidImageSignature(buffer, contentType)) return null;
    const etag = `"media-${id}-${buffer.length}"`;
    const entry: CachedMediaEntry = { buffer, contentType, etag };
    setMediaCache(id, entry);
    return entry;
  } catch {
    return null;
  }
}

// --- Firestore REST Helpers for Sitemap, RSS & SSR Meta Injection ---
type FirestoreFieldsMap = Record<
  string,
  {
    stringValue?: string;
    booleanValue?: boolean;
    integerValue?: string;
    arrayValue?: { values?: Array<{ stringValue?: string }> };
  }
>;

function fsStr(fields: FirestoreFieldsMap | undefined, key: string): string {
  return fields?.[key]?.stringValue?.trim() || '';
}

function fsStrList(fields: FirestoreFieldsMap | undefined, key: string): string[] {
  const vals = fields?.[key]?.arrayValue?.values;
  if (!Array.isArray(vals)) return [];
  return vals.map((v) => (v.stringValue || '').trim()).filter(Boolean);
}

async function fetchFirestoreDocument(
  collectionName: 'blogPosts' | 'projects' | 'journal' | 'hiking',
  docId: string
): Promise<{ fields: FirestoreFieldsMap; updateTime?: string } | null> {
  if (!firebaseConfig.projectId || !firebaseConfig.firestoreDatabaseId || !firebaseApiKey) {
    return null;
  }
  if (!/^[a-zA-Z0-9_-]{2,128}$/.test(docId)) return null;

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents/${collectionName}/${encodeURIComponent(docId)}?key=${encodeURIComponent(
    firebaseApiKey
  )}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: FirestoreFieldsMap; updateTime?: string };
    if (!json.fields) return null;
    return { fields: json.fields, updateTime: json.updateTime };
  } catch {
    return null;
  }
}

// Cached published slugs for dynamic sitemap.xml & rss.xml (30-second TTL + instant invalidation on CMS writes)
let sitemapSlugCache: {
  expiresAt: number;
  projectSlugs: string[];
  journalSlugs: string[];
  hikingSlugs: string[];
  blogEntries: SitemapBlogEntry[];
} | null = null;

// Short-lived per-route SSR metadata cache (60-second TTL, invalidated on CMS writes)
interface RouteSeoPayload {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogImageAlt: string;
  robots?: string;
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  tags?: string[];
  structuredData?: Record<string, unknown>;
}
const MAX_SEO_CACHE_ENTRIES = 200;
const routeSeoCache = new Map<string, { expiresAt: number; payload: RouteSeoPayload }>();

function clearContentCaches() {
  sitemapSlugCache = null;
  routeSeoCache.clear();
}

async function fetchPublishedSlugsFromFirestore(
  collectionName: 'projects' | 'journal' | 'hiking'
): Promise<string[] | null> {
  if (!firebaseConfig.projectId || !firebaseConfig.firestoreDatabaseId || !firebaseApiKey) {
    return null;
  }
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents:runQuery?key=${encodeURIComponent(firebaseApiKey)}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: collectionName }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          select: { fields: [{ fieldPath: 'slug' }] },
        },
      }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      document?: { name?: string; fields?: { slug?: { stringValue?: string } } };
    }>;
    const slugs: string[] = [];
    for (const row of rows) {
      const slug =
        row.document?.fields?.slug?.stringValue ||
        row.document?.name?.split('/').pop() ||
        '';
      if (/^[a-zA-Z0-9_-]{2,128}$/.test(slug)) {
        slugs.push(slug);
      }
    }
    return slugs;
  } catch {
    return null;
  }
}

async function fetchPublishedBlogEntriesFromFirestore(): Promise<SitemapBlogEntry[] | null> {
  if (!firebaseConfig.projectId || !firebaseConfig.firestoreDatabaseId || !firebaseApiKey) {
    return null;
  }
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents:runQuery?key=${encodeURIComponent(firebaseApiKey)}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
              { fieldPath: 'metaDescription' },
              { fieldPath: 'introduction' },
              { fieldPath: 'category' },
              { fieldPath: 'author' },
              { fieldPath: 'featuredImageUrl' },
              { fieldPath: 'updatedDate' },
              { fieldPath: 'publishedDate' },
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
    const entries: SitemapBlogEntry[] = [];
    for (const row of rows) {
      const fields = row.document?.fields;
      const slug =
        fsStr(fields, 'slug') || row.document?.name?.split('/').pop() || '';
      if (!/^[a-zA-Z0-9_-]{2,128}$/.test(slug)) continue;
      const publishedDate = fsStr(fields, 'publishedDate') || undefined;
      const rawDate =
        fsStr(fields, 'updatedDate') ||
        publishedDate ||
        row.document?.updateTime?.slice(0, 10) ||
        undefined;
      const lastmod = rawDate && /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : undefined;
      entries.push({
        slug,
        title: fsStr(fields, 'title') || slug,
        description: fsStr(fields, 'metaDescription') || fsStr(fields, 'introduction').slice(0, 220),
        category: fsStr(fields, 'category') || 'General',
        author: fsStr(fields, 'author') || OWNER_NAME,
        publishedDate: publishedDate && /^\d{4}-\d{2}-\d{2}/.test(publishedDate) ? publishedDate.slice(0, 10) : lastmod,
        lastmod,
        imageUrl: fsStr(fields, 'featuredImageUrl') || undefined,
      });
    }
    entries.sort((a, b) => (b.publishedDate || b.lastmod || '').localeCompare(a.publishedDate || a.lastmod || ''));
    return entries;
  } catch {
    return null;
  }
}

async function getSitemapSlugs(): Promise<{
  projectSlugs: string[];
  journalSlugs: string[];
  hikingSlugs: string[];
  blogEntries: SitemapBlogEntry[];
}> {
  const now = Date.now();
  if (sitemapSlugCache && sitemapSlugCache.expiresAt > now) {
    return {
      projectSlugs: sitemapSlugCache.projectSlugs,
      journalSlugs: sitemapSlugCache.journalSlugs,
      hikingSlugs: sitemapSlugCache.hikingSlugs,
      blogEntries: sitemapSlugCache.blogEntries,
    };
  }

  const [fsProjects, fsJournal, fsHiking, fsBlog] = await Promise.all([
    fetchPublishedSlugsFromFirestore('projects'),
    fetchPublishedSlugsFromFirestore('journal'),
    fetchPublishedSlugsFromFirestore('hiking'),
    fetchPublishedBlogEntriesFromFirestore(),
  ]);

  const projectSlugs =
    fsProjects && fsProjects.length > 0 ? fsProjects : DEFAULT_PROJECT_SLUGS;
  const journalSlugs =
    fsJournal && fsJournal.length > 0 ? fsJournal : DEFAULT_JOURNAL_SLUGS;
  const hikingSlugs =
    fsHiking && fsHiking.length > 0 ? fsHiking : DEFAULT_HIKING_SLUGS;
  const blogEntries =
    fsBlog !== null ? (fsBlog.length > 0 ? fsBlog : DEFAULT_BLOG_ENTRIES) : DEFAULT_BLOG_ENTRIES;

  sitemapSlugCache = {
    expiresAt: now + 30 * 1000,
    projectSlugs,
    journalSlugs,
    hikingSlugs,
    blogEntries,
  };
  return { projectSlugs, journalSlugs, hikingSlugs, blogEntries };
}

async function resolveRouteSeo(pathname: string, baseUrl: string): Promise<RouteSeoPayload> {
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const cacheKey = `${baseUrl}${cleanPath}`;
  const now = Date.now();
  const cached = routeSeoCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.payload;
  }

  const defaultImage = `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`;
  let payload: RouteSeoPayload = {
    title: `${OWNER_NAME} — ${BRAND_TITLE}`,
    description: DEFAULT_SITE_DESCRIPTION,
    canonicalUrl: `${baseUrl}${cleanPath}`,
    ogType: 'website',
    ogImage: defaultImage,
    ogImageAlt: `${BRAND_TITLE} — Editorial Portfolio, Blog, Journal & Trail Log`,
  };

  if (cleanPath === '/blog') {
    payload = {
      ...payload,
      title: `Blog — ${OWNER_NAME} | ${BRAND_TITLE}`,
      description:
        'Long-form technical articles, product design guides, and engineering essays by Manish Kumar Kashyap.',
    };
  } else if (cleanPath === '/work') {
    payload = {
      ...payload,
      title: `Work & Case Studies — ${OWNER_NAME}`,
      description:
        'Selected digital products, software engineering projects, ventures, and community initiatives by Manish Kumar Kashyap.',
    };
  } else if (cleanPath === '/journal') {
    payload = {
      ...payload,
      title: `Journal — ${OWNER_NAME}`,
      description:
        'Personal essays, sketchbook studies, reading reflections, and field notes from Manish Kumar Kashyap.',
    };
  } else if (cleanPath === '/hiking') {
    payload = {
      ...payload,
      title: `Mountain Log & Trail Journal — ${OWNER_NAME}`,
      description:
        'Mountains climbed, high-altitude trails explored, elevation logs, and expedition notes by Manish Kumar Kashyap.',
    };
  } else if (cleanPath === '/about') {
    payload = {
      ...payload,
      title: `About — ${OWNER_NAME}`,
      description:
        'Background, journey timeline, craft philosophy, and ongoing learning areas of Manish Kumar Kashyap.',
    };
  } else if (cleanPath === '/contact') {
    payload = {
      ...payload,
      title: `Contact — ${OWNER_NAME}`,
      description:
        'Get in touch with Manish Kumar Kashyap for engineering roles, product collaborations, and community initiatives.',
    };
  } else if (cleanPath === '/admin') {
    payload = {
      ...payload,
      title: `Admin Panel — ${BRAND_TITLE}`,
      description: 'Private content management dashboard.',
      robots: 'noindex, nofollow',
    };
  } else if (cleanPath.startsWith('/blog/')) {
    const slug = decodeURIComponent(cleanPath.slice('/blog/'.length));
    const docRes = await fetchFirestoreDocument('blogPosts', slug);
    const defaultMatch = DEFAULT_BLOG_ENTRIES.find((b) => b.slug === slug);
    if (docRes && fsStr(docRes.fields, 'status') === 'published') {
      const f = docRes.fields;
      const title = fsStr(f, 'seoTitle') || `${fsStr(f, 'title')} — ${OWNER_NAME}`;
      const headline = fsStr(f, 'title') || title;
      const desc =
        fsStr(f, 'metaDescription') ||
        fsStr(f, 'introduction').slice(0, 160) ||
        DEFAULT_SITE_DESCRIPTION;
      const author = fsStr(f, 'author') || OWNER_NAME;
      const publishedTime = fsStr(f, 'publishedDate') || undefined;
      const modifiedTime = fsStr(f, 'updatedDate') || publishedTime;
      const category = fsStr(f, 'category') || 'Editorial';
      const tags = fsStrList(f, 'tags');
      const ogImage = resolvePublicImageUrl(fsStr(f, 'featuredImageUrl'), baseUrl);
      const ogImageAlt = fsStr(f, 'featuredImageAlt') || headline;
      payload = {
        title,
        description: desc,
        canonicalUrl: `${baseUrl}/blog/${encodeURIComponent(slug)}`,
        ogType: 'article',
        ogImage,
        ogImageAlt,
        author,
        publishedTime,
        modifiedTime,
        section: category,
        tags,
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline,
          description: desc,
          image: [ogImage],
          author: { '@type': 'Person', name: author },
          publisher: { '@type': 'Person', name: OWNER_NAME },
          datePublished: publishedTime,
          dateModified: modifiedTime,
          articleSection: category,
          keywords: tags.join(', '),
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': `${baseUrl}/blog/${encodeURIComponent(slug)}`,
          },
        },
      };
    } else if (defaultMatch) {
      payload = {
        ...payload,
        title: `${defaultMatch.title} — ${OWNER_NAME}`,
        description: defaultMatch.description || DEFAULT_SITE_DESCRIPTION,
        ogType: 'article',
        author: defaultMatch.author || OWNER_NAME,
        publishedTime: defaultMatch.publishedDate,
        modifiedTime: defaultMatch.lastmod,
        section: defaultMatch.category,
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: defaultMatch.title,
          description: defaultMatch.description,
          image: [defaultImage],
          author: { '@type': 'Person', name: defaultMatch.author || OWNER_NAME },
          datePublished: defaultMatch.publishedDate,
          dateModified: defaultMatch.lastmod,
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': `${baseUrl}/blog/${encodeURIComponent(slug)}`,
          },
        },
      };
    }
  } else if (cleanPath.startsWith('/work/')) {
    const slug = decodeURIComponent(cleanPath.slice('/work/'.length));
    const docRes = await fetchFirestoreDocument('projects', slug);
    if (docRes && fsStr(docRes.fields, 'status') === 'published') {
      const f = docRes.fields;
      const title = fsStr(f, 'title');
      const desc = fsStr(f, 'shortDescription') || fsStr(f, 'overview').slice(0, 160) || DEFAULT_SITE_DESCRIPTION;
      const ogImage = resolvePublicImageUrl(fsStr(f, 'imageUrl'), baseUrl);
      payload = {
        title: `${title} — Case Study | ${OWNER_NAME}`,
        description: desc,
        canonicalUrl: `${baseUrl}/work/${encodeURIComponent(slug)}`,
        ogType: 'article',
        ogImage,
        ogImageAlt: fsStr(f, 'visualAlt') || title,
        author: OWNER_NAME,
        section: fsStr(f, 'category') || 'Case Study',
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: title,
          description: desc,
          image: ogImage,
          author: { '@type': 'Person', name: OWNER_NAME },
          url: `${baseUrl}/work/${encodeURIComponent(slug)}`,
        },
      };
    }
  } else if (cleanPath.startsWith('/journal/')) {
    const slug = decodeURIComponent(cleanPath.slice('/journal/'.length));
    const docRes = await fetchFirestoreDocument('journal', slug);
    if (docRes && fsStr(docRes.fields, 'status') === 'published') {
      const f = docRes.fields;
      const title = fsStr(f, 'title');
      const desc = fsStr(f, 'excerpt') || DEFAULT_SITE_DESCRIPTION;
      const ogImage = resolvePublicImageUrl(fsStr(f, 'imageUrl'), baseUrl);
      payload = {
        title: `${title} — Journal | ${OWNER_NAME}`,
        description: desc,
        canonicalUrl: `${baseUrl}/journal/${encodeURIComponent(slug)}`,
        ogType: 'article',
        ogImage,
        ogImageAlt: title,
        author: OWNER_NAME,
        section: fsStr(f, 'subtype') || 'Journal',
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: title,
          description: desc,
          image: [ogImage],
          author: { '@type': 'Person', name: OWNER_NAME },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': `${baseUrl}/journal/${encodeURIComponent(slug)}`,
          },
        },
      };
    }
  } else if (cleanPath.startsWith('/hiking/')) {
    const slug = decodeURIComponent(cleanPath.slice('/hiking/'.length));
    const docRes = await fetchFirestoreDocument('hiking', slug);
    if (docRes && fsStr(docRes.fields, 'status') === 'published') {
      const f = docRes.fields;
      const mountain = fsStr(f, 'mountainName');
      const title = fsStr(f, 'title') || mountain;
      const desc = fsStr(f, 'experienceSummary') || DEFAULT_SITE_DESCRIPTION;
      const ogImage = resolvePublicImageUrl(fsStr(f, 'imageUrl'), baseUrl);
      payload = {
        title: `${title} — Mountain Log | ${OWNER_NAME}`,
        description: desc,
        canonicalUrl: `${baseUrl}/hiking/${encodeURIComponent(slug)}`,
        ogType: 'article',
        ogImage,
        ogImageAlt: fsStr(f, 'photoCaption') || title,
        author: OWNER_NAME,
        section: fsStr(f, 'region') || 'Mountain Log',
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: title,
          description: desc,
          image: [ogImage],
          author: { '@type': 'Person', name: OWNER_NAME },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': `${baseUrl}/hiking/${encodeURIComponent(slug)}`,
          },
        },
      };
    }
  }

  if (routeSeoCache.size >= MAX_SEO_CACHE_ENTRIES) {
    const oldestKey = routeSeoCache.keys().next().value;
    if (oldestKey) routeSeoCache.delete(oldestKey);
  }
  routeSeoCache.set(cacheKey, { expiresAt: now + 60 * 1000, payload });
  return payload;
}

function injectSeoIntoHtml(html: string, seo: RouteSeoPayload): string {
  const safeTitle = escapeHtmlAttr(seo.title);
  const safeDesc = escapeHtmlAttr(seo.description);
  const safeUrl = escapeHtmlAttr(seo.canonicalUrl);
  const safeImage = escapeHtmlAttr(seo.ogImage);
  const safeImageAlt = escapeHtmlAttr(seo.ogImageAlt);

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:type"[\s\S]*?\/>/i,
      `<meta property="og:type" content="${seo.ogType}" />`
    )
    .replace(
      /<meta\s+property="og:image"[\s\S]*?\/>/i,
      `<meta property="og:image" content="${safeImage}" />`
    )
    .replace(
      /<meta\s+property="og:image:alt"[\s\S]*?\/>/i,
      `<meta property="og:image:alt" content="${safeImageAlt}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
      `<meta name="twitter:image" content="${safeImage}" />`
    );

  const extraTags: string[] = [
    `<link rel="canonical" href="${safeUrl}" />`,
    `<meta property="og:url" content="${safeUrl}" />`,
  ];
  if (seo.robots) {
    extraTags.push(`<meta name="robots" content="${escapeHtmlAttr(seo.robots)}" />`);
  }
  if (seo.author) {
    extraTags.push(`<meta name="author" content="${escapeHtmlAttr(seo.author)}" />`);
  }
  if (seo.publishedTime) {
    extraTags.push(
      `<meta property="article:published_time" content="${escapeHtmlAttr(seo.publishedTime)}" data-dynamic-seo="true" />`
    );
  }
  if (seo.modifiedTime) {
    extraTags.push(
      `<meta property="article:modified_time" content="${escapeHtmlAttr(seo.modifiedTime)}" data-dynamic-seo="true" />`
    );
  }
  if (seo.section) {
    extraTags.push(
      `<meta property="article:section" content="${escapeHtmlAttr(seo.section)}" data-dynamic-seo="true" />`
    );
  }
  if (seo.tags && seo.tags.length > 0) {
    seo.tags.slice(0, 8).forEach((tag) => {
      extraTags.push(
        `<meta property="article:tag" content="${escapeHtmlAttr(tag)}" data-dynamic-seo="true" />`
      );
    });
  }
  if (seo.structuredData) {
    const safeJson = JSON.stringify(seo.structuredData).replace(/</g, '\\u003c');
    extraTags.push(
      `<script id="page-structured-data-jsonld" type="application/ld+json">${safeJson}</script>`
    );
  }

  out = out.replace('</head>', `    ${extraTags.join('\n    ')}\n  </head>`);
  return out;
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers (omits X-Frame-Options and frame-ancestors to remain compatible with preview iframes)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    if (isProduction) {
      if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      }
      res.setHeader(
        'Content-Security-Policy',
        [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com data:",
          "img-src 'self' data: blob: https:",
          "connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*.googleapis.com https://*.firebaseio.com",
          "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
          "object-src 'none'",
          "base-uri 'self'",
        ].join('; ')
      );
    }
    next();
  });

  app.use(compression());
  app.use(express.json({ limit: '10mb' }));

  const publicUploadsDir = path.resolve(__dirname, 'public/uploads');
  const publicResumeDir = path.resolve(__dirname, 'public/resume');
  ensureDir(publicUploadsDir);
  ensureDir(publicResumeDir);

  // Serve uploaded assets with appropriate cache lifetimes
  app.use(
    '/uploads',
    express.static(publicUploadsDir, {
      maxAge: '1d',
      etag: true,
    })
  );
  app.use(
    '/resume',
    express.static(publicResumeDir, {
      maxAge: '1h',
      etag: true,
    })
  );

  // Cached HTTP image proxy for Firestore mediaAssets (enables CDN/browser caching & real og:image URLs)
  app.get('/api/media/:id', async (req, res) => {
    const id = req.params.id || '';
    if (!/^[a-zA-Z0-9_-]{2,128}$/.test(id)) {
      res.status(400).send('Invalid media identifier');
      return;
    }

    const media = await fetchMediaAssetFromFirestore(id);
    if (!media) {
      res.status(404).send('Media not found');
      return;
    }

    if (req.headers['if-none-match'] === media.etag) {
      res.status(304).end();
      return;
    }

    res.setHeader('Content-Type', media.contentType);
    res.setHeader('ETag', media.etag);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(media.buffer);
  });

  // Dynamic robots.txt with absolute Sitemap URL and explicit blog crawl access
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const robotsBody = [
      'User-agent: *',
      'Allow: /',
      'Allow: /blog',
      'Allow: /work',
      'Allow: /journal',
      'Allow: /hiking',
      'Disallow: /admin',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n');

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(robotsBody);
  });

  // Invalidate sitemap, RSS, and SSR meta caches immediately when Admin writes content
  app.post('/api/sitemap/invalidate', async (req, res) => {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.ok) {
      res.status(401).json({ ok: false, error: authCheck.error });
      return;
    }
    clearContentCaches();
    res.json({ ok: true });
  });

  // Dynamic RSS 2.0 Feed for Blog Subscribers
  app.get('/rss.xml', async (req, res) => {
    const baseUrl = getBaseUrl(req);
    const { blogEntries } = await getSitemapSlugs();

    const itemsXml = blogEntries
      .map((entry) => {
        const link = `${baseUrl}/blog/${encodeURIComponent(entry.slug)}`;
        const pubDate = entry.publishedDate
          ? new Date(`${entry.publishedDate}T00:00:00Z`).toUTCString()
          : new Date().toUTCString();
        const title = entry.title || entry.slug;
        const description = entry.description || DEFAULT_SITE_DESCRIPTION;
        const lines = [
          '    <item>',
          `      <title>${escapeXml(title)}</title>`,
          `      <link>${escapeXml(link)}</link>`,
          `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
          `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
          `      <description>${escapeXml(description)}</description>`,
        ];
        if (entry.category) {
          lines.push(`      <category>${escapeXml(entry.category)}</category>`);
        }
        lines.push('    </item>');
        return lines.join('\n');
      })
      .join('\n');

    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${OWNER_NAME} — ${BRAND_TITLE} Blog`)}</title>
    <link>${escapeXml(`${baseUrl}/blog`)}</link>
    <description>${escapeXml(DEFAULT_SITE_DESCRIPTION)}</description>
    <language>en-us</language>
    <atom:link href="${escapeXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;

    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(rssXml);
  });

  // Dynamic XML Sitemap with absolute URLs, lastmod timestamps, and live published slugs
  app.get('/sitemap.xml', async (req, res) => {
    const baseUrl = getBaseUrl(req);
    const { projectSlugs, journalSlugs, hikingSlugs, blogEntries } = await getSitemapSlugs();

    const urls: Array<{ loc: string; priority: string; lastmod?: string; changefreq?: string }> = [
      { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'weekly' },
      { loc: `${baseUrl}/blog`, priority: '0.95', changefreq: 'daily' },
      { loc: `${baseUrl}/work`, priority: '0.9', changefreq: 'weekly' },
      { loc: `${baseUrl}/journal`, priority: '0.9', changefreq: 'weekly' },
      { loc: `${baseUrl}/hiking`, priority: '0.9', changefreq: 'monthly' },
      { loc: `${baseUrl}/about`, priority: '0.8', changefreq: 'monthly' },
      { loc: `${baseUrl}/contact`, priority: '0.8', changefreq: 'monthly' },
      ...blogEntries.map((entry) => ({
        loc: `${baseUrl}/blog/${encodeURIComponent(entry.slug)}`,
        priority: '0.85',
        lastmod: entry.lastmod,
        changefreq: 'weekly',
      })),
      ...projectSlugs.map((slug) => ({
        loc: `${baseUrl}/work/${encodeURIComponent(slug)}`,
        priority: '0.8',
      })),
      ...journalSlugs.map((slug) => ({
        loc: `${baseUrl}/journal/${encodeURIComponent(slug)}`,
        priority: '0.7',
      })),
      ...hikingSlugs.map((slug) => ({
        loc: `${baseUrl}/hiking/${encodeURIComponent(slug)}`,
        priority: '0.7',
      })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((entry) => {
    const lines = [`  <url>`, `    <loc>${escapeXml(entry.loc)}</loc>`];
    if (entry.lastmod) lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    if (entry.changefreq) lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
    lines.push(`    <priority>${entry.priority}</priority>`, `  </url>`);
    return lines.join('\n');
  })
  .join('\n')}
</urlset>
`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=30');
    res.send(xml);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'the-manish-experience' });
  });

  app.get('/api/resume-status', (_req, res) => {
    const resumePath = path.join(publicResumeDir, 'Manish-Kumar-Kashyap-Resume.pdf');
    const distResumePath = path.resolve(__dirname, 'dist/resume/Manish-Kumar-Kashyap-Resume.pdf');
    const available = fs.existsSync(resumePath) || fs.existsSync(distResumePath);
    let sizeBytes: number | null = null;
    if (fs.existsSync(resumePath)) {
      sizeBytes = fs.statSync(resumePath).size;
    }
    res.setHeader('Cache-Control', 'no-cache');
    res.json({
      available,
      downloadUrl: available ? '/resume/Manish-Kumar-Kashyap-Resume.pdf' : null,
      expectedPath: '/public/resume/Manish-Kumar-Kashyap-Resume.pdf',
      sizeBytes,
    });
  });

  app.get('/api/contact/status', (_req, res) => {
    const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
    const webhookConfigured = Boolean(webhookUrl && isSafeExternalWebhookUrl(webhookUrl));
    res.json({
      configured: true,
      webhookConfigured,
      inboxPersistence: 'firestore',
      directEmail: OWNER_EMAIL,
    });
  });

  app.post('/api/contact', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.setHeader('Retry-After', String(Math.ceil(rateLimitWindowMs / 1000)));
      res.status(429).json({
        ok: false,
        error: 'Too many requests from this address. Please wait a few minutes or email directly.',
      });
      return;
    }

    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const enquiryType = typeof body.enquiryType === 'string' ? body.enquiryType.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const honeypot = typeof body.companyWebsite === 'string' ? body.companyWebsite.trim() : '';
    const formLoadedAt = typeof body.formLoadedAt === 'number' ? body.formLoadedAt : 0;

    if (honeypot.length > 0) {
      res.status(400).json({ ok: false, error: 'Submission rejected by spam protection.' });
      return;
    }

    if (formLoadedAt > 0 && Date.now() - formLoadedAt < 1200) {
      res.status(400).json({
        ok: false,
        error: 'Please take a moment to review your message before submitting.',
      });
      return;
    }

    if (name.length < 2 || name.length > 120) {
      res.status(400).json({
        ok: false,
        error: 'Please provide your name (between 2 and 120 characters).',
      });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }

    if (!VALID_ENQUIRY_TYPES.has(enquiryType)) {
      res.status(400).json({ ok: false, error: 'Please select a valid enquiry type.' });
      return;
    }

    if (message.length < 10 || message.length > 4000) {
      res.status(400).json({
        ok: false,
        error: 'Please write a message between 10 and 4000 characters.',
      });
      return;
    }

    const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
    const webhookSafe = Boolean(webhookUrl && isSafeExternalWebhookUrl(webhookUrl));
    let webhookDelivered = false;
    if (webhookUrl && webhookSafe) {
      try {
        const forwardRes = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name,
            email,
            enquiryType,
            message,
            source: 'The Manish Experience (V1)',
            submittedAt: new Date().toISOString(),
          }),
        });
        webhookDelivered = forwardRes.ok;
      } catch {
        webhookDelivered = false;
      }
    }

    res.json({
      ok: true,
      validated: true,
      webhookConfigured: webhookSafe,
      webhookDelivered,
      message: 'Enquiry validated.',
    });
  });

  // Admin: Upload authentic Résumé PDF
  app.post('/api/admin/resume', async (req, res) => {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.ok) {
      res.status(401).json({ ok: false, error: authCheck.error });
      return;
    }

    const base64Pdf = typeof req.body?.base64Pdf === 'string' ? req.body.base64Pdf : '';
    const cleaned = base64Pdf.replace(/^data:application\/pdf;base64,/, '').trim();
    if (!cleaned) {
      res.status(400).json({ ok: false, error: 'Missing PDF data.' });
      return;
    }

    const buffer = Buffer.from(cleaned, 'base64');
    if (buffer.length > 6 * 1024 * 1024) {
      res.status(400).json({ ok: false, error: 'PDF must be 6 MB or smaller.' });
      return;
    }
    if (!buffer.subarray(0, 5).toString('ascii').startsWith('%PDF-')) {
      res.status(400).json({ ok: false, error: 'Uploaded file is not a valid PDF document.' });
      return;
    }

    const targetPath = assertInsideDir(
      path.join(publicResumeDir, 'Manish-Kumar-Kashyap-Resume.pdf'),
      publicResumeDir
    );
    fs.writeFileSync(targetPath, buffer);

    const distResumeDir = path.resolve(__dirname, 'dist/resume');
    if (fs.existsSync(path.resolve(__dirname, 'dist'))) {
      ensureDir(distResumeDir);
      const distTarget = assertInsideDir(
        path.join(distResumeDir, 'Manish-Kumar-Kashyap-Resume.pdf'),
        distResumeDir
      );
      fs.writeFileSync(distTarget, buffer);
    }

    res.json({
      ok: true,
      downloadUrl: '/resume/Manish-Kumar-Kashyap-Resume.pdf',
      sizeBytes: buffer.length,
    });
  });

  app.delete('/api/admin/resume', async (req, res) => {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.ok) {
      res.status(401).json({ ok: false, error: authCheck.error });
      return;
    }

    const targetPath = assertInsideDir(
      path.join(publicResumeDir, 'Manish-Kumar-Kashyap-Resume.pdf'),
      publicResumeDir
    );
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
    const distResumeDir = path.resolve(__dirname, 'dist/resume');
    const distPath = path.join(distResumeDir, 'Manish-Kumar-Kashyap-Resume.pdf');
    if (fs.existsSync(distPath)) {
      fs.unlinkSync(assertInsideDir(distPath, distResumeDir));
    }
    res.json({ ok: true });
  });

  // Admin: Upload authentic portrait or project/journal image with magic-byte validation
  app.post('/api/admin/media', async (req, res) => {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.ok) {
      res.status(401).json({ ok: false, error: authCheck.error });
      return;
    }

    const rawName = typeof req.body?.name === 'string' ? req.body.name : 'upload';
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ ok: false, error: 'Only PNG, JPEG, or WebP images are supported.' });
      return;
    }

    const mime = match[1];
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ ok: false, error: 'Image must be 5 MB or smaller.' });
      return;
    }
    if (!isValidImageSignature(buffer, mime)) {
      res.status(400).json({
        ok: false,
        error: 'Uploaded file signature does not match a valid PNG, JPEG, or WebP image.',
      });
      return;
    }

    const safeName = `${sanitizeSlug(rawName)}-${Date.now()}.${ext}`;
    const targetPath = assertInsideDir(path.join(publicUploadsDir, safeName), publicUploadsDir);
    fs.writeFileSync(targetPath, buffer);

    res.json({ ok: true, imageUrl: `/uploads/${safeName}` });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    // Dev SSR SEO/OG meta injection for HTML navigation routes
    app.get('*', async (req, res, next) => {
      const reqPath = new URL(req.originalUrl || '/', 'http://localhost').pathname;
      if (
        reqPath.startsWith('/api/') ||
        reqPath.startsWith('/src/') ||
        reqPath.startsWith('/@') ||
        reqPath.startsWith('/node_modules/') ||
        /\.[a-zA-Z0-9]{1,8}$/.test(reqPath)
      ) {
        next();
        return;
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const rawTemplate = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const seo = await resolveRouteSeo(reqPath, getBaseUrl(req));
        const finalHtml = injectSeoIntoHtml(transformed, seo);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(finalHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const distIndexPath = path.join(distDir, 'index.html');
    const cachedDistIndexHtml = fs.existsSync(distIndexPath)
      ? fs.readFileSync(distIndexPath, 'utf-8')
      : '';

    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    app.get('*', async (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      if (!cachedDistIndexHtml) {
        res.sendFile(distIndexPath);
        return;
      }
      try {
        const seo = await resolveRouteSeo(req.path || '/', getBaseUrl(req));
        const finalHtml = injectSeoIntoHtml(cachedDistIndexHtml, seo);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(finalHtml);
      } catch {
        res.sendFile(distIndexPath);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

createServer();

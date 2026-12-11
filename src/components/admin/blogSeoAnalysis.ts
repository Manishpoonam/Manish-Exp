import type { BlogPost } from '../../content/blog';
import { slugifyBlogText } from '../../content/blog';

export type SeoTone = 'good' | 'warn' | 'bad';

export interface LengthEvaluation {
  length: number;
  tone: SeoTone;
  badge: string;
}

export interface KeywordPlacementItem {
  id: string;
  label: string;
  ok: boolean;
}

export interface SeoChecklistItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface BlogSeoAnalysis {
  seoTitle: LengthEvaluation;
  metaDescription: LengthEvaluation;
  focusKeyword: string;
  keywordPlacements: KeywordPlacementItem[];
  keywordHits: number;
  checklist: SeoChecklistItem[];
  passedCount: number;
  totalCount: number;
}

function stripMarkdownForText(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_>#|-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsKeyword(haystack: string, keyword: string): boolean {
  const cleanKw = keyword.trim().toLowerCase();
  if (!cleanKw) return false;
  return haystack.toLowerCase().includes(cleanKw);
}

export function evaluateSeoTitleLength(length: number): LengthEvaluation {
  if (length === 0) return { length, tone: 'bad', badge: 'Missing' };
  if (length >= 30 && length <= 60) return { length, tone: 'good', badge: 'Ideal' };
  if ((length >= 20 && length < 30) || (length > 60 && length <= 65)) {
    return { length, tone: 'warn', badge: length < 30 ? 'Slightly short' : 'Slightly long' };
  }
  return { length, tone: 'bad', badge: length < 20 ? 'Too short' : 'Too long' };
}

export function evaluateMetaDescLength(length: number): LengthEvaluation {
  if (length === 0) return { length, tone: 'bad', badge: 'Missing' };
  if (length >= 120 && length <= 160) return { length, tone: 'good', badge: 'Ideal' };
  if ((length >= 100 && length < 120) || (length > 160 && length <= 165)) {
    return { length, tone: 'warn', badge: length < 120 ? 'Slightly short' : 'Slightly long' };
  }
  return { length, tone: 'bad', badge: length < 100 ? 'Too short' : 'Too long' };
}

export function analyzeBlogSeo(
  post: Pick<
    BlogPost,
    | 'title'
    | 'slug'
    | 'seoTitle'
    | 'metaDescription'
    | 'focusKeyword'
    | 'featuredImageUrl'
    | 'featuredImageAlt'
    | 'category'
    | 'tags'
    | 'introduction'
    | 'sections'
    | 'conclusion'
    | 'relatedSlugs'
    | 'references'
  >,
  wordCount: number
): BlogSeoAnalysis {
  const cleanTitle = (post.title || '').trim();
  const effectiveSeoTitle = (post.seoTitle || post.title || '').trim();
  const cleanMetaDesc = (post.metaDescription || '').trim();
  const cleanSlug = slugifyBlogText(post.slug || '');
  const focusKeyword = (post.focusKeyword || '').trim();
  const keywordSlug = slugifyBlogText(focusKeyword);

  const seoTitleEval = evaluateSeoTitleLength(effectiveSeoTitle.length);
  const metaDescEval = evaluateMetaDescLength(cleanMetaDesc.length);

  // Build opening 100 words from introduction + early sections
  const openingPlainText = stripMarkdownForText(
    [post.introduction || '', ...(post.sections || []).slice(0, 2).map((s) => `${s.heading} ${s.body}`)].join(' ')
  );
  const first100Words = openingPlainText.split(/\s+/).slice(0, 100).join(' ');

  const h2Headings = (post.sections || [])
    .filter((s) => s.headingLevel === 'h2' && s.heading.trim().length > 0)
    .map((s) => s.heading.trim());

  const keywordPlacements: KeywordPlacementItem[] = [
    {
      id: 'kw-title',
      label: 'Title (H1)',
      ok: Boolean(focusKeyword) && containsKeyword(cleanTitle, focusKeyword),
    },
    {
      id: 'kw-slug',
      label: 'URL Slug',
      ok:
        Boolean(focusKeyword) &&
        Boolean(cleanSlug) &&
        (containsKeyword(cleanSlug, keywordSlug || focusKeyword) ||
          (keywordSlug.length > 0 &&
            keywordSlug
              .split('-')
              .filter((t) => t.length > 2)
              .every((token) => cleanSlug.includes(token)))),
    },
    {
      id: 'kw-first100',
      label: 'First 100 words',
      ok: Boolean(focusKeyword) && containsKeyword(first100Words, focusKeyword),
    },
    {
      id: 'kw-meta',
      label: 'Meta Description',
      ok: Boolean(focusKeyword) && containsKeyword(cleanMetaDesc, focusKeyword),
    },
    {
      id: 'kw-h2',
      label: 'H2 Heading',
      ok: Boolean(focusKeyword) && h2Headings.some((h) => containsKeyword(h, focusKeyword)),
    },
  ];

  const keywordHits = keywordPlacements.filter((k) => k.ok).length;

  const hasFeaturedImg = Boolean((post.featuredImageUrl || '').trim());
  const featuredAltOk = !hasFeaturedImg || (post.featuredImageAlt || '').trim().length >= 5;
  const sectionImgsMissingAlt = (post.sections || []).filter(
    (s) => Boolean((s.imageUrl || '').trim()) && (s.imageAlt || '').trim().length < 3
  ).length;

  const allBodyCombined = [
    post.introduction || '',
    ...(post.sections || []).map((s) => s.body || ''),
    post.conclusion || '',
  ].join('\n');

  const hasInlineInternalLink = /\]\(\/blog\/[a-z0-9-]+\)/i.test(allBodyCombined);
  const hasInlineExternalLink = /\]\(https?:\/\/[^)]+\)/i.test(allBodyCombined);
  const internalLinkCount = (post.relatedSlugs || []).length + (hasInlineInternalLink ? 1 : 0);
  const externalLinkCount = (post.references || []).filter((r) => r.url?.trim()).length + (hasInlineExternalLink ? 1 : 0);

  const hasIntro = (post.introduction || '').trim().length >= 40;
  const hasConclusion = (post.conclusion || '').trim().length >= 30;
  const hasH2 = h2Headings.length > 0;

  const checklist: SeoChecklistItem[] = [
    {
      id: 'h1',
      label: 'Single H1 title set',
      status: cleanTitle.length >= 15 ? 'pass' : cleanTitle.length >= 8 ? 'warn' : 'fail',
      detail: cleanTitle ? `${cleanTitle.length} chars` : 'Missing',
    },
    {
      id: 'seo-title',
      label: 'SEO title (30–60 chars ideal)',
      status: seoTitleEval.tone === 'good' ? 'pass' : seoTitleEval.tone === 'warn' ? 'warn' : 'fail',
      detail: `${seoTitleEval.length} chars · ${seoTitleEval.badge}`,
    },
    {
      id: 'meta-desc',
      label: 'Meta description (120–160 chars ideal)',
      status: metaDescEval.tone === 'good' ? 'pass' : metaDescEval.tone === 'warn' ? 'warn' : 'fail',
      detail: `${metaDescEval.length} chars · ${metaDescEval.badge}`,
    },
    {
      id: 'focus-keyword',
      label: 'Focus keyword coverage',
      status: !focusKeyword
        ? 'fail'
        : keywordHits >= 4
          ? 'pass'
          : keywordHits >= 2
            ? 'warn'
            : 'fail',
      detail: focusKeyword ? `${keywordHits}/5 placements` : 'Not set',
    },
    {
      id: 'word-count',
      label: 'Article depth (600+ words for guides)',
      status: wordCount >= 600 ? 'pass' : wordCount >= 300 ? 'warn' : 'fail',
      detail: `${wordCount.toLocaleString()} words`,
    },
    {
      id: 'structure',
      label: 'H2 outline + intro + conclusion',
      status: hasH2 && hasIntro && hasConclusion ? 'pass' : hasH2 && hasIntro ? 'warn' : 'fail',
      detail: `${h2Headings.length} H2${h2Headings.length === 1 ? '' : 's'} · ${post.sections.length} sections`,
    },
    {
      id: 'alt-text',
      label: 'Descriptive image alt text',
      status: featuredAltOk && sectionImgsMissingAlt === 0 ? 'pass' : 'fail',
      detail:
        featuredAltOk && sectionImgsMissingAlt === 0
          ? hasFeaturedImg
            ? 'All alt tags ready'
            : 'Using fallback visual'
          : !featuredAltOk
            ? 'Cover alt missing'
            : `${sectionImgsMissingAlt} section img missing alt`,
    },
    {
      id: 'taxonomy',
      label: 'Category & tags assigned',
      status:
        (post.category || '').trim().length > 0 && (post.tags || []).length >= 2
          ? 'pass'
          : (post.category || '').trim().length > 0 && (post.tags || []).length === 1
            ? 'warn'
            : 'fail',
      detail: `${(post.tags || []).length} tag${(post.tags || []).length === 1 ? '' : 's'}`,
    },
    {
      id: 'internal-links',
      label: 'Internal blog links included',
      status: internalLinkCount >= 1 ? 'pass' : 'warn',
      detail:
        internalLinkCount > 0
          ? `${(post.relatedSlugs || []).length} related${hasInlineInternalLink ? ' + inline' : ''}`
          : 'Add related or inline link',
    },
    {
      id: 'external-links',
      label: 'External references / citations',
      status: externalLinkCount >= 1 ? 'pass' : 'warn',
      detail: externalLinkCount > 0 ? `${externalLinkCount} cited` : 'Optional',
    },
  ];

  const passedCount = checklist.filter((c) => c.status === 'pass').length;

  return {
    seoTitle: seoTitleEval,
    metaDescription: metaDescEval,
    focusKeyword,
    keywordPlacements,
    keywordHits,
    checklist,
    passedCount,
    totalCount: checklist.length,
  };
}

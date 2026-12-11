import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  HelpCircle,
  Layers,
  Link2,
  List,
  ListChecks,
  MessageCircle,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { motion, useReducedMotion, useScroll } from 'motion/react';
import { MainLayout } from '../layouts/MainLayout';
import { ResolvedImg } from '../components/ResolvedImg';
import { BlogCoverVisual } from '../components/BlogCoverVisual';
import { useSiteData, type LiveBlogPost } from '../context/SiteDataContext';
import {
  BLOG_POST_STATUS_LABELS,
  estimateBlogWordCount,
  estimateReadingTimeMinutes,
  formatBlogDate,
  getBlogCardExcerpt,
  normalizeBlogRelatedMode,
  slugifyBlogText,
} from '../content/blog';
import { renderRichBodyBlocks } from '../components/blog/blogRichBody';
import { isSafeExternalHttpUrl } from '../lib/mediaUtils';

const BOOKMARKS_KEY = 'tme-blog-bookmarks';
const FEEDBACK_KEY = 'tme-blog-helpful-feedback';

type FeedbackVote = 'yes' | 'no';

function readBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readFeedbackMap(): Record<string, FeedbackVote> {
  try {
    const raw = localStorage.getItem(FEEDBACK_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const result: Record<string, FeedbackVote> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'yes' || v === 'no') result[k] = v;
    }
    return result;
  } catch {
    return {};
  }
}

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { siteSettings, blogPosts, isAdmin, fetchDirectBlogPostBySlug } = useSiteData();
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  const [bookmarks, setBookmarks] = useState<string[]>(readBookmarks);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, FeedbackVote>>(readFeedbackMap);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');
  const [directPost, setDirectPost] = useState<LiveBlogPost | null>(null);
  const [checkingDirectPost, setCheckingDirectPost] = useState(false);

  const visiblePosts = useMemo(
    () => blogPosts.filter((p) => p.status === 'published' || isAdmin),
    [blogPosts, isAdmin]
  );

  const publishedPosts = useMemo(
    () => blogPosts.filter((p) => p.status === 'published'),
    [blogPosts]
  );

  const matchedVisiblePost = useMemo(
    () => visiblePosts.find((p) => p.slug === slug),
    [visiblePosts, slug]
  );

  // Direct-link lookup so `unlisted` articles work via /blog/:slug for non-admin visitors
  useEffect(() => {
    let active = true;
    if (!slug || matchedVisiblePost || isAdmin) {
      setDirectPost(null);
      setCheckingDirectPost(false);
      return;
    }

    setCheckingDirectPost(true);
    fetchDirectBlogPostBySlug(slug)
      .then((found) => {
        if (!active) return;
        if (found && (found.status === 'published' || found.status === 'unlisted')) {
          setDirectPost(found);
        } else {
          setDirectPost(null);
        }
      })
      .catch(() => {
        if (active) setDirectPost(null);
      })
      .finally(() => {
        if (active) setCheckingDirectPost(false);
      });

    return () => {
      active = false;
    };
  }, [slug, matchedVisiblePost, isAdmin, fetchDirectBlogPostBySlug]);

  const post = matchedVisiblePost || directPost;

  const tocItems = useMemo(() => {
    if (!post) return [];
    const items: Array<{ id: string; label: string; level: 'h2' | 'h3' }> = [];
    (post.sections || []).forEach((sec, idx) => {
      if (!sec.heading?.trim()) return;
      const id = slugifyBlogText(sec.id || sec.heading) || `section-${idx + 1}`;
      items.push({
        id,
        label: sec.heading.trim(),
        level: sec.headingLevel === 'h3' ? 'h3' : 'h2',
      });
    });
    if (post.conclusion?.trim()) {
      items.push({
        id: 'article-conclusion',
        label: post.conclusionHeading?.trim() || 'Key Takeaways & Conclusion',
        level: 'h2',
      });
    }
    return items;
  }, [post]);

  // Show Table of Contents when enabled (default true) and the article has 2+ headings
  const showToc = Boolean(post && post.showToc !== false && tocItems.length >= 2);

  useEffect(() => {
    if (!showToc) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          setActiveHeadingId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0 }
    );

    tocItems.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [tocItems, showToc]);

  if (!post && checkingDirectPost) {
    return (
      <MainLayout
        title={`Loading Article — Blog · ${siteSettings.ownerName}`}
        description="Loading blog article."
      >
        <div className="mx-auto max-w-[760px] px-5 py-28 sm:px-8">
          <div className="space-y-4 animate-pulse">
            <div className="h-4 w-28 rounded bg-[var(--surface-subtle)]" />
            <div className="h-10 w-3/4 rounded bg-[var(--surface-subtle)]" />
            <div className="h-5 w-full rounded bg-[var(--surface-subtle)]" />
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!post) {
    return (
      <MainLayout
        title={`Article Not Found — Blog · ${siteSettings.ownerName}`}
        description="The requested blog article could not be found."
      >
        <div className="mx-auto max-w-[760px] px-5 py-28 sm:px-8">
          <p className="text-xs font-medium text-[var(--ink-muted)]">Blog</p>
          <h1 className="font-editorial mt-3 text-4xl font-medium tracking-tight text-[var(--ink)]">
            Article not found
          </h1>
          <p className="mt-4 text-base text-[var(--ink-secondary)]">
            This URL does not match any published article in the blog archive.
          </p>
          <Link
            to="/blog"
            className="mt-7 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Blog</span>
          </Link>
        </div>
      </MainLayout>
    );
  }

  const isSaved = bookmarks.includes(post.slug);
  const currentFeedback = feedbackMap[post.slug];

  const toggleBookmark = () => {
    setBookmarks((prev) => {
      const next = prev.includes(post.slug)
        ? prev.filter((s) => s !== post.slug)
        : [...prev, post.slug];
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleFeedback = (vote: FeedbackVote) => {
    setFeedbackMap((prev) => {
      const next = { ...prev, [post.slug]: vote };
      try {
        localStorage.setItem(FEEDBACK_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const currentPublishedIndex = publishedPosts.findIndex((p) => p.slug === post.slug);
  const previousPost =
    currentPublishedIndex > 0 ? publishedPosts[currentPublishedIndex - 1] : undefined;
  const nextPost =
    currentPublishedIndex >= 0 && currentPublishedIndex < publishedPosts.length - 1
      ? publishedPosts[currentPublishedIndex + 1]
      : undefined;

  // Related articles respecting post.relatedMode ('hybrid' | 'manual' | 'auto')
  const relatedArticles = (() => {
    const mode = normalizeBlogRelatedMode(post.relatedMode);
    const picked =
      mode === 'auto'
        ? []
        : (post.relatedSlugs || [])
            .map((relSlug) =>
              publishedPosts.find((p) => p.slug === relSlug && p.slug !== post.slug)
            )
            .filter((p): p is NonNullable<typeof p> => Boolean(p));

    if (mode === 'manual') return picked.slice(0, 3);
    if (picked.length >= 3) return picked.slice(0, 3);

    const used = new Set([post.slug, ...picked.map((p) => p.slug)]);
    const postTagsLower = new Set((post.tags || []).map((t) => t.toLowerCase()));
    const candidates = publishedPosts
      .filter((p) => !used.has(p.slug))
      .map((p) => {
        let score = 0;
        if (p.category === post.category) score += 2;
        for (const tag of p.tags || []) {
          if (postTagsLower.has(tag.toLowerCase())) score += 1;
        }
        return { post: p, score };
      })
      .sort((a, b) => b.score - a.score);

    return [...picked, ...candidates.map((c) => c.post)].slice(0, 3);
  })();

  // Multi-part Series navigation (when seriesName is configured)
  const seriesNameClean = (post.seriesName || '').trim();
  const seriesPosts = seriesNameClean
    ? visiblePosts
        .filter(
          (p) => (p.seriesName || '').trim().toLowerCase() === seriesNameClean.toLowerCase()
        )
        .sort((a, b) => {
          const partA = a.seriesPart ?? 999;
          const partB = b.seriesPart ?? 999;
          if (partA !== partB) return partA - partB;
          return (a.publishedDate || '').localeCompare(b.publishedDate || '');
        })
    : [];
  const currentSeriesIdx = seriesPosts.findIndex((p) => p.slug === post.slug);
  const seriesPrevPost = currentSeriesIdx > 0 ? seriesPosts[currentSeriesIdx - 1] : undefined;
  const seriesNextPost =
    currentSeriesIdx >= 0 && currentSeriesIdx < seriesPosts.length - 1
      ? seriesPosts[currentSeriesIdx + 1]
      : undefined;

  const wordCount = estimateBlogWordCount(post);
  const readMinutes = post.readingTimeMinutes || estimateReadingTimeMinutes(post);
  const pageTitle = post.seoTitle?.trim()
    ? `${post.seoTitle.trim()} — ${siteSettings.ownerName}`
    : `${post.title} — Blog · ${siteSettings.ownerName}`;
  const metaDesc =
    post.metaDescription?.trim() ||
    post.introduction?.trim().slice(0, 160) ||
    `${post.title} by ${post.author}`;

  const allKeywords = Array.from(
    new Set(
      [post.focusKeyword, ...(post.secondaryKeywords || []), ...(post.tags || [])]
        .map((k) => (k || '').trim())
        .filter(Boolean)
    )
  );

  const customCanonical =
    post.canonicalUrl?.trim() && isSafeExternalHttpUrl(post.canonicalUrl.trim())
      ? post.canonicalUrl.trim()
      : undefined;
  const canonicalUrl = customCanonical || `${window.location.origin}/blog/${post.slug}`;

  const toPublicImageUrl = (raw?: string): string | undefined => {
    const trimmed = (raw || '').trim();
    if (!trimmed) return undefined;
    const fsMatch = /^firestore-media:\/\/([a-zA-Z0-9_-]{2,128})$/.exec(trimmed);
    if (fsMatch) {
      return `${window.location.origin}/api/media/${encodeURIComponent(fsMatch[1])}`;
    }
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (trimmed.startsWith('/')) return `${window.location.origin}${trimmed}`;
    return undefined;
  };

  const publicFeaturedImage = toPublicImageUrl(post.featuredImageUrl);
  const publicOgImage = toPublicImageUrl(post.ogImageUrl) || publicFeaturedImage;
  const publicAuthorPortrait = toPublicImageUrl(siteSettings.portraitImageUrl);

  const authorName = (post.author || siteSettings.ownerName).trim();
  const isOwnerAuthor =
    authorName.toLowerCase() === (siteSettings.ownerName || '').trim().toLowerCase();
  const ownerSameAs = [
    siteSettings.githubUrl,
    siteSettings.linkedinUrl,
    siteSettings.instagramUrl,
    siteSettings.youtubeUrl,
  ].filter((u) => isSafeExternalHttpUrl(u));

  const authorPersonSchema: Record<string, unknown> = {
    '@type': 'Person',
    name: authorName,
    url: `${window.location.origin}/about`,
    description:
      post.authorBio?.trim() || (isOwnerAuthor ? siteSettings.heroSupportingDescription : undefined),
    ...(isOwnerAuthor && siteSettings.professionalFocusRole
      ? { jobTitle: siteSettings.professionalFocusRole }
      : {}),
    ...(isOwnerAuthor && publicAuthorPortrait ? { image: publicAuthorPortrait } : {}),
    ...(isOwnerAuthor && ownerSameAs.length > 0 ? { sameAs: ownerSameAs } : {}),
  };

  const validReferences = (post.references || []).filter(
    (ref) => ref.title?.trim() && isSafeExternalHttpUrl(ref.url)
  );

  const validFaqs = (post.faqs || []).filter(
    (item) => item.question?.trim() && item.answer?.trim()
  );

  // Automatic Schema.org BlogPosting + BreadcrumbList (+ optional FAQPage) JSON-LD
  const graphNodes: Array<Record<string, unknown>> = [
    {
      '@type': 'BlogPosting',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      headline: post.title,
      alternativeHeadline: post.seoTitle || undefined,
      description: metaDesc,
      ...(publicFeaturedImage
        ? {
            image: {
              '@type': 'ImageObject',
              url: publicFeaturedImage,
              description: post.featuredImageAlt || post.title,
              ...(post.featuredImageCredit?.trim()
                ? { creditText: post.featuredImageCredit.trim() }
                : {}),
            },
          }
        : {}),
      author: authorPersonSchema,
      publisher: {
        '@type': 'Person',
        name: siteSettings.ownerName,
        url: window.location.origin,
        ...(publicAuthorPortrait ? { image: publicAuthorPortrait } : {}),
      },
      datePublished: post.publishedDate || undefined,
      dateModified: post.updatedDate || post.publishedDate || undefined,
      articleSection: post.category || 'General',
      keywords: allKeywords.join(', '),
      wordCount,
      timeRequired: `PT${readMinutes}M`,
      inLanguage: 'en',
      url: canonicalUrl,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: window.location.origin,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Blog',
          item: `${window.location.origin}/blog`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: post.title,
          item: canonicalUrl,
        },
      ],
    },
  ];

  if (validFaqs.length > 0) {
    graphNodes.push({
      '@type': 'FAQPage',
      mainEntity: validFaqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question.trim(),
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer.trim(),
        },
      })),
    });
  }

  const structuredData: Record<string, unknown> = {
    '@graph': graphNodes,
  };

  const shareUrlEncoded = encodeURIComponent(canonicalUrl);
  const whatsappShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `${post.title} — ${canonicalUrl}`
  )}`;
  const linkedinShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrlEncoded}`;
  const effectiveRobots =
    post.noindex || post.status !== 'published' ? 'noindex, nofollow' : undefined;

  return (
    <MainLayout
      title={pageTitle}
      description={metaDesc}
      seo={{
        ogType: 'article',
        keywords: allKeywords,
        author: post.author || siteSettings.ownerName,
        image: publicOgImage,
        imageAlt: post.featuredImageAlt || post.title,
        publishedTime: post.publishedDate || undefined,
        modifiedTime: post.updatedDate || post.publishedDate || undefined,
        section: post.category,
        tags: post.tags,
        robots: effectiveRobots,
        canonicalUrl: customCanonical,
        ogTitle: post.ogTitle?.trim() || undefined,
        ogDescription: post.ogDescription?.trim() || undefined,
        twitterCard: post.twitterCard,
      }}
      structuredData={structuredData}
    >
      {/* a. Subtle Reading Progress Indicator flush beneath sticky header */}
      {!shouldReduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 right-0 top-16 z-40 h-[2.5px] bg-[var(--border)]/40"
        >
          <motion.div
            style={{ scaleX: scrollYProgress }}
            className="h-full w-full origin-left bg-[var(--accent)]"
          />
        </div>
      )}

      <article className="mx-auto max-w-[1180px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)]"
        >
          <Link to="/" className="transition-colors hover:text-[var(--ink)]">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link to="/blog" className="transition-colors hover:text-[var(--ink)]">
            Blog
          </Link>
          {post.category && (
            <>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <Link
                to={`/blog?category=${encodeURIComponent(post.category)}`}
                className="font-medium text-[var(--accent)] hover:underline"
              >
                {post.category}
              </Link>
            </>
          )}
          {post.status !== 'published' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-medium uppercase text-[var(--warning)]">
                {post.status === 'unlisted'
                  ? 'Unlisted Link'
                  : `${BLOG_POST_STATUS_LABELS[post.status]} Preview`}
              </span>
            </>
          )}
        </nav>

        {/* Article Header with single clear H1 */}
        <header className="mt-6 max-w-4xl border-b border-[var(--border)] pb-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
            <Link
              to={`/blog?category=${encodeURIComponent(post.category)}`}
              className="font-medium text-[var(--accent)] hover:underline"
            >
              {post.category}
            </Link>
            {post.publishedDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Published{' '}
                  <time dateTime={post.publishedDate} className="font-mono tabular-nums">
                    {formatBlogDate(post.publishedDate)}
                  </time>
                </span>
              </>
            )}
            {post.updatedDate && post.updatedDate !== post.publishedDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Updated{' '}
                  <time dateTime={post.updatedDate} className="font-mono tabular-nums">
                    {formatBlogDate(post.updatedDate)}
                  </time>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {readMinutes} min read
            </span>
          </div>

          <h1 className="font-editorial mt-4 text-3xl font-medium leading-[1.12] tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
            {post.title}
          </h1>

          {post.metaDescription && (
            <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              {post.metaDescription}
            </p>
          )}

          {/* Author & Reader Action Bar (Save + Copy Link + LinkedIn + WhatsApp) */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3">
              {siteSettings.portraitImageUrl ? (
                <ResolvedImg
                  src={siteSettings.portraitImageUrl}
                  alt={post.author || siteSettings.ownerName}
                  className="h-10 w-10 rounded-full border border-[var(--border)] object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] font-editorial text-sm font-medium text-[var(--ink)]"
                >
                  {(post.author || siteSettings.ownerName).slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-[var(--ink)]">
                  {post.author || siteSettings.ownerName}
                </p>
                <p className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                  {wordCount.toLocaleString()} words
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleBookmark}
                aria-pressed={isSaved}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  isSaved
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                    <span className="text-[var(--accent)]">Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <a
                href={linkedinShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share on LinkedIn"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>LinkedIn</span>
              </a>

              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share on WhatsApp"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </header>

        {/* Optional Multi-Part Series Banner */}
        {seriesNameClean && (
          <section
            aria-label={`Article series: ${seriesNameClean}`}
            className="mt-8 max-w-4xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Series: {seriesNameClean}
                  {post.seriesPart ? ` · Part ${post.seriesPart}` : ''}
                  {seriesPosts.length > 1 ? ` of ${seriesPosts.length}` : ''}
                </span>
              </div>
              {(seriesPrevPost || seriesNextPost) && (
                <div className="flex items-center gap-3 text-xs">
                  {seriesPrevPost && (
                    <Link
                      to={`/blog/${seriesPrevPost.slug}`}
                      className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Previous part</span>
                    </Link>
                  )}
                  {seriesNextPost && (
                    <Link
                      to={`/blog/${seriesNextPost.slug}`}
                      className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                    >
                      <span>Next part</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )}
            </div>

            {seriesPosts.length > 1 && (
              <ol className="mt-3 grid grid-cols-1 gap-1.5 border-t border-[var(--border)] pt-3 sm:grid-cols-2">
                {seriesPosts.map((sp, i) => {
                  const isCurrent = sp.slug === post.slug;
                  const partLabel = sp.seriesPart ? `Part ${sp.seriesPart}` : `#${i + 1}`;
                  return (
                    <li key={sp.slug} className="min-w-0 text-xs">
                      {isCurrent ? (
                        <span className="inline-flex max-w-full items-center gap-1.5 font-semibold text-[var(--ink)]">
                          <span className="font-mono text-[11px] text-[var(--accent)]">
                            {partLabel}:
                          </span>
                          <span className="truncate">{sp.title}</span>
                        </span>
                      ) : (
                        <Link
                          to={`/blog/${sp.slug}`}
                          className="inline-flex max-w-full items-center gap-1.5 text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
                        >
                          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                            {partLabel}:
                          </span>
                          <span className="truncate">{sp.title}</span>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        )}

        {/* Featured Cover Image (Consistent 16:9 Editorial Visual with Zero Duplicate Text) */}
        <figure className="mt-9 max-w-4xl">
          <div className="overflow-hidden rounded-2xl border border-[var(--border)]">
            <BlogCoverVisual
              imageUrl={post.featuredImageUrl}
              imageAlt={post.featuredImageAlt || post.title}
              title={post.title}
              category={post.category}
              focalPoint={post.featuredImageFocalPoint}
              ratio="16/9"
              priority
            />
          </div>
          {(post.featuredImageCaption ||
            post.featuredImageCredit ||
            post.featuredImageLicense) && (
            <figcaption className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              {post.featuredImageCaption && <span>{post.featuredImageCaption}</span>}
              {(post.featuredImageCredit || post.featuredImageLicense) && (
                <span className="font-mono text-[11px]">
                  {[post.featuredImageCredit?.trim(), post.featuredImageLicense?.trim()]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              )}
            </figcaption>
          )}
        </figure>

        {/* b. Mobile Table of Contents (Auto-generated from H2 & H3 headings) */}
        {showToc && (
          <details className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
              <span className="inline-flex items-center gap-2">
                <List className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Table of Contents</span>
              </span>
              <span className="font-mono text-[11px] font-normal tabular-nums text-[var(--ink-muted)]">
                {tocItems.length} sections
              </span>
            </summary>
            <ol className="mt-3 space-y-2 border-t border-[var(--border)] pt-3 text-sm">
              {tocItems.map((item) => (
                <li key={item.id} className={item.level === 'h3' ? 'pl-4 text-[13px]' : ''}>
                  <a
                    href={`#${item.id}`}
                    className="block py-0.5 text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        )}

        {/* Main Content + Sticky Desktop TOC */}
        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {/* Optional Key Takeaways Box */}
            {post.keyTakeaways && post.keyTakeaways.filter((t) => t.trim()).length > 0 && (
              <section
                aria-label="Key takeaways"
                className="mb-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
              >
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                  <ListChecks className="h-4 w-4" aria-hidden="true" />
                  <span>Key Takeaways</span>
                </p>
                <ul className="mt-3.5 space-y-2.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                  {post.keyTakeaways
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                </ul>
              </section>
            )}

            {/* Useful Introduction */}
            {post.introduction && (
              <section aria-label="Introduction" className="space-y-5 text-[17px]">
                {renderRichBodyBlocks(post.introduction)}
              </section>
            )}

            {/* Structured H2 & H3 Sections with Relevant Inline Images */}
            <div className="mt-10 space-y-10 text-[17px]">
              {(post.sections || []).map((section, idx) => {
                const headingId =
                  slugifyBlogText(section.id || section.heading) || `section-${idx + 1}`;
                return (
                  <section key={`${headingId}-${idx}`} className="scroll-mt-24 space-y-4">
                    {section.heading &&
                      (section.headingLevel === 'h3' ? (
                        <h3
                          id={headingId}
                          className="font-editorial scroll-mt-24 text-xl font-medium leading-snug tracking-[-0.02em] text-[var(--ink)] sm:text-2xl"
                        >
                          {section.heading}
                        </h3>
                      ) : (
                        <h2
                          id={headingId}
                          className="font-editorial scroll-mt-24 border-t border-[var(--border)] pt-7 text-2xl font-medium leading-snug tracking-[-0.025em] text-[var(--ink)] sm:text-3xl"
                        >
                          {section.heading}
                        </h2>
                      ))}

                    {section.body && (
                      <div className="space-y-5">{renderRichBodyBlocks(section.body)}</div>
                    )}

                    {section.imageUrl && (
                      <figure className="my-6">
                        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]">
                          <ResolvedImg
                            src={section.imageUrl}
                            alt={section.imageAlt || section.heading || post.title}
                            loading="lazy"
                            className="w-full max-h-[480px] object-cover"
                          />
                        </div>
                        {(section.imageCaption || section.imageAlt) && (
                          <figcaption className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                            {section.imageCaption || section.imageAlt}
                          </figcaption>
                        )}
                      </figure>
                    )}
                  </section>
                );
              })}
            </div>

            {/* Clear Conclusion */}
            {post.conclusion && (
              <section
                id="article-conclusion"
                aria-labelledby="article-conclusion-heading"
                className="mt-12 scroll-mt-24 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
              >
                <h2
                  id="article-conclusion-heading"
                  className="font-editorial text-2xl font-medium tracking-[-0.02em] text-[var(--ink)]"
                >
                  {post.conclusionHeading?.trim() || 'Key Takeaways & Conclusion'}
                </h2>
                <div className="mt-4 space-y-4 text-[16px]">
                  {renderRichBodyBlocks(post.conclusion)}
                </div>
              </section>
            )}

            {/* Optional Frequently Asked Questions (Matches FAQPage JSON-LD) */}
            {validFaqs.length > 0 && (
              <section
                id="article-faq"
                aria-labelledby="article-faq-heading"
                className="mt-10 scroll-mt-24 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <h2
                    id="article-faq-heading"
                    className="font-editorial text-2xl font-medium tracking-[-0.02em] text-[var(--ink)]"
                  >
                    Frequently Asked Questions
                  </h2>
                </div>
                <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                  {validFaqs.map((faq, idx) => (
                    <details key={idx} className="group p-5">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[var(--ink)] sm:text-[15px]">
                        <span>{faq.question}</span>
                        <ChevronDown
                          className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 group-open:rotate-180"
                          aria-hidden="true"
                        />
                      </summary>
                      <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {faq.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {/* c. Reader Feedback & e. End-of-Article Share Bar */}
            <section
              aria-label="Article feedback and sharing"
              className="mt-8 flex flex-col justify-between gap-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Was this article helpful?
                </p>
                {currentFeedback ? (
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {currentFeedback === 'yes'
                      ? 'Thanks for the feedback — glad this guide helped!'
                      : 'Thanks for letting me know — feel free to share what could be clearer via the Contact page.'}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Your response helps shape future articles and guides.
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleFeedback('yes')}
                    aria-pressed={currentFeedback === 'yes'}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      currentFeedback === 'yes'
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Yes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFeedback('no')}
                    aria-pressed={currentFeedback === 'no'}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      currentFeedback === 'no'
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>No</span>
                  </button>

                  {currentFeedback === 'no' && (
                    <Link
                      to="/contact"
                      className="ml-1 text-xs font-medium text-[var(--accent)] hover:underline"
                    >
                      Suggest an improvement
                    </Link>
                  )}
                </div>
              </div>

              <div className="border-t border-[var(--border)] pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                <p className="text-xs font-medium text-[var(--ink-muted)]">Share this article</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)]"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        <span className="text-[var(--accent)]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>

                  <a
                    href={linkedinShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Share this article on LinkedIn"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)]"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>LinkedIn</span>
                  </a>

                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Share this article on WhatsApp"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </section>

            {/* Trustworthy External References */}
            {validReferences.length > 0 && (
              <section
                aria-label="References and further reading"
                className="mt-12 border-t border-[var(--border)] pt-8"
              >
                <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                  References &amp; Further Reading
                </h2>
                <ul className="mt-4 space-y-3">
                  {validReferences.map((ref, idx) => {
                    const openNewTab = ref.newTab !== false;
                    const relTokens = ['noopener', 'noreferrer'];
                    if (ref.rel === 'nofollow') relTokens.push('nofollow');
                    if (ref.rel === 'sponsored') relTokens.push('sponsored');
                    const relValue = relTokens.join(' ');

                    return (
                      <li
                        key={`${ref.url}-${idx}`}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5"
                      >
                        <a
                          href={ref.url}
                          target={openNewTab ? '_blank' : undefined}
                          rel={relValue}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
                        >
                          <span>{ref.title}</span>
                          {openNewTab && (
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                        </a>
                        {ref.note && (
                          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                            {ref.note}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Topics & Taxonomy Links */}
            {post.tags.length > 0 && (
              <div className="mt-10 border-t border-[var(--border)] pt-6">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium text-[var(--ink-muted)]">Topics:</span>
                  {post.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/blog?tag=${encodeURIComponent(tag)}`}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Author Box */}
            <section
              aria-label="About the author"
              className="mt-10 flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4">
                {siteSettings.portraitImageUrl ? (
                  <ResolvedImg
                    src={siteSettings.portraitImageUrl}
                    alt={post.author || siteSettings.ownerName}
                    className="h-14 w-14 shrink-0 rounded-full border border-[var(--border)] object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] font-editorial text-lg font-medium text-[var(--ink)]"
                  >
                    {(post.author || siteSettings.ownerName).slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">Written by</p>
                  <p className="font-editorial mt-0.5 text-lg font-medium text-[var(--ink)]">
                    {post.author || siteSettings.ownerName}
                  </p>
                  <p className="mt-1 max-w-lg text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {post.authorBio?.trim() || siteSettings.heroSupportingDescription}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
                <Link
                  to="/about"
                  className="text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
                >
                  About {siteSettings.ownerName.split(' ')[0]}
                </Link>
                <Link
                  to="/contact"
                  className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap"
                >
                  Get in touch
                </Link>
              </div>
            </section>
          </div>

          {/* Sticky Desktop Sidebar: b. Auto-generated Table of Contents + Article Details */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-24 space-y-6">
              {showToc && (
                <nav
                  aria-label="Table of Contents"
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                    On This Page
                  </p>
                  <ol className="mt-3.5 space-y-2 text-[13px]">
                    {tocItems.map((item) => {
                      const active = activeHeadingId === item.id;
                      return (
                        <li
                          key={item.id}
                          className={item.level === 'h3' ? 'pl-3.5 text-[12px]' : ''}
                        >
                          <a
                            href={`#${item.id}`}
                            className={`block py-0.5 leading-snug transition-colors ${
                              active
                                ? 'font-semibold text-[var(--accent)]'
                                : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                            }`}
                          >
                            {item.label}
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                </nav>
              )}

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-xs">
                <p className="font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                  Article Details
                </p>
                <dl className="mt-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--ink-muted)]">Category</dt>
                    <dd className="font-medium text-[var(--ink)]">{post.category}</dd>
                  </div>
                  {post.publishedDate && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[var(--ink-muted)]">Published</dt>
                      <dd className="font-mono tabular-nums text-[var(--ink)]">
                        {formatBlogDate(post.publishedDate)}
                      </dd>
                    </div>
                  )}
                  {post.updatedDate && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[var(--ink-muted)]">Last Updated</dt>
                      <dd className="font-mono tabular-nums text-[var(--ink)]">
                        {formatBlogDate(post.updatedDate)}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--ink-muted)]">Reading Time</dt>
                    <dd className="font-mono tabular-nums text-[var(--ink)]">
                      {readMinutes} min · {wordCount.toLocaleString()} words
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </aside>
        </div>

        {/* d. Related Articles (Recommended by Category & Topics, Full-Card Clickable 4:3 Cards) */}
        {relatedArticles.length > 0 && (
          <section
            aria-label="Related articles"
            className="mt-16 border-t border-[var(--border)] pt-12"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--ink-muted)]">Keep Reading</p>
                <h2 className="font-editorial mt-1 text-2xl font-medium tracking-[-0.02em] text-[var(--ink)]">
                  Related Articles
                </h2>
              </div>
              <Link
                to="/blog"
                className="text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
              >
                View all articles
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedArticles.map((rel) => {
                const relReadMins = rel.readingTimeMinutes || estimateReadingTimeMinutes(rel);
                return (
                  <article
                    key={rel.slug}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--border-strong)]"
                  >
                    <BlogCoverVisual
                      imageUrl={rel.featuredImageUrl}
                      imageAlt={rel.featuredImageAlt || rel.title}
                      title={rel.title}
                      category={rel.category}
                      focalPoint={rel.featuredImageFocalPoint}
                      ratio="4/3"
                    />
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--ink-muted)]">
                          <span className="font-medium text-[var(--accent)]">{rel.category}</span>
                          {rel.publishedDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {formatBlogDate(rel.publishedDate)}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{relReadMins} min read</span>
                        </div>
                        <h3 className="font-editorial mt-2.5 text-lg font-medium leading-snug text-[var(--ink)]">
                          <Link
                            to={`/blog/${rel.slug}`}
                            className="transition-colors group-hover:text-[var(--accent)] focus:outline-none after:absolute after:inset-0 after:content-['']"
                          >
                            {rel.title}
                          </Link>
                        </h3>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {getBlogCardExcerpt(rel)}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
                        <span>Read article</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Previous / Next Article Navigation */}
        {(previousPost || nextPost) && (
          <nav
            aria-label="Adjacent blog articles"
            className="mt-12 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-8 sm:grid-cols-2"
          >
            <div>
              {previousPost && (
                <Link
                  to={`/blog/${previousPost.slug}`}
                  className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)]"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                    <ArrowLeft
                      className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
                      aria-hidden="true"
                    />
                    <span>Newer Article</span>
                  </span>
                  <span className="font-editorial mt-2 text-base font-medium leading-snug text-[var(--ink)] group-hover:text-[var(--accent)]">
                    {previousPost.title}
                  </span>
                </Link>
              )}
            </div>
            <div>
              {nextPost && (
                <Link
                  to={`/blog/${nextPost.slug}`}
                  className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-right transition-colors hover:border-[var(--border-strong)]"
                >
                  <span className="inline-flex items-center justify-end gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                    <span>Older Article</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="font-editorial mt-2 text-base font-medium leading-snug text-[var(--ink)] group-hover:text-[var(--accent)]">
                    {nextPost.title}
                  </span>
                </Link>
              )}
            </div>
          </nav>
        )}
      </article>
    </MainLayout>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Bookmark,
  BookOpen,
  Search,
  X,
} from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { BlogCoverVisual } from '../components/BlogCoverVisual';
import { useSiteData, type LiveBlogPost } from '../context/SiteDataContext';
import { estimateReadingTimeMinutes, formatBlogDate } from '../content/blog';

const BOOKMARKS_KEY = 'tme-blog-bookmarks';
const MAX_VISIBLE_TOPICS = 6;

type SortOption = 'newest' | 'oldest' | 'reading-time';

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

function getPostSummary(post: LiveBlogPost): string {
  return (post.metaDescription || post.introduction || '').trim();
}

export function BlogPage() {
  const { siteSettings, blogPosts } = useSiteData();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'All';
  const initialTag = searchParams.get('tag') || '';
  const initialSavedView = searchParams.get('view') === 'saved';

  const [activeCategory, setActiveCategory] = useState<string>(initialCategory);
  const [activeTag, setActiveTag] = useState<string>(initialTag);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [isSavedView, setIsSavedView] = useState<boolean>(initialSavedView);
  const [showAllTopics, setShowAllTopics] = useState<boolean>(false);
  const [bookmarks, setBookmarks] = useState<string[]>(readBookmarks);

  useEffect(() => {
    setActiveCategory(searchParams.get('category') || 'All');
    setActiveTag(searchParams.get('tag') || '');
    setIsSavedView(searchParams.get('view') === 'saved');
  }, [searchParams]);

  const toggleBookmark = (slug: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const publishedPosts = useMemo(
    () => blogPosts.filter((post) => post.status === 'published'),
    [blogPosts]
  );

  // Scoped base list: all published posts or dedicated Saved articles view
  const scopedBasePosts = useMemo(
    () =>
      isSavedView
        ? publishedPosts.filter((post) => bookmarks.includes(post.slug))
        : publishedPosts,
    [publishedPosts, isSavedView, bookmarks]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of scopedBasePosts) {
      const cat = post.category?.trim() || 'General';
      map.set(cat, (map.get(cat) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [scopedBasePosts]);

  const tagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of scopedBasePosts) {
      for (const tag of post.tags || []) {
        const clean = tag.trim();
        if (!clean) continue;
        map.set(clean, (map.get(clean) || 0) + 1);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [scopedBasePosts]);

  // Keep visible topic chips compact as the blog grows, always including the active tag if selected
  const visibleTopics = useMemo(() => {
    if (showAllTopics || tagCounts.length <= MAX_VISIBLE_TOPICS) {
      return tagCounts;
    }
    const top = tagCounts.slice(0, MAX_VISIBLE_TOPICS);
    if (
      activeTag &&
      !top.some(([t]) => t.toLowerCase() === activeTag.toLowerCase())
    ) {
      const activeMatch = tagCounts.find(
        ([t]) => t.toLowerCase() === activeTag.toLowerCase()
      );
      if (activeMatch) return [...top, activeMatch];
    }
    return top;
  }, [tagCounts, showAllTopics, activeTag]);

  const hiddenTopicCount = Math.max(0, tagCounts.length - visibleTopics.length);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = scopedBasePosts.filter((post) => {
      if (activeCategory !== 'All' && (post.category || 'General') !== activeCategory) {
        return false;
      }
      if (activeTag && !(post.tags || []).some((t) => t.toLowerCase() === activeTag.toLowerCase())) {
        return false;
      }
      if (q) {
        const haystack = [
          post.title,
          post.seoTitle,
          post.metaDescription,
          post.introduction,
          post.focusKeyword,
          ...(post.secondaryKeywords || []),
          post.category,
          ...(post.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'reading-time') {
        const aMins = a.readingTimeMinutes || estimateReadingTimeMinutes(a);
        const bMins = b.readingTimeMinutes || estimateReadingTimeMinutes(b);
        return aMins - bMins;
      }
      const aKey = a.publishedDate || a.updatedDate || '';
      const bKey = b.publishedDate || b.updatedDate || '';
      if (sortBy === 'oldest') {
        return aKey.localeCompare(bKey);
      }
      return bKey.localeCompare(aKey);
    });
  }, [scopedBasePosts, activeCategory, activeTag, searchQuery, sortBy]);

  const hasActiveFilters =
    activeCategory !== 'All' || Boolean(activeTag) || Boolean(searchQuery.trim());

  const leadPost = useMemo(() => {
    if (isSavedView || hasActiveFilters || filteredPosts.length === 0) return null;
    return filteredPosts.find((p) => p.featured) || filteredPosts[0];
  }, [filteredPosts, hasActiveFilters, isSavedView]);

  const gridPosts = useMemo(() => {
    if (!leadPost) return filteredPosts;
    return filteredPosts.filter((p) => p.slug !== leadPost.slug);
  }, [filteredPosts, leadPost]);

  // Selecting a category updates the article list WITHOUT resetting the user's search query
  const selectCategory = (cat: string) => {
    setActiveCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next, { replace: true });
  };

  const selectTag = (tag: string) => {
    const nextTag = activeTag.toLowerCase() === tag.toLowerCase() ? '' : tag;
    setActiveTag(nextTag);
    const next = new URLSearchParams(searchParams);
    if (!nextTag) next.delete('tag');
    else next.set('tag', nextTag);
    setSearchParams(next, { replace: true });
  };

  const openSavedView = () => {
    setIsSavedView(true);
    const next = new URLSearchParams(searchParams);
    next.set('view', 'saved');
    setSearchParams(next, { replace: true });
  };

  const exitSavedView = () => {
    setIsSavedView(false);
    const next = new URLSearchParams(searchParams);
    next.delete('view');
    setSearchParams(next, { replace: true });
  };

  const clearAllFilters = () => {
    setActiveCategory('All');
    setActiveTag('');
    setSearchQuery('');
    const next = new URLSearchParams();
    if (isSavedView) next.set('view', 'saved');
    setSearchParams(next, { replace: true });
  };

  const structuredData = useMemo(
    () => ({
      '@type': 'Blog',
      name: `Blog — ${siteSettings.ownerName}`,
      description: `Long-form articles, guides, and insights by ${siteSettings.ownerName} across web engineering, product design, community impact, and personal growth.`,
      author: {
        '@type': 'Person',
        name: siteSettings.ownerName,
      },
      blogPost: publishedPosts.slice(0, 20).map((post) => ({
        '@type': 'BlogPosting',
        headline: post.title,
        description: getPostSummary(post),
        datePublished: post.publishedDate || undefined,
        dateModified: post.updatedDate || post.publishedDate || undefined,
        url: `${window.location.origin}/blog/${post.slug}`,
        articleSection: post.category,
      })),
    }),
    [publishedPosts, siteSettings.ownerName]
  );

  const savedPublishedCount = useMemo(
    () => publishedPosts.filter((p) => bookmarks.includes(p.slug)).length,
    [publishedPosts, bookmarks]
  );

  return (
    <MainLayout
      title={
        isSavedView
          ? `Saved Articles — Blog · ${siteSettings.ownerName}`
          : `Blog — ${siteSettings.ownerName} · ${siteSettings.brandTitle}`
      }
      description={`Read in-depth articles and practical guides by ${siteSettings.ownerName} covering engineering, product design, community impact, and thoughtful building.`}
      seo={{
        ogType: 'website',
        author: siteSettings.ownerName,
        keywords: tagCounts.slice(0, 10).map(([tag]) => tag),
      }}
      structuredData={structuredData}
    >
      <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        {/* Editorial Masthead */}
        <header>
          {isSavedView ? (
            <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-8 sm:flex-row sm:items-end">
              <div>
                <button
                  type="button"
                  onClick={exitSavedView}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to all articles</span>
                </button>
                <h1 className="font-editorial mt-3 text-4xl font-medium leading-[1.12] tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
                  Saved Articles
                </h1>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
                  Your personal reading list stored locally in this browser —{' '}
                  <span className="font-mono text-sm tabular-nums text-[var(--ink)]">
                    {savedPublishedCount} {savedPublishedCount === 1 ? 'article' : 'articles'}
                  </span>{' '}
                  saved.
                </p>
              </div>

              {savedPublishedCount > 0 && (
                <button
                  type="button"
                  onClick={exitSavedView}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)]"
                >
                  Browse full library
                </button>
              )}
            </div>
          ) : (
            <div className="mb-8">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
                <span className="font-medium text-[var(--accent)]">Blog</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {publishedPosts.length} {publishedPosts.length === 1 ? 'Article' : 'Articles'}
                </span>
                {categoryCounts.length > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {categoryCounts.length} Categories
                    </span>
                  </>
                )}
              </div>

              <h1 className="font-editorial mt-3 max-w-3xl text-4xl font-medium leading-[1.12] tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
                Articles, Guides &amp; Field Notes
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
                Structured long-form writing on software engineering, product craftsmanship,
                community initiatives, and lessons learned while building and exploring.
              </p>
            </div>
          )}

          {/* 1. Discover Articles: Instant Search, Dedicated Saved View & Sort */}
          <section
            aria-label="Search and sort articles"
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold tracking-tight text-[var(--ink)] sm:text-lg">
                {isSavedView ? 'Search saved articles' : 'Discover articles'}
              </h2>
              <span className="text-xs text-[var(--ink-muted)]">Editorial library</span>
            </div>

            {/* Instant Search Bar with Clear Option */}
            <div className="relative mt-4">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles, topics, or keywords..."
                aria-label="Search articles, topics, or keywords"
                className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-11 pr-24 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 inline-flex h-8 -translate-y-1/2 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {/* Bottom Utility Row: Saved Articles View & Sort */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={isSavedView ? exitSavedView : openSavedView}
                aria-pressed={isSavedView}
                className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSavedView
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--ink)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${isSavedView ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>{isSavedView ? 'Viewing saved articles' : 'Saved articles'}</span>
                {savedPublishedCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
                    · {savedPublishedCount}
                  </span>
                )}
              </button>

              <label className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)]">
                <ArrowUpDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                <span className="sr-only">Sort articles</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort articles"
                  className="cursor-pointer bg-transparent pr-1 font-medium text-[var(--ink)] focus:outline-none"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="reading-time">Reading time</option>
                </select>
              </label>
            </div>
          </section>

          {/* 2. Category Navigation & Compact Popular Topics Chips */}
          {(categoryCounts.length > 0 || tagCounts.length > 0) && (
            <section
              aria-label="Category and topic filters"
              className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 sm:px-6"
            >
              {/* Categories Row */}
              {categoryCounts.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => selectCategory('All')}
                    aria-pressed={activeCategory === 'All'}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      activeCategory === 'All'
                        ? 'bg-[var(--ink)] text-[var(--bg)]'
                        : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span>All articles</span>
                    <span className="font-mono text-xs tabular-nums opacity-75">
                      · {scopedBasePosts.length}
                    </span>
                  </button>

                  {categoryCounts.map(([category, count]) => {
                    const isSelected = activeCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => selectCategory(category)}
                        aria-pressed={isSelected}
                        className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[var(--ink)] text-[var(--bg)]'
                            : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <span>{category}</span>
                        {categoryCounts.length > 1 && (
                          <span className="font-mono text-xs tabular-nums opacity-75">
                            · {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Popular Topics Row */}
              {tagCounts.length > 0 && (
                <div
                  className={`${
                    categoryCounts.length > 0 ? 'mt-4 border-t border-[var(--border)] pt-3.5' : ''
                  } flex flex-wrap items-center gap-2`}
                >
                  <span className="mr-1 text-[11px] font-medium tracking-[0.06em] uppercase text-[var(--ink-muted)]">
                    Popular topics
                  </span>

                  {visibleTopics.map(([tag, count]) => {
                    const isSelected = activeTag.toLowerCase() === tag.toLowerCase();
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => selectTag(tag)}
                        aria-pressed={isSelected}
                        className={`inline-flex min-h-7 items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                          isSelected
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                            : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <span>{tag}</span>
                        {count > 1 && (
                          <span className="font-mono text-[10px] tabular-nums opacity-80">
                            · {count}
                          </span>
                        )}
                        {isSelected && <X className="h-3 w-3" aria-hidden="true" />}
                      </button>
                    );
                  })}

                  {hiddenTopicCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAllTopics(true)}
                      className="inline-flex min-h-7 items-center rounded-full px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] whitespace-nowrap"
                    >
                      +{hiddenTopicCount} more
                    </button>
                  )}

                  {showAllTopics && tagCounts.length > MAX_VISIBLE_TOPICS && (
                    <button
                      type="button"
                      onClick={() => setShowAllTopics(false)}
                      className="inline-flex min-h-7 items-center rounded-full px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] whitespace-nowrap"
                    >
                      Show fewer
                    </button>
                  )}

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="ml-auto inline-flex min-h-7 items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset filters</span>
                    </button>
                  )}
                </div>
              )}
            </section>
          )}
        </header>

        {/* Active Filter Context Line (when filtering or searching) */}
        {hasActiveFilters && filteredPosts.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <p>
              Showing{' '}
              <span className="font-mono font-medium tabular-nums text-[var(--ink)]">
                {filteredPosts.length}
              </span>{' '}
              {filteredPosts.length === 1 ? 'article' : 'articles'}
              {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}
              {activeTag ? ` tagged "${activeTag}"` : ''}
              {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
            </p>
          </div>
        )}

        {/* 3. Featured Editorial Lead Card (Full Card Clickable, Independent Bookmark, 5:4 Image Ratio, Zero Duplicate Category) */}
        {leadPost && (
          <section aria-label="Featured article" className="mt-10">
            <article className="group relative grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--border-strong)] lg:grid-cols-12">
              <div className="lg:col-span-6">
                <BlogCoverVisual
                  imageUrl={leadPost.featuredImageUrl}
                  imageAlt={leadPost.featuredImageAlt || leadPost.title}
                  title={leadPost.title}
                  category={leadPost.category}
                  ratio="5/4"
                  priority
                  className="lg:aspect-auto lg:h-full lg:min-h-[380px]"
                />
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:p-10">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-muted)]">
                      <span className="font-medium text-[var(--accent)]">{leadPost.category}</span>
                      {leadPost.publishedDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <time
                            dateTime={leadPost.publishedDate}
                            className="font-mono tabular-nums"
                          >
                            {formatBlogDate(leadPost.publishedDate)}
                          </time>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {leadPost.readingTimeMinutes || estimateReadingTimeMinutes(leadPost)} min
                        read
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleBookmark(leadPost.slug);
                      }}
                      aria-label={
                        bookmarks.includes(leadPost.slug)
                          ? `Remove ${leadPost.title} from saved`
                          : `Save ${leadPost.title}`
                      }
                      aria-pressed={bookmarks.includes(leadPost.slug)}
                      className="relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                    >
                      <Bookmark
                        className={`h-4 w-4 ${
                          bookmarks.includes(leadPost.slug)
                            ? 'fill-[var(--accent)] text-[var(--accent)]'
                            : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <h2 className="font-editorial mt-4 text-2xl font-medium leading-[1.18] tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                    <Link
                      to={`/blog/${leadPost.slug}`}
                      className="transition-colors group-hover:text-[var(--accent)] focus:outline-none after:absolute after:inset-0 after:content-['']"
                    >
                      {leadPost.title}
                    </Link>
                  </h2>

                  <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-[15px]">
                    {getPostSummary(leadPost)}
                  </p>
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
                  <div className="min-w-0 truncate text-xs text-[var(--ink-muted)]">
                    <span className="font-medium text-[var(--ink)]">{leadPost.author}</span>
                    {leadPost.tags.length > 0 && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{leadPost.tags.slice(0, 3).join(' · ')}</span>
                      </>
                    )}
                  </div>

                  <span className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors group-hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0">
                    <span>Read Article</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </div>
            </article>
          </section>
        )}

        {/* Articles Grid or Useful Empty State */}
        <section
          aria-label={isSavedView ? 'Saved blog articles' : 'All blog articles'}
          className="mt-10"
        >
          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center">
              {isSavedView && savedPublishedCount === 0 ? (
                <>
                  <Bookmark
                    className="mx-auto h-7 w-7 text-[var(--ink-muted)]"
                    aria-hidden="true"
                  />
                  <h2 className="font-editorial mt-4 text-2xl font-medium text-[var(--ink)]">
                    No saved articles yet
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Bookmark any article while browsing to build your personal reading list right
                    here.
                  </p>
                  <button
                    type="button"
                    onClick={exitSavedView}
                    className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <span>Browse all articles</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <>
                  <BookOpen
                    className="mx-auto h-7 w-7 text-[var(--ink-muted)]"
                    aria-hidden="true"
                  />
                  <h2 className="font-editorial mt-4 text-2xl font-medium text-[var(--ink)]">
                    No matching articles found
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {searchQuery.trim()
                      ? `Nothing matched "${searchQuery.trim()}"${
                          activeCategory !== 'All' ? ` in ${activeCategory}` : ''
                        }${activeTag ? ` with topic ${activeTag}` : ''}. Try a broader keyword or clear your filters.`
                      : 'No articles match the selected category and topic combination.'}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                    {searchQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                      >
                        Clear search
                      </button>
                    )}
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="inline-flex min-h-10 items-center rounded-lg bg-[var(--ink)] px-5 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
                      >
                        Reset all filters
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {gridPosts.map((post) => {
                const isSaved = bookmarks.includes(post.slug);
                const readMins = post.readingTimeMinutes || estimateReadingTimeMinutes(post);
                return (
                  <article
                    key={post.slug}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--border-strong)]"
                  >
                    {/* Consistent 4:3 visual ratio with high-scale artwork / intentional crop and zero duplicate category text */}
                    <BlogCoverVisual
                      imageUrl={post.featuredImageUrl}
                      imageAlt={post.featuredImageAlt || post.title}
                      title={post.title}
                      category={post.category}
                      ratio="4/3"
                    />

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--ink-muted)]">
                            <span className="font-medium text-[var(--accent)]">
                              {post.category}
                            </span>
                            {post.publishedDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <time
                                  dateTime={post.publishedDate}
                                  className="font-mono tabular-nums"
                                >
                                  {formatBlogDate(post.publishedDate)}
                                </time>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{readMins} min read</span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              toggleBookmark(post.slug);
                            }}
                            aria-label={
                              isSaved
                                ? `Remove ${post.title} from saved`
                                : `Save ${post.title}`
                            }
                            aria-pressed={isSaved}
                            className="relative z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                          >
                            <Bookmark
                              className={`h-3.5 w-3.5 ${
                                isSaved ? 'fill-[var(--accent)] text-[var(--accent)]' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        <h2 className="font-editorial mt-3 text-xl font-medium leading-snug tracking-[-0.02em] text-[var(--ink)]">
                          <Link
                            to={`/blog/${post.slug}`}
                            className="transition-colors group-hover:text-[var(--accent)] focus:outline-none after:absolute after:inset-0 after:content-['']"
                          >
                            {post.title}
                          </Link>
                        </h2>

                        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {getPostSummary(post)}
                        </p>
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                        <span className="truncate text-xs text-[var(--ink-muted)]">
                          {post.tags.length > 0 ? post.tags.slice(0, 3).join(' · ') : post.author}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] whitespace-nowrap shrink-0">
                          <span>Read</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </MainLayout>
  );
}

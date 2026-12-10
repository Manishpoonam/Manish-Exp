import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Bookmark,
  Check,
  ChevronDown,
  Search,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { MainLayout } from '../layouts/MainLayout';
import { useSiteData, type LiveBlogPost } from '../context/SiteDataContext';
import { estimateReadingTimeMinutes } from '../content/blog';
import {
  BlogBentoSkeleton,
  BlogEmptyIllustration,
  BlogHeaderBackdrop,
} from '../components/blog/BlogBentoPrimitives';
import {
  AuthorBentoTile,
  FeaturedBentoTile,
  StandardBentoTile,
  SubscribeFollowBentoTile,
} from '../components/blog/BlogBentoCards';

const BOOKMARKS_KEY = 'tme-blog-bookmarks';
const MAX_VISIBLE_TOPICS = 8;
const COMPACT_SCROLL_THRESHOLD = 80;
const COMPACT_TOOLBAR_HEIGHT = 57; // py-2 (16px) + h-10 (40px) + 1px hairline border

type SortOption = 'newest' | 'oldest' | 'reading-time';

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  'reading-time': 'Shortest read',
};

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
  const { authReady, siteSettings, blogPosts } = useSiteData();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const initialCategory = searchParams.get('category') || 'All';
  const initialTag = searchParams.get('tag') || '';
  const initialSavedView = searchParams.get('view') === 'saved';

  const [activeCategory, setActiveCategory] = useState<string>(initialCategory);
  const [activeTag, setActiveTag] = useState<string>(initialTag);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [isSavedView, setIsSavedView] = useState<boolean>(initialSavedView);
  const [showAllTopics, setShowAllTopics] = useState<boolean>(false);
  const [sortMenuOpen, setSortMenuOpen] = useState<boolean>(false);
  const [bookmarks, setBookmarks] = useState<string[]>(readBookmarks);
  const [transitioningSlug, setTransitioningSlug] = useState<string | null>(null);
  const [isCompactToolbar, setIsCompactToolbar] = useState<boolean>(false);
  const [toolbarSpacerHeight, setToolbarSpacerHeight] = useState<number>(0);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(false);
  const [isChipsOverflowing, setIsChipsOverflowing] = useState<boolean>(false);
  const [chipScrollEdges, setChipScrollEdges] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });
  const [activePillRect, setActivePillRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    ready: boolean;
    animate: boolean;
  }>({ left: 0, top: 0, width: 0, height: 0, ready: false, animate: false });

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);
  const stickyBarRef = useRef<HTMLDivElement | null>(null);
  const expandedHeightRef = useRef<number>(0);
  const chipsScrollRef = useRef<HTMLDivElement | null>(null);
  const chipButtonRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());

  // Top-of-page scroll progress bar
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    setActiveCategory(searchParams.get('category') || 'All');
    setActiveTag(searchParams.get('tag') || '');
    setIsSavedView(searchParams.get('view') === 'saved');
  }, [searchParams]);

  // Measure expanded toolbar height so compacting at 80px scroll causes zero layout jump
  useLayoutEffect(() => {
    const el = stickyBarRef.current;
    if (!el) return;
    if (!isCompactToolbar) {
      expandedHeightRef.current = el.offsetHeight;
      setToolbarSpacerHeight(0);
    } else if (expandedHeightRef.current > 0) {
      setToolbarSpacerHeight(Math.max(0, expandedHeightRef.current - COMPACT_TOOLBAR_HEIGHT));
    }
  }, [isCompactToolbar, showAllTopics, activeCategory, activeTag, isSavedView]);

  // Track <768px viewport so fade-edge mask applies ONLY on mobile when scrollable
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Recapture expanded height on resize when not compact
  useEffect(() => {
    const onResize = () => {
      if (!isCompactToolbar && stickyBarRef.current) {
        expandedHeightRef.current = stickyBarRef.current.offsetHeight;
      }
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [isCompactToolbar]);

  // Switch sticky toolbar to compact state after ~80px of scroll (with slight hysteresis to prevent flicker)
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const y = window.scrollY;
        setIsCompactToolbar((prev) => {
          if (!prev && y > COMPACT_SCROLL_THRESHOLD) return true;
          if (prev && y < COMPACT_SCROLL_THRESHOLD - 20) return false;
          return prev;
        });
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Close sort dropdown on click outside or Escape
  useEffect(() => {
    if (!sortMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [sortMenuOpen]);

  const toggleBookmark = useCallback((slug: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  // View Transitions API navigation with graceful fallback
  const navigateWithTransition = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        e.button !== 0 ||
        shouldReduceMotion
      ) {
        return;
      }

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      };
      if (typeof doc.startViewTransition !== 'function') {
        return;
      }

      e.preventDefault();
      flushSync(() => setTransitioningSlug(slug));
      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          navigate(`/blog/${slug}`);
        });
      });
      void transition.finished.finally(() => {
        setTransitioningSlug(null);
      });
    },
    [navigate, shouldReduceMotion]
  );

  const publishedPosts = useMemo(
    () => blogPosts.filter((post) => post.status === 'published'),
    [blogPosts]
  );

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

  const secondaryPosts = useMemo(() => {
    if (!leadPost) return filteredPosts;
    return filteredPosts.filter((p) => p.slug !== leadPost.slug);
  }, [filteredPosts, leadPost]);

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

  const savedPublishedCount = useMemo(
    () => publishedPosts.filter((p) => bookmarks.includes(p.slug)).length,
    [publishedPosts, bookmarks]
  );

  const structuredData = useMemo(
    () => ({
      '@type': 'Blog',
      name: `Blog | ${siteSettings.ownerName}`,
      description: `Editorial essays, engineering guides, and product field notes by ${siteSettings.ownerName}.`,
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

  const headlineWords = useMemo(
    () =>
      (isSavedView ? 'Saved Articles' : 'Articles, Guides & Field Notes').split(' '),
    [isSavedView]
  );

  const categoryTabs = useMemo(
    () => [
      { name: 'All', label: 'All', count: scopedBasePosts.length },
      ...categoryCounts.map(([name, count]) => ({ name, label: name, count })),
    ],
    [scopedBasePosts.length, categoryCounts]
  );

  // Measure active chip geometry for a crisp transform-only sliding indicator (zero scale/width distortion)
  const updateActivePill = useCallback(
    (animate: boolean) => {
      const activeBtn = chipButtonRefs.current.get(activeCategory);
      if (!activeBtn) return;
      setActivePillRect((prev) => ({
        left: activeBtn.offsetLeft,
        top: activeBtn.offsetTop,
        width: activeBtn.offsetWidth,
        height: activeBtn.offsetHeight,
        ready: true,
        animate: animate && prev.ready && !shouldReduceMotion,
      }));
    },
    [activeCategory, shouldReduceMotion]
  );

  // Measure chip row overflow (all viewports) + mobile fade edges (strictly < 768px when overflowing)
  const updateChipScrollEdges = useCallback(() => {
    const scroller = chipsScrollRef.current;
    if (!scroller) return;

    const scrollable = scroller.scrollWidth > scroller.clientWidth + 2;
    setIsChipsOverflowing((prev) => (prev === scrollable ? prev : scrollable));

    if (!isMobileViewport || !scrollable) {
      setChipScrollEdges((prev) =>
        prev.left || prev.right ? { left: false, right: false } : prev
      );
      return;
    }

    const left = scroller.scrollLeft > 2;
    const right = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 2;
    setChipScrollEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right }
    );
  }, [isMobileViewport]);

  useLayoutEffect(() => {
    updateActivePill(true);
    updateChipScrollEdges();
  }, [activeCategory, categoryTabs, isCompactToolbar, updateActivePill, updateChipScrollEdges]);

  useEffect(() => {
    const scroller = chipsScrollRef.current;
    if (!scroller) return;
    const handleScroll = () => updateChipScrollEdges();
    scroller.addEventListener('scroll', handleScroll, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        updateActivePill(false);
        updateChipScrollEdges();
      });
      ro.observe(scroller);
      const activeBtn = chipButtonRefs.current.get(activeCategory);
      if (activeBtn) ro.observe(activeBtn);
    }

    return () => {
      scroller.removeEventListener('scroll', handleScroll);
      ro?.disconnect();
    };
  }, [activeCategory, updateActivePill, updateChipScrollEdges]);

  const chipsMaskStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!isMobileViewport || (!chipScrollEdges.left && !chipScrollEdges.right)) {
      return undefined;
    }
    let gradient = '';
    if (chipScrollEdges.left && chipScrollEdges.right) {
      gradient =
        'linear-gradient(to right, transparent 0px, black 14px, black calc(100% - 20px), transparent 100%)';
    } else if (chipScrollEdges.right) {
      gradient =
        'linear-gradient(to right, black 0px, black calc(100% - 20px), transparent 100%)';
    } else {
      gradient = 'linear-gradient(to right, transparent 0px, black 14px, black 100%)';
    }
    return {
      WebkitMaskImage: gradient,
      maskImage: gradient,
    };
  }, [isMobileViewport, chipScrollEdges]);

  // Balanced Bento grid layout:
  // - Perspective lives on each grid wrapper (never on cards)
  // - Row 1: Featured (7 cols) + Second article (5 cols) at equal height (Featured defines row height)
  // - Row 2 (or closing row when 3+ articles): Author (6 cols) + Follow & Connect (6 cols) full width
  // - Zero empty cells for 1, 2, 3, or 4+ articles; single column on mobile
  const renderBentoGrid = () => {
    if (leadPost) {
      const count = filteredPosts.length;

      if (count === 1) {
        return (
          <div className="space-y-5 lg:space-y-6">
            <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-12 lg:gap-6 [perspective:1200px]">
              <FeaturedBentoTile
                post={leadPost}
                isSaved={bookmarks.includes(leadPost.slug)}
                onToggleBookmark={toggleBookmark}
                onNavigateWithTransition={navigateWithTransition}
                transitioningSlug={transitioningSlug}
                index={0}
                className="md:col-span-12 lg:col-span-12"
              />
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-12 lg:gap-6 [perspective:1200px]">
              <AuthorBentoTile
                siteSettings={siteSettings}
                articleCount={publishedPosts.length}
                index={1}
                className="md:col-span-6 lg:col-span-6"
              />
              <SubscribeFollowBentoTile
                siteSettings={siteSettings}
                index={2}
                className="md:col-span-6 lg:col-span-6"
              />
            </div>
          </div>
        );
      }

      const secondPost = secondaryPosts[0];
      const restPosts = secondaryPosts.slice(1);
      const restRemainder = restPosts.length % 3;

      return (
        <div className="space-y-5 lg:space-y-6">
          {/* Row 1: Featured (7/12) + Second Article (5/12) at equal height */}
          <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-12 lg:gap-6 [perspective:1200px]">
            <FeaturedBentoTile
              post={leadPost}
              isSaved={bookmarks.includes(leadPost.slug)}
              onToggleBookmark={toggleBookmark}
              onNavigateWithTransition={navigateWithTransition}
              transitioningSlug={transitioningSlug}
              index={0}
              className="md:col-span-12 lg:col-span-7"
            />
            {secondPost && (
              <StandardBentoTile
                post={secondPost}
                isSaved={bookmarks.includes(secondPost.slug)}
                onToggleBookmark={toggleBookmark}
                onNavigateWithTransition={navigateWithTransition}
                transitioningSlug={transitioningSlug}
                index={1}
                matchRowHeight
                className="md:col-span-12 lg:col-span-5"
              />
            )}
          </div>

          {/* Additional articles when 3+ articles exist — rebalanced with zero empty cells */}
          {restPosts.length > 0 && (
            <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-12 lg:gap-6 [perspective:1200px]">
              {restPosts.map((post, idx) => {
                const isLast = idx === restPosts.length - 1;
                const isSecondLast = idx === restPosts.length - 2;
                let spanClass = 'md:col-span-6 lg:col-span-4';
                let tileLayout: 'vertical' | 'horizontal' = 'vertical';

                if (restPosts.length === 1 || (restRemainder === 1 && isLast)) {
                  spanClass = 'md:col-span-12 lg:col-span-12';
                  tileLayout = 'horizontal';
                } else if (restPosts.length === 2 || (restRemainder === 2 && (isLast || isSecondLast))) {
                  spanClass = 'md:col-span-6 lg:col-span-6';
                }

                return (
                  <StandardBentoTile
                    key={post.slug}
                    post={post}
                    isSaved={bookmarks.includes(post.slug)}
                    onToggleBookmark={toggleBookmark}
                    onNavigateWithTransition={navigateWithTransition}
                    transitioningSlug={transitioningSlug}
                    index={idx + 2}
                    layout={tileLayout}
                    className={spanClass}
                  />
                );
              })}
            </div>
          )}

          {/* Row 2 (for 2 articles) / Closing Row: Author + Follow & Connect side by side, full width */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12 lg:gap-6 [perspective:1200px]">
            <AuthorBentoTile
              siteSettings={siteSettings}
              articleCount={publishedPosts.length}
              index={restPosts.length + 2}
              className="md:col-span-6 lg:col-span-6"
            />
            <SubscribeFollowBentoTile
              siteSettings={siteSettings}
              index={restPosts.length + 3}
              className="md:col-span-6 lg:col-span-6"
            />
          </div>
        </div>
      );
    }

    // Filtered / Search / Saved view: dynamically stretch cards to fill every row
    const total = filteredPosts.length;
    const rem = total % 3;

    return (
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-12 lg:gap-6 [perspective:1200px]">
        {filteredPosts.map((post, idx) => {
          const isLast = idx === total - 1;
          const isSecondLast = idx === total - 2;
          let spanClass = 'md:col-span-6 lg:col-span-4';
          let tileLayout: 'vertical' | 'horizontal' = 'vertical';

          if (total === 1) {
            spanClass = 'md:col-span-12 lg:col-span-12';
            tileLayout = 'horizontal';
          } else if (total === 2) {
            spanClass = 'md:col-span-6 lg:col-span-6';
          } else if (rem === 1 && isLast) {
            spanClass = 'md:col-span-12 lg:col-span-12';
            tileLayout = 'horizontal';
          } else if (rem === 2 && (isLast || isSecondLast)) {
            spanClass = 'md:col-span-6 lg:col-span-6';
          }

          return (
            <StandardBentoTile
              key={post.slug}
              post={post}
              isSaved={bookmarks.includes(post.slug)}
              onToggleBookmark={toggleBookmark}
              onNavigateWithTransition={navigateWithTransition}
              transitioningSlug={transitioningSlug}
              index={idx}
              layout={tileLayout}
              className={spanClass}
            />
          );
        })}
      </div>
    );
  };

  return (
    <MainLayout
      title={
        isSavedView
          ? `Saved Articles | Blog | ${siteSettings.ownerName}`
          : `Blog | ${siteSettings.ownerName}`
      }
      description={`Explore editorial articles, engineering guides, and field notes by ${siteSettings.ownerName} on web architecture, calm product design, and building thoughtful software.`}
      seo={{
        ogType: 'website',
        author: siteSettings.ownerName,
        image: leadPost?.featuredImageUrl || undefined,
        imageAlt: leadPost?.featuredImageAlt || `Blog | ${siteSettings.ownerName}`,
        keywords: tagCounts.slice(0, 10).map(([tag]) => tag),
      }}
      structuredData={structuredData}
    >
      {/* Scroll progress bar pinned to the top viewport edge */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="fixed left-0 right-0 top-0 z-50 h-[2.5px] origin-left bg-[var(--accent)]"
      />

      <div className="overflow-x-clip">
        {/* 1. Editorial Bento Masthead */}
        <section className="relative border-b border-[var(--border)]">
          <BlogHeaderBackdrop />

          <div className="relative mx-auto max-w-[1240px] px-5 pb-10 pt-12 sm:px-8 sm:pb-12 sm:pt-16 lg:px-12 lg:pt-20">
            {isSavedView ? (
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div className="w-full lg:max-w-[68%]">
                  <button
                    type="button"
                    onClick={exitSavedView}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back to all articles</span>
                  </button>

                  <h1 className="font-editorial mt-3 text-[clamp(2.5rem,5vw,4.5rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[var(--ink)]">
                    {headlineWords.map((word, idx) => (
                      <motion.span
                        key={`saved-${word}-${idx}`}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.38,
                          delay: shouldReduceMotion ? 0 : idx * 0.055,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="mr-[0.26em] inline-block"
                      >
                        {word}
                      </motion.span>
                    ))}
                  </h1>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 px-3 py-1 font-mono text-xs tabular-nums text-[var(--ink)] backdrop-blur-sm">
                      {savedPublishedCount}{' '}
                      {savedPublishedCount === 1 ? 'Saved Article' : 'Saved Articles'}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)]/75 px-3 py-1 font-mono text-xs text-[var(--ink-secondary)]">
                      Stored in this browser
                    </span>
                  </div>
                </div>

                {savedPublishedCount > 0 && (
                  <button
                    type="button"
                    onClick={exitSavedView}
                    className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                  >
                    Browse full library
                  </button>
                )}
              </div>
            ) : (
              <div>
                {/* Stats line as refined small pills */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 px-3 py-1 font-mono text-xs font-medium tabular-nums text-[var(--ink)] backdrop-blur-sm">
                    {publishedPosts.length}{' '}
                    {publishedPosts.length === 1 ? 'Article' : 'Articles'}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 px-3 py-1 font-mono text-xs tabular-nums text-[var(--ink-secondary)] backdrop-blur-sm">
                    {categoryCounts.length}{' '}
                    {categoryCounts.length === 1 ? 'Category' : 'Categories'}
                  </span>
                </div>

                {/* Word-by-word animated display headline using up to 2/3 of container width */}
                <h1 className="font-editorial mt-5 w-full text-[clamp(2.5rem,5vw,4.5rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[var(--ink)] lg:max-w-[68%]">
                  {headlineWords.map((word, idx) => (
                    <motion.span
                      key={`${word}-${idx}`}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.42,
                        delay: shouldReduceMotion ? 0 : idx * 0.055,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="mr-[0.24em] inline-block"
                    >
                      {word}
                    </motion.span>
                  ))}
                </h1>

                <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                  Long-form essays and practical field notes on software architecture, calm product
                  craft, community impact, and lessons learned while building.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 2. Full-Width Sticky Toolbar sitting cleanly at top-16 (below h-16 z-40 navbar) */}
        <div
          ref={stickyBarRef}
          role="region"
          aria-label="Search, category filters, sort, and saved articles"
          className={`sticky top-16 z-30 w-full border-b transition-[background-color,box-shadow,border-color] duration-[250ms] ease-out ${
            isCompactToolbar
              ? 'border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] shadow-[0_8px_24px_-12px_rgba(0,0,0,0.14)] backdrop-blur-[16px] dark:shadow-[0_10px_28px_-12px_rgba(0,0,0,0.6)]'
              : 'border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur-[16px]'
          }`}
        >
          <div
            className={`mx-auto max-w-[1240px] px-5 transition-[padding] duration-[250ms] ease-out sm:px-8 lg:px-12 ${
              isCompactToolbar ? 'py-2' : 'py-3.5'
            }`}
          >
            {/* Primary Control Row: single-line in compact mode (<= 56px total height on mobile & desktop) */}
            <div
              className={`flex items-center gap-2 transition-all duration-[250ms] ease-out ${
                isCompactToolbar
                  ? 'h-10 flex-nowrap'
                  : 'flex-wrap md:flex-nowrap md:gap-3'
              }`}
            >
              {/* Search Field (placeholder + magnifier icon, no shortcut hint) */}
              <div
                className={`relative flex items-center transition-[width] duration-[250ms] ease-out ${
                  isCompactToolbar
                    ? 'w-[126px] shrink-0 sm:w-[175px] md:w-[185px] lg:w-[250px]'
                    : 'w-full md:w-[190px] lg:w-[270px] md:shrink-0'
                }`}
              >
                <Search
                  className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isCompactToolbar ? 'Search…' : 'Search articles…'}
                  aria-label="Search articles, topics, or keywords"
                  className={`w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-[height,border-color] duration-200 focus:border-[var(--accent)] focus:outline-none ${
                    searchQuery ? 'pr-9' : 'pr-3'
                  } ${isCompactToolbar ? 'h-9' : 'h-10'}`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="absolute right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Category Chips: overflow-visible unless actually overflowing; mobile fade only < 768px when scrollable */}
              <div className="relative min-w-0 flex-1 overflow-visible">
                <div
                  ref={chipsScrollRef}
                  className={`relative flex items-center gap-1 p-1 ${
                    isChipsOverflowing ? 'overflow-x-auto no-scrollbar' : 'overflow-visible'
                  }`}
                  style={chipsMaskStyle}
                >
                  {activePillRect.ready && (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute left-0 top-0 rounded-xl bg-[var(--ink)] ${
                        activePillRect.animate
                          ? 'transition-transform duration-200 ease-out'
                          : ''
                      }`}
                      style={{
                        width: `${activePillRect.width}px`,
                        height: `${activePillRect.height}px`,
                        transform: `translate3d(${activePillRect.left}px, ${activePillRect.top}px, 0)`,
                      }}
                    />
                  )}
                  {categoryTabs.map((cat) => {
                    const isSelected = activeCategory === cat.name;
                    return (
                      <button
                        key={cat.name}
                        ref={(el) => {
                          chipButtonRefs.current.set(cat.name, el);
                        }}
                        type="button"
                        onClick={() => selectCategory(cat.name)}
                        aria-pressed={isSelected}
                        className={`relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-medium whitespace-nowrap transition-[color,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                          isCompactToolbar ? 'h-8' : 'h-9'
                        } ${
                          isSelected
                            ? `${!activePillRect.ready ? 'bg-[var(--ink)] ' : ''}text-[var(--bg)]`
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <span>{cat.label}</span>
                        <span
                          className={`font-mono text-xs tabular-nums ${
                            isSelected ? 'opacity-75' : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          {cat.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Utility Icon Buttons: Active Compact Topic Pill + Saved Toggle + Sort Menu */}
              <div className="flex shrink-0 items-center gap-1.5">
                {isCompactToolbar && activeTag && (
                  <button
                    type="button"
                    onClick={() => selectTag(activeTag)}
                    aria-label={`Remove topic filter: ${activeTag}`}
                    title={`Topic: ${activeTag} — click to clear`}
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white dark:hover:bg-[#2B5FD0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap"
                  >
                    <span className="hidden max-w-[110px] truncate sm:inline">{activeTag}</span>
                    <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={isSavedView ? exitSavedView : openSavedView}
                  aria-pressed={isSavedView}
                  aria-label={
                    isSavedView
                      ? 'Exit saved articles view'
                      : `View saved articles (${savedPublishedCount})`
                  }
                  title={
                    isSavedView
                      ? 'Viewing saved articles — click to show all'
                      : `Saved articles (${savedPublishedCount})`
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium whitespace-nowrap transition-[height,color,background-color,border-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    isCompactToolbar ? 'h-9' : 'h-10'
                  } ${
                    isSavedView
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 shrink-0 ${isSavedView ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs tabular-nums">{savedPublishedCount}</span>
                </button>

                <div ref={sortMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setSortMenuOpen((prev) => !prev)}
                    aria-haspopup="listbox"
                    aria-expanded={sortMenuOpen}
                    aria-label={`Sort articles: currently ${SORT_LABELS[sortBy]}`}
                    title={`Sort: ${SORT_LABELS[sortBy]}`}
                    className={`inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-[height,color,background-color,border-color] duration-200 hover:border-[var(--border-strong)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap ${
                      isCompactToolbar ? 'h-9' : 'h-10'
                    }`}
                  >
                    <ArrowUpDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                        sortMenuOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence>
                    {sortMenuOpen && (
                      <motion.div
                        role="listbox"
                        aria-label="Sort order"
                        initial={
                          shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.97 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={
                          shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }
                        }
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute right-0 top-11 z-40 w-44 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-1 shadow-xl"
                      >
                        {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => {
                          const selected = sortBy === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => {
                                setSortBy(option);
                                setSortMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                                selected
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                              }`}
                            >
                              <span>{SORT_LABELS[option]}</span>
                              {selected && (
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Horizontally Scrollable Popular Topics Row — smoothly collapses when compact */}
            {tagCounts.length > 0 && (
              <div
                aria-label="Popular topics"
                aria-hidden={isCompactToolbar}
                className={`overflow-hidden transition-[max-height,opacity,margin] duration-[250ms] ease-out ${
                  isCompactToolbar
                    ? 'pointer-events-none mt-0 max-h-0 opacity-0'
                    : 'mt-3 max-h-14 opacity-100'
                }`}
              >
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-[var(--border)] pt-2.5">
                  <span className="shrink-0 font-mono text-xs text-[var(--ink-muted)]">
                    Topics:
                  </span>

                  {visibleTopics.map(([tag, count]) => {
                    const isSelected = activeTag.toLowerCase() === tag.toLowerCase();
                    return (
                      <button
                        key={tag}
                        type="button"
                        tabIndex={isCompactToolbar ? -1 : 0}
                        onClick={() => selectTag(tag)}
                        aria-pressed={isSelected}
                        className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                          isSelected
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-white dark:border-[#4B7FF0] dark:bg-[#2B5FD0]'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <span>{tag}</span>
                        {count > 1 && (
                          <span className="font-mono text-xs tabular-nums opacity-75">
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
                      tabIndex={isCompactToolbar ? -1 : 0}
                      onClick={() => setShowAllTopics(true)}
                      className="inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] whitespace-nowrap"
                    >
                      +{hiddenTopicCount} more
                    </button>
                  )}

                  {showAllTopics && tagCounts.length > MAX_VISIBLE_TOPICS && (
                    <button
                      type="button"
                      tabIndex={isCompactToolbar ? -1 : 0}
                      onClick={() => setShowAllTopics(false)}
                      className="inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] whitespace-nowrap"
                    >
                      Show fewer
                    </button>
                  )}

                  {hasActiveFilters && (
                    <button
                      type="button"
                      tabIndex={isCompactToolbar ? -1 : 0}
                      onClick={clearAllFilters}
                      className="ml-auto inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--accent)] transition-colors hover:underline whitespace-nowrap"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Height-preserving placeholder so compacting the sticky bar causes zero layout jump */}
        <div
          aria-hidden="true"
          className="transition-[height] duration-[250ms] ease-out"
          style={{ height: toolbarSpacerHeight }}
        />

        {/* Main Content Container */}
        <div className="mx-auto max-w-[1240px] px-5 pt-7 sm:px-8 lg:px-12">
          {/* Active filter summary line */}
          {hasActiveFilters && filteredPosts.length > 0 && (
            <p className="mb-5 text-xs text-[var(--ink-muted)]">
              Showing{' '}
              <span className="font-mono font-medium tabular-nums text-[var(--ink)]">
                {filteredPosts.length}
              </span>{' '}
              {filteredPosts.length === 1 ? 'article' : 'articles'}
              {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}
              {activeTag ? ` tagged “${activeTag}”` : ''}
              {searchQuery.trim() ? ` matching “${searchQuery.trim()}”` : ''} · Sorted by{' '}
              <span className="text-[var(--ink-secondary)]">{SORT_LABELS[sortBy]}</span>
            </p>
          )}

          {/* 3. Bento Editorial Grid / Skeleton / Empty State */}
          <section
            aria-label={isSavedView ? 'Saved blog articles' : 'Blog articles'}
            className="pb-16 sm:pb-24"
          >
            {!authReady && publishedPosts.length === 0 ? (
              <BlogBentoSkeleton />
            ) : filteredPosts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-16 text-center">
                {isSavedView && savedPublishedCount === 0 ? (
                  <>
                    <BlogEmptyIllustration variant="saved" />
                    <h2 className="font-editorial mt-5 text-2xl font-medium text-[var(--ink)]">
                      No saved articles yet
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
                      Tap the bookmark icon on any article card to build your personal reading list
                      right here.
                    </p>
                    <button
                      type="button"
                      onClick={exitSavedView}
                      className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] dark:bg-[#2B5FD0] dark:hover:bg-[#3469DB]"
                    >
                      <span>Browse all articles</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <>
                    <BlogEmptyIllustration variant="search" />
                    <h2 className="font-editorial mt-5 text-2xl font-medium text-[var(--ink)]">
                      No matching articles found
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {searchQuery.trim()
                        ? `Nothing matched “${searchQuery.trim()}”${
                            activeCategory !== 'All' ? ` in ${activeCategory}` : ''
                          }${activeTag ? ` with topic ${activeTag}` : ''}. Try another keyword or reset filters.`
                        : 'No articles match the selected category and topic combination.'}
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                      {searchQuery.trim() && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="inline-flex min-h-10 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                        >
                          Clear search
                        </button>
                      )}
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={clearAllFilters}
                          className="inline-flex min-h-10 items-center rounded-xl bg-[var(--ink)] px-5 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
                        >
                          Reset all filters
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ) : (
              renderBentoGrid()
            )}
          </section>
        </div>
      </div>
    </MainLayout>
  );
}

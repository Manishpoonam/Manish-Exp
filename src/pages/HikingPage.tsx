import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  ExternalLink,
  Flag,
  MapPin,
  Mountain,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { MainLayout } from '../layouts/MainLayout';
import { EditorialVisual } from '../components/EditorialVisual';
import { ResolvedImg } from '../components/ResolvedImg';
import { HikingHeroBackground } from '../components/hiking/HikingHeroBackground';
import {
  AnimatedCountUp,
  ElevationProfileLine,
  EmptyMountainIllustration,
} from '../components/hiking/HikingMotionPrimitives';
import { useSiteData, type LiveHikingEntry } from '../context/SiteDataContext';
import {
  HIKING_ACHIEVEMENT_STATUSES,
  type HikingAchievementStatus,
} from '../content/hiking';
import { isSafeExternalHttpUrl } from '../lib/mediaUtils';

type HikingFilter = 'All' | HikingAchievementStatus;

const FILTERS: HikingFilter[] = ['All', ...HIKING_ACHIEVEMENT_STATUSES];
const HERO_HEADLINE_WORDS = [
  'Mountains',
  'climbed,',
  'trails',
  'explored,',
  'and',
  'stories',
  'from',
  'the',
  'ridge.',
];
const EASE_EDITORIAL: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface FeaturedClimbCardProps {
  hike: LiveHikingEntry;
  reducedMotion: boolean;
}

function FeaturedClimbSpread({ hike, reducedMotion }: FeaturedClimbCardProps) {
  const mediaContainerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: mediaContainerRef,
    offset: ['start end', 'end start'],
  });
  const imageParallaxY = useTransform(scrollYProgress, [0, 1], [-14, 14]);

  const cover = hike.imageUrl || hike.defaultImageUrl;
  const trailSummary = [hike.distance, hike.duration].filter(Boolean).join(' · ');

  return (
    <section
      aria-label="Featured climb"
      className="border-b border-[var(--border)] bg-[var(--surface)]"
    >
      <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="flex items-center justify-between gap-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
            Featured Climb
          </p>
          <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
            {hike.dateHiked}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Cinematic Rounded Photograph with Hover Ken Burns + Subtle Scroll Parallax + Overlay Chips */}
          <div ref={mediaContainerRef} className="lg:col-span-7">
            <Link
              to={`/hiking/${hike.slug}`}
              className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
            >
              <motion.div
                style={reducedMotion ? undefined : { y: imageParallaxY }}
                className="h-[112%] w-full -translate-y-[6%] will-change-transform"
              >
                {cover ? (
                  <ResolvedImg
                    src={cover}
                    alt={hike.photoCaption?.trim() || `${hike.mountainName} — ${hike.region}`}
                    width={1200}
                    height={750}
                    fetchPriority="high"
                    decoding="async"
                    className={`h-full w-full object-cover object-center ${
                      reducedMotion
                        ? ''
                        : 'transition-transform duration-[2200ms] ease-out group-hover:scale-[1.07]'
                    }`}
                  />
                ) : (
                  <EditorialVisual
                    variant="editorial-frame"
                    tone="forest"
                    title={hike.mountainName}
                    caption={hike.photoCaption}
                    badgeLabel={hike.achievementStatus}
                    hideTitle
                    className="h-full w-full rounded-none border-0"
                  />
                )}
              </motion.div>

              {/* Measured bottom gradient scrim for legible overlay chips */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/20"
              />

              {/* Overlay chips: Status, Difficulty, Date */}
              <div className="absolute inset-x-4 top-4 flex flex-wrap items-center gap-2 sm:inset-x-5 sm:top-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3 py-1 text-[11px] font-medium text-white shadow-sm">
                  <Mountain className="h-3 w-3" aria-hidden="true" />
                  <span>{hike.achievementStatus}</span>
                </span>
                <span className="inline-flex items-center rounded-full border border-white/25 bg-black/50 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                  {hike.difficulty}
                </span>
                {hike.dateHiked && (
                  <span className="inline-flex items-center rounded-full border border-white/20 bg-black/45 px-3 py-1 font-mono text-[11px] tabular-nums text-white/90 backdrop-blur-md">
                    {hike.dateHiked}
                  </span>
                )}
              </div>

              {hike.photoCaption && (
                <div className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5">
                  <p className="line-clamp-1 text-xs text-white/85 drop-shadow-sm">
                    {hike.photoCaption}
                  </p>
                </div>
              )}
            </Link>
          </div>

          {/* Editorial Text Block + Self-Drawing Elevation Badge + Three Mono Mini Cards */}
          <div className="lg:col-span-5">
            <p className="font-mono text-xs font-medium tracking-wide text-[var(--ink-muted)]">
              {hike.mountainName}
            </p>

            <h2 className="font-editorial mt-2 text-[clamp(1.75rem,3vw,2.6rem)] font-medium leading-[1.12] tracking-[-0.025em] text-[var(--ink)]">
              <Link
                to={`/hiking/${hike.slug}`}
                className="transition-colors hover:text-[var(--accent)]"
              >
                {hike.title}
              </Link>
            </h2>

            <p className="mt-4 text-sm leading-[1.78] text-[var(--ink-secondary)] sm:text-[15px]">
              {hike.experienceSummary}
            </p>

            {/* Elevation Profile Badge with Self-Drawing SVG Path */}
            {hike.elevation && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                    Summit Elevation
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--ink)]">
                    {hike.elevation}
                  </p>
                </div>
                <ElevationProfileLine reducedMotion={reducedMotion} />
              </div>
            )}

            {/* Three Mono-Styled Mini Cards (Region, Elevation, Trail) */}
            <dl className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/75 p-3">
                <dt className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  <MapPin className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                  <span>Region</span>
                </dt>
                <dd className="mt-1.5 font-mono text-xs font-medium leading-snug text-[var(--ink)]">
                  {hike.region}
                </dd>
              </div>

              {hike.elevation && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/75 p-3">
                  <dt className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    <Mountain className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                    <span>Elevation</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-xs font-medium leading-snug tabular-nums text-[var(--ink)]">
                    {hike.elevation}
                  </dd>
                </div>
              )}

              {trailSummary && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/75 p-3">
                  <dt className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    <Compass className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                    <span>Trail</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-xs font-medium leading-snug tabular-nums text-[var(--ink)]">
                    {trailSummary}
                  </dd>
                </div>
              )}
            </dl>

            {/* Primary CTA with Sliding Arrow + Soft Accent Glow */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to={`/hiking/${hike.slug}`}
                className="group/cta inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white shadow-[0_8px_24px_-8px_var(--accent)] transition-all duration-200 hover:bg-[var(--accent-hover)] hover:shadow-[0_12px_28px_-6px_var(--accent)] whitespace-nowrap shrink-0"
              >
                <span>Read Full Hike Blog</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-1"
                  aria-hidden="true"
                />
              </Link>

              {isSafeExternalHttpUrl(hike.socialMemoriesUrl) && (
                <a
                  href={hike.socialMemoriesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0"
                >
                  <span>More Memories</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HikingPage() {
  const { siteSettings, hikingEntries } = useSiteData();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: pageScrollProgress } = useScroll();
  const [selectedFilter, setSelectedFilter] = useState<HikingFilter>('All');

  // Preserve exact existing Firestore data bindings & visibility logic
  const publicHikes = useMemo(
    () => hikingEntries.filter((h) => h.visibilityStatus !== 'hidden'),
    [hikingEntries]
  );

  const achievedCount = useMemo(
    () =>
      publicHikes.filter(
        (h) => h.achievementStatus === 'Summited' || h.achievementStatus === 'Completed'
      ).length,
    [publicHikes]
  );

  const distinctRegions = useMemo(
    () => new Set(publicHikes.map((h) => h.region.trim()).filter(Boolean)).size,
    [publicHikes]
  );

  const featuredHike = useMemo(
    () =>
      selectedFilter === 'All'
        ? publicHikes.find((h) => h.featured) || publicHikes[0]
        : undefined,
    [publicHikes, selectedFilter]
  );

  const listedHikes = useMemo(
    () =>
      publicHikes.filter((hike) => {
        if (selectedFilter === 'All') {
          return featuredHike ? hike.slug !== featuredHike.slug : true;
        }
        return hike.achievementStatus === selectedFilter;
      }),
    [publicHikes, selectedFilter, featuredHike]
  );

  const scrollToLogs = () => {
    const el = document.getElementById('hiking-filter-bar');
    if (el) {
      el.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <MainLayout
      title={`Hiking & Mountains — ${siteSettings.ownerName}`}
      description={`Mountain achievements, trail logs, summit photography, and hiking blog stories by ${siteSettings.ownerName}.`}
    >
      {/* Top-of-page Scroll Progress Bar in Accent Color */}
      {!shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: pageScrollProgress }}
          className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[2.5px] origin-left bg-[var(--accent)]"
        />
      )}

      <div className="overflow-x-clip">
        {/* ===================================================================
            1. EDITORIAL EXPEDITION HERO
           =================================================================== */}
        <section
          ref={heroRef}
          className="relative border-b border-[var(--border)] bg-[var(--bg)]"
        >
          <HikingHeroBackground heroRef={heroRef} reducedMotion={shouldReduceMotion} />

          <div className="relative z-10 mx-auto max-w-[1240px] px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20 lg:px-12 lg:pb-28 lg:pt-24">
            {/* Eyebrow in small mono caps with wide letter-spacing */}
            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
              className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]"
            >
              Mountain Log &amp; Trail Journal
            </motion.p>

            {/* Word-by-word animated serif display headline */}
            <h1 className="font-editorial mt-4 max-w-4xl text-[clamp(2.5rem,6vw,5rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[var(--ink)]">
              {HERO_HEADLINE_WORDS.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className="mr-[0.24em] inline-block overflow-hidden align-bottom pb-[0.06em]"
                >
                  <motion.span
                    className="inline-block"
                    initial={shouldReduceMotion ? false : { opacity: 0, y: '75%' }}
                    animate={{ opacity: 1, y: '0%' }}
                    transition={{
                      duration: 0.58,
                      delay: shouldReduceMotion ? 0 : 0.06 + idx * 0.045,
                      ease: EASE_EDITORIAL,
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: shouldReduceMotion ? 0 : 0.36, ease: EASE_EDITORIAL }}
              className="mt-6 max-w-2xl text-base leading-[1.75] text-[var(--ink-secondary)] sm:text-lg"
            >
              A living record of mountain achievements, brief trail experience summaries, full climb
              blogs, summit photography, and links to social media memories from every ascent.
            </motion.p>

            {/* Slim Glass-Style Stats Strip with Thin Dividers, Icons & Count-Up */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: shouldReduceMotion ? 0 : 0.46, ease: EASE_EDITORIAL }}
              className="mt-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end"
            >
              <dl className="grid w-full max-w-xl grid-cols-3 divide-x divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]/75 shadow-sm backdrop-blur-md">
                <div className="px-3.5 py-4 sm:px-6">
                  <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] sm:text-[11px]">
                    <Mountain className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                    <span className="truncate">Logged Climbs</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--ink)] sm:text-3xl">
                    <AnimatedCountUp value={publicHikes.length} reducedMotion={shouldReduceMotion} />
                  </dd>
                </div>

                <div className="px-3.5 py-4 sm:px-6">
                  <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] sm:text-[11px]">
                    <Flag className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                    <span className="truncate">Summited / Done</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--accent)] sm:text-3xl">
                    <AnimatedCountUp value={achievedCount} reducedMotion={shouldReduceMotion} />
                  </dd>
                </div>

                <div className="px-3.5 py-4 sm:px-6">
                  <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] sm:text-[11px]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                    <span className="truncate">Regions</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--ink)] sm:text-3xl">
                    <AnimatedCountUp value={distinctRegions} reducedMotion={shouldReduceMotion} />
                  </dd>
                </div>
              </dl>

              {/* Tiny "Scroll" indicator with gently bobbing line */}
              <button
                type="button"
                onClick={scrollToLogs}
                aria-label="Scroll to mountain logs"
                className="group inline-flex min-h-10 items-center gap-2.5 self-start px-1 py-1 text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] sm:self-end"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.22em]">Scroll</span>
                <span className="relative flex h-7 w-4 items-start justify-center overflow-hidden">
                  <motion.span
                    animate={shouldReduceMotion ? undefined : { y: [0, 7, 0] }}
                    transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-5 w-px bg-[var(--accent)]"
                  />
                </span>
              </button>
            </motion.div>
          </div>
        </section>

        {/* ===================================================================
            2. STICKY PILL SEGMENTED FILTER CHIPS (SLIDING HIGHLIGHT)
           =================================================================== */}
        <div
          id="hiking-filter-bar"
          className="sticky top-16 z-30 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:px-12">
            <div
              className="no-scrollbar -mx-2 flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--surface)]/90 p-1 sm:mx-0"
              role="group"
              aria-label="Filter hikes by achievement status"
            >
              {FILTERS.map((filter) => {
                const active = selectedFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setSelectedFilter(filter)}
                    aria-pressed={active}
                    className={`relative min-h-9 shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                      active
                        ? 'text-white'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="hiking-active-filter-pill"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        className="absolute inset-0 rounded-full bg-[var(--accent)]"
                      />
                    )}
                    <span className="relative z-10">{filter}</span>
                  </button>
                );
              })}
            </div>

            <p className="hidden shrink-0 font-mono text-xs tabular-nums text-[var(--ink-muted)] sm:block">
              {selectedFilter === 'All'
                ? `${publicHikes.length} total`
                : `${listedHikes.length} ${selectedFilter.toLowerCase()}`}
            </p>
          </div>
        </div>

        {/* ===================================================================
            3. FEATURED CLIMB (CINEMATIC SPREAD)
           =================================================================== */}
        <AnimatePresence mode="wait">
          {selectedFilter === 'All' && featuredHike && (
            <motion.div
              key={`featured-${featuredHike.slug}`}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
            >
              <FeaturedClimbSpread hike={featuredHike} reducedMotion={shouldReduceMotion} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ===================================================================
            4. ALL MOUNTAIN LOGS & ACHIEVEMENTS (MASONRY-STYLE EDITORIAL GRID)
           =================================================================== */}
        <section className="bg-[var(--bg)]">
          <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                  Field Archive
                </p>
                <h2 className="font-editorial mt-1.5 text-2xl font-medium tracking-tight text-[var(--ink)] sm:text-3xl">
                  {selectedFilter === 'All'
                    ? 'All Mountain Logs & Achievements'
                    : `${selectedFilter} Climbs`}
                </h2>
              </div>
              <p className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
                {listedHikes.length} {listedHikes.length === 1 ? 'climb' : 'climbs'}
              </p>
            </div>

            <AnimatePresence mode="wait">
              {listedHikes.length > 0 ? (
                <motion.div
                  key={`grid-${selectedFilter}`}
                  layout={!shouldReduceMotion}
                  initial={shouldReduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                  className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
                >
                  {listedHikes.map((hike, idx) => {
                    const cover = hike.imageUrl || hike.defaultImageUrl;
                    const hasMemories = isSafeExternalHttpUrl(hike.socialMemoriesUrl);
                    // Subtle masonry visual rhythm across columns while keeping strict aspect-ratio boxes (zero CLS)
                    const aspectClass = idx % 3 === 1 ? 'aspect-[5/4]' : 'aspect-[4/3]';

                    return (
                      <motion.article
                        key={hike.slug}
                        layout={!shouldReduceMotion}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.14 }}
                        transition={{
                          duration: 0.5,
                          delay: shouldReduceMotion ? 0 : Math.min(idx * 0.06, 0.24),
                          ease: EASE_EDITORIAL,
                        }}
                        className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--border-strong)] hover:shadow-md"
                      >
                        <div>
                          {/* Cover photograph with gradient overlay, status chip, zoom, and "Open log" reveal */}
                          <Link
                            to={`/hiking/${hike.slug}`}
                            className={`relative block w-full overflow-hidden bg-[var(--surface-subtle)] ${aspectClass}`}
                          >
                            {cover ? (
                              <ResolvedImg
                                src={cover}
                                alt={hike.photoCaption?.trim() || `${hike.mountainName} — ${hike.region}`}
                                width={800}
                                height={600}
                                loading="lazy"
                                decoding="async"
                                className={`h-full w-full object-cover object-center ${
                                  shouldReduceMotion
                                    ? ''
                                    : 'transition-transform duration-700 ease-out group-hover:scale-[1.06]'
                                }`}
                              />
                            ) : (
                              <EditorialVisual
                                variant="editorial-frame"
                                tone="forest"
                                title={hike.mountainName}
                                caption={hike.photoCaption}
                                badgeLabel={hike.achievementStatus}
                                hideTitle
                                className="h-full w-full rounded-none border-0"
                              />
                            )}

                            {/* Gradient overlay */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
                            />

                            {/* Status chip */}
                            <div className="absolute left-3.5 top-3.5">
                              <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                                <Mountain className="h-3 w-3 text-white/90" aria-hidden="true" />
                                <span>{hike.achievementStatus}</span>
                              </span>
                            </div>

                            {/* Bottom image bar: elevation + hover "Open log" reveal */}
                            <div className="absolute inset-x-3.5 bottom-3 flex items-center justify-between gap-2 text-xs text-white">
                              <span className="truncate font-mono text-[11px] tabular-nums text-white/90">
                                {hike.elevation || hike.difficulty}
                              </span>
                              <span className="inline-flex translate-y-1 items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-medium text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                                <span>Open log</span>
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </span>
                            </div>
                          </Link>

                          {/* Card Editorial Content */}
                          <div className="p-5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[var(--ink-muted)]">
                              <span>{hike.difficulty}</span>
                              {hike.dateHiked && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">{hike.dateHiked}</span>
                                </>
                              )}
                            </div>

                            <p className="mt-2 text-xs font-medium text-[var(--ink-secondary)]">
                              {hike.mountainName}
                            </p>

                            <h3 className="font-editorial mt-1 text-xl font-medium leading-snug tracking-[-0.02em] text-[var(--ink)]">
                              <Link
                                to={`/hiking/${hike.slug}`}
                                className="transition-colors group-hover:text-[var(--accent)]"
                              >
                                {hike.title}
                              </Link>
                            </h3>

                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--ink-muted)]">
                              {hike.region && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                                  <span>{hike.region}</span>
                                </span>
                              )}
                              {hike.distance && <span className="tabular-nums">{hike.distance}</span>}
                            </div>

                            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                              {hike.experienceSummary}
                            </p>
                          </div>
                        </div>

                        {/* Card Footer Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] px-5 py-3.5">
                          <Link
                            to={`/hiking/${hike.slug}`}
                            className="inline-flex min-h-9 items-center gap-1.5 text-xs font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                          >
                            <span>Read Full Hike Blog</span>
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </Link>

                          {hasMemories && (
                            <a
                              href={hike.socialMemoriesUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                            >
                              <span>More Memories</span>
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </motion.article>
                    );
                  })}
                </motion.div>
              ) : (
                /* Redesigned Dashed Empty State Card with Animated Mountain/Flag Illustration & Preserved Copy */
                <motion.div
                  key={`empty-${selectedFilter}`}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
                  className="mt-8 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface)]/75 px-6 py-14 text-center sm:py-16"
                >
                  <EmptyMountainIllustration reducedMotion={shouldReduceMotion} />
                  <h3 className="font-editorial mt-4 text-xl font-medium text-[var(--ink)] sm:text-2xl">
                    {selectedFilter === 'All'
                      ? 'Additional mountain logs will appear here.'
                      : `No ${selectedFilter.toLowerCase()} mountain logs yet.`}
                  </h3>
                  <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {selectedFilter === 'All'
                      ? 'Every new climb recorded in the Hiking CMS appears here with its elevation, trail highlights, photos, and story.'
                      : 'Switch back to All to see every logged mountain climb and template.'}
                  </p>
                  {selectedFilter !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setSelectedFilter('All')}
                      className="mt-6 inline-flex min-h-10 items-center rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white shadow-[0_6px_20px_-6px_var(--accent)] transition-colors hover:bg-[var(--accent-hover)]"
                    >
                      View All Climbs
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Compass,
  ExternalLink,
  MapPin,
  Maximize2,
  Mountain,
  X,
} from 'lucide-react';
import { motion, useReducedMotion, useScroll } from 'motion/react';
import { MainLayout } from '../layouts/MainLayout';
import { EditorialVisual } from '../components/EditorialVisual';
import { ResolvedImg } from '../components/ResolvedImg';
import { useSiteData } from '../context/SiteDataContext';
import { isSafeExternalHttpUrl } from '../lib/mediaUtils';

export function HikingDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { siteSettings, hikingEntries } = useSiteData();
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const [photoOpen, setPhotoOpen] = useState(false);

  const publicHikes = hikingEntries.filter((h) => h.visibilityStatus !== 'hidden');
  const currentIndex = publicHikes.findIndex((h) => h.slug === slug);
  const hike = currentIndex >= 0 ? publicHikes[currentIndex] : undefined;
  const previousHike = currentIndex > 0 ? publicHikes[currentIndex - 1] : undefined;
  const nextHike =
    currentIndex >= 0 && currentIndex < publicHikes.length - 1
      ? publicHikes[currentIndex + 1]
      : undefined;

  useEffect(() => {
    if (!photoOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPhotoOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [photoOpen]);

  if (!hike) {
    return (
      <MainLayout
        title={`Climb Not Found — ${siteSettings.ownerName}`}
        description="The requested mountain hike log could not be found."
      >
        <div className="mx-auto max-w-[760px] px-5 py-28 sm:px-8">
          <p className="text-xs font-medium text-[var(--ink-muted)]">Hiking &amp; Mountains</p>
          <h1 className="font-editorial mt-3 text-4xl font-medium tracking-tight text-[var(--ink)]">
            Mountain log not found
          </h1>
          <p className="mt-4 text-base text-[var(--ink-secondary)]">
            This path does not match any published mountain hike entry.
          </p>
          <Link
            to="/hiking"
            className="mt-7 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Hiking Log</span>
          </Link>
        </div>
      </MainLayout>
    );
  }

  const coverImage = hike.imageUrl || hike.defaultImageUrl;
  const hasMemories = isSafeExternalHttpUrl(hike.socialMemoriesUrl);

  const specs = [
    { label: 'Region', value: hike.region, icon: MapPin },
    hike.elevation ? { label: 'Elevation', value: hike.elevation, icon: Mountain } : null,
    hike.distance ? { label: 'Distance', value: hike.distance, icon: Compass } : null,
    hike.duration ? { label: 'Duration', value: hike.duration, icon: Clock } : null,
  ].filter(Boolean) as Array<{ label: string; value: string; icon: typeof MapPin }>;

  const structuredData = {
    '@type': 'BlogPosting',
    headline: `${hike.mountainName}: ${hike.title}`,
    description: hike.experienceSummary,
    articleSection: 'Mountain Hiking',
    author: {
      '@type': 'Person',
      name: siteSettings.ownerName,
    },
  };

  return (
    <MainLayout
      title={`${hike.mountainName} — Hiking · ${siteSettings.ownerName}`}
      description={hike.experienceSummary}
      structuredData={structuredData}
    >
      {!shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
          className="fixed left-0 right-0 top-16 z-30 h-[2px] origin-left bg-[var(--accent)]"
        />
      )}

      <article className="mx-auto max-w-[780px] px-5 py-12 sm:px-8 sm:py-20">
        <Link
          to="/hiking"
          className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>All Mountain Logs</span>
        </Link>

        <header className="mt-7 border-b border-[var(--border)] pb-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)]">
              <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{hike.achievementStatus}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{hike.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{hike.dateHiked}</span>
          </div>

          <p className="mt-4 text-sm font-medium text-[var(--ink-secondary)]">
            {hike.mountainName}
          </p>
          <h1 className="font-editorial mt-1.5 text-3xl font-medium leading-[1.14] tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
            {hike.title}
          </h1>

          <p className="mt-5 text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
            {hike.experienceSummary}
          </p>

          <dl className="mt-7 grid grid-cols-2 gap-5 border-t border-[var(--border)] pt-6 sm:grid-cols-4">
            {specs.map((spec) => {
              const Icon = spec.icon;
              return (
                <div key={spec.label}>
                  <dt className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{spec.label}</span>
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-[var(--ink)]">
                    {spec.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        </header>

        {/* Summit Photograph */}
        <div className="mt-9">
          <EditorialVisual
            variant="editorial-frame"
            tone="forest"
            title={hike.mountainName}
            caption={hike.photoCaption}
            badgeLabel={hike.achievementStatus}
            imageUrl={coverImage}
            hideTitle
            priority
            className="min-h-[260px]"
          />
          {coverImage && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setPhotoOpen(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Fullscreen Photo</span>
              </button>
            </div>
          )}
        </div>

        {/* Key Achievements & Trail Highlights */}
        {hike.highlights.length > 0 && (
          <section className="mt-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Key Achievements &amp; Trail Highlights
            </p>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {hike.highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-0.5 font-mono text-xs tabular-nums text-[var(--accent)]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Long-form Mountain Blog Story */}
        <div className="mt-10 space-y-6 text-[17px] leading-[1.82] text-[var(--ink)]/90">
          {hike.blogBody.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        {/* Footer: Social Media Memories & Prev/Next */}
        <footer className="mt-14 border-t border-[var(--border)] pt-8">
          {hasMemories && (
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  More Memories from {hike.mountainName}
                </p>
                <p className="font-editorial mt-1.5 text-xl font-medium tracking-tight text-[var(--ink)]">
                  {hike.socialMemoriesLabel?.trim() ||
                    'See more photos, reels & moments from this climb'}
                </p>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  Opens the external social post, reel, or trek video in a new tab.
                </p>
              </div>
              <a
                href={hike.socialMemoriesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
              >
                <span>Open Memories</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          )}

          {(previousHike || nextHike) && (
            <nav
              aria-label="Adjacent mountain logs"
              className="mt-10 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-8 sm:grid-cols-2"
            >
              <div>
                {previousHike && (
                  <Link
                    to={`/hiking/${previousHike.slug}`}
                    className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)]"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                      <ArrowLeft
                        className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
                        aria-hidden="true"
                      />
                      <span>Previous Climb</span>
                    </span>
                    <span className="font-editorial mt-2.5 text-base font-medium leading-snug text-[var(--ink)] group-hover:text-[var(--accent)]">
                      {previousHike.mountainName}
                    </span>
                  </Link>
                )}
              </div>
              <div>
                {nextHike && (
                  <Link
                    to={`/hiking/${nextHike.slug}`}
                    className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-right transition-colors hover:border-[var(--border-strong)]"
                  >
                    <span className="inline-flex items-center justify-end gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                      <span>Next Climb</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="font-editorial mt-2.5 text-base font-medium leading-snug text-[var(--ink)] group-hover:text-[var(--accent)]">
                      {nextHike.mountainName}
                    </span>
                  </Link>
                )}
              </div>
            </nav>
          )}
        </footer>
      </article>

      {/* Fullscreen Summit Photo Lightbox */}
      {photoOpen && coverImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hike-photo-title"
          onClick={() => setPhotoOpen(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--ink)] shadow-2xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[var(--ink-muted)]">
                  {hike.mountainName} · {hike.region}
                  {hike.elevation ? ` · ${hike.elevation}` : ''}
                </p>
                <h2
                  id="hike-photo-title"
                  className="font-editorial mt-1 text-xl font-medium tracking-tight text-[var(--ink)]"
                >
                  {hike.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPhotoOpen(false)}
                aria-label="Close summit photo"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5">
              <ResolvedImg
                src={coverImage}
                alt={hike.photoCaption || hike.mountainName}
                className="max-h-[68vh] w-full rounded-lg object-contain"
              />
              {hike.photoCaption && (
                <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {hike.photoCaption}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}

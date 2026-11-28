import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  ExternalLink,
  MapPin,
  Maximize2,
  Mountain,
} from 'lucide-react';
import { motion, useReducedMotion, useScroll } from 'motion/react';
import { MainLayout } from '../layouts/MainLayout';
import { EditorialVisual } from '../components/EditorialVisual';
import { LightboxModal } from '../components/LightboxModal';
import { useSiteData } from '../context/SiteDataContext';
import { isSafeExternalHttpUrl } from '../lib/mediaUtils';

export function JournalDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { siteSettings, journalEntries, projects } = useSiteData();
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const publicEntries = journalEntries.filter((item) => item.visibilityStatus !== 'hidden');
  const currentIndex = publicEntries.findIndex((item) => item.slug === slug);
  const entry = currentIndex >= 0 ? publicEntries[currentIndex] : undefined;
  const previousEntry = currentIndex > 0 ? publicEntries[currentIndex - 1] : undefined;
  const nextEntry =
    currentIndex >= 0 && currentIndex < publicEntries.length - 1
      ? publicEntries[currentIndex + 1]
      : undefined;

  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (!entry) {
    return (
      <MainLayout
        title={`Entry Not Found — ${siteSettings.ownerName}`}
        description="The requested journal entry could not be found."
      >
        <div className="mx-auto max-w-[740px] px-5 py-28 sm:px-8">
          <p className="text-xs font-medium text-[var(--ink-muted)]">Journal</p>
          <h1 className="font-editorial mt-3 text-4xl font-medium tracking-tight text-[var(--ink)]">
            Entry not found
          </h1>
          <p className="mt-4 text-base text-[var(--ink-secondary)]">
            This journal path does not match any published entry.
          </p>
          <Link
            to="/journal"
            className="mt-7 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Journal</span>
          </Link>
        </div>
      </MainLayout>
    );
  }

  const relatedProject = entry.relatedProjectSlug
    ? projects.find((p) => p.slug === entry.relatedProjectSlug && p.visibilityStatus !== 'hidden')
    : undefined;

  const coverImage = entry.imageUrl || entry.defaultImageUrl;
  const hasSocialMemories = isSafeExternalHttpUrl(entry.socialMemoriesUrl);
  const hikeSpecs = [
    entry.hikeLocation?.trim()
      ? { label: 'Mountain / Location', value: entry.hikeLocation.trim(), icon: MapPin }
      : null,
    entry.hikeElevation?.trim()
      ? { label: 'Elevation', value: entry.hikeElevation.trim(), icon: Mountain }
      : null,
    entry.hikeDifficulty?.trim()
      ? { label: 'Trail & Grade', value: entry.hikeDifficulty.trim(), icon: Compass }
      : null,
  ].filter(Boolean) as Array<{
    label: string;
    value: string;
    icon: typeof MapPin;
  }>;

  const canInspectPhoto =
    entry.formatGroup === 'Creative Work' ||
    (entry.subtype === 'Mountain Hike' && Boolean(coverImage));

  const structuredData = {
    '@type': 'BlogPosting',
    headline: entry.title,
    description: entry.excerpt,
    articleSection: entry.subtype,
    author: {
      '@type': 'Person',
      name: siteSettings.ownerName,
    },
    keywords: entry.tags.join(', '),
  };

  return (
    <MainLayout
      title={`${entry.title} — Journal · ${siteSettings.ownerName}`}
      description={entry.excerpt}
      structuredData={structuredData}
    >
      {/* Subtle compositor-only reading progress indicator */}
      {!shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
          className="fixed left-0 right-0 top-16 z-30 h-[2px] origin-left bg-[var(--accent)]"
        />
      )}

      <article className="mx-auto max-w-[740px] px-5 py-12 sm:px-8 sm:py-20">
        <Link
          to="/journal"
          className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>All Journal Entries</span>
        </Link>

        <header className="mt-7 border-b border-[var(--border)] pb-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
            <span className="font-medium text-[var(--accent)]">{entry.subtype}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{entry.date}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.readTimeOrMedium}</span>
          </div>

          <h1 className="font-editorial mt-3.5 text-3xl font-medium leading-[1.14] tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
            {entry.title}
          </h1>

          <p className="mt-5 text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
            {entry.excerpt}
          </p>

          {hikeSpecs.length > 0 && (
            <dl className="mt-7 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-6 sm:grid-cols-3">
              {hikeSpecs.map((spec) => {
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
          )}
        </header>

        {(entry.visual || coverImage) && (
          <div className="mt-9">
            <EditorialVisual
              variant={entry.visual?.kind === 'sketch-study' ? 'sketch-study' : 'editorial-frame'}
              tone={entry.visual?.tone || (entry.subtype === 'Mountain Hike' ? 'forest' : 'sage')}
              title={entry.title}
              caption={entry.visual?.caption}
              badgeLabel={entry.subtype}
              imageUrl={coverImage}
              hideTitle
              priority
              className="min-h-[260px]"
            />
            {canInspectPhoto && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {entry.subtype === 'Mountain Hike'
                      ? 'Open Fullscreen Photo'
                      : 'Open Fullscreen View'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-10 space-y-6 text-[17px] leading-[1.82] text-[var(--ink)]/90">
          {entry.body.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <footer className="mt-14 border-t border-[var(--border)] pt-8">
          {entry.tags.length > 0 && (
            <p className="text-xs text-[var(--ink-muted)]">
              <span className="font-medium text-[var(--ink)]">Topics:</span>{' '}
              {entry.tags.join(' · ')}
            </p>
          )}

          {hasSocialMemories && (
            <div className="mt-7 flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  {entry.subtype === 'Mountain Hike'
                    ? 'More Memories from This Climb'
                    : 'More Memories on Social Media'}
                </p>
                <p className="font-editorial mt-1.5 text-xl font-medium tracking-tight text-[var(--ink)]">
                  {entry.socialMemoriesLabel?.trim() ||
                    'Explore more photos, reels & moments from this journey'}
                </p>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  Opens the external post, reel, or video gallery in a new tab.
                </p>
              </div>
              <a
                href={entry.socialMemoriesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
              >
                <span>Open Memories</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          )}

          {relatedProject && (
            <div className="mt-7 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <p className="text-xs font-medium text-[var(--ink-muted)]">Related Work</p>
              <Link
                to={`/work/${relatedProject.slug}`}
                className="group mt-2 inline-flex items-center gap-2 text-xl font-semibold tracking-tight text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
              >
                <span>{relatedProject.title}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {relatedProject.shortDescription}
              </p>
            </div>
          )}

          {(previousEntry || nextEntry) && (
            <nav
              aria-label="Adjacent journal entries"
              className="mt-10 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-8 sm:grid-cols-2"
            >
              <div>
                {previousEntry && (
                  <Link
                    to={`/journal/${previousEntry.slug}`}
                    className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)]"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                      <ArrowLeft
                        className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
                        aria-hidden="true"
                      />
                      <span>Previous Entry</span>
                    </span>
                    <span className="font-editorial mt-2.5 text-base font-medium leading-snug text-[var(--ink)] group-hover:text-[var(--accent)]">
                      {previousEntry.title}
                    </span>
                  </Link>
                )}
              </div>
              <div>
                {nextEntry && (
                  <Link
                    to={`/journal/${nextEntry.slug}`}
                    className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-right transition-colors hover:border-[var(--border-strong)]"
                  >
                    <span className="inline-flex items-center justify-end gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                      <span>Next Entry</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="font-editorial mt-2.5 text-base font-medium leading-snug text-[var(--ink)] group-hover:text-[var(--accent)]">
                      {nextEntry.title}
                    </span>
                  </Link>
                )}
              </div>
            </nav>
          )}
        </footer>
      </article>

      <LightboxModal entry={lightboxOpen ? entry : null} onClose={() => setLightboxOpen(false)} />
    </MainLayout>
  );
}

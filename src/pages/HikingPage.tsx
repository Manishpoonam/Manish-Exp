import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, ExternalLink, MapPin, Mountain } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { EditorialVisual } from '../components/EditorialVisual';
import { Reveal } from '../components/Reveal';
import { useSiteData } from '../context/SiteDataContext';
import {
  HIKING_ACHIEVEMENT_STATUSES,
  type HikingAchievementStatus,
} from '../content/hiking';
import { isSafeExternalHttpUrl } from '../lib/mediaUtils';

type HikingFilter = 'All' | HikingAchievementStatus;

const FILTERS: HikingFilter[] = ['All', ...HIKING_ACHIEVEMENT_STATUSES];

export function HikingPage() {
  const { siteSettings, hikingEntries } = useSiteData();
  const [selectedFilter, setSelectedFilter] = useState<HikingFilter>('All');

  const publicHikes = hikingEntries.filter((h) => h.visibilityStatus !== 'hidden');
  const achievedCount = publicHikes.filter(
    (h) => h.achievementStatus === 'Summited' || h.achievementStatus === 'Completed'
  ).length;
  const distinctRegions = new Set(
    publicHikes.map((h) => h.region.trim()).filter(Boolean)
  ).size;

  const featuredHike =
    selectedFilter === 'All'
      ? publicHikes.find((h) => h.featured) || publicHikes[0]
      : undefined;

  const listedHikes = publicHikes.filter((hike) => {
    if (selectedFilter === 'All') {
      return featuredHike ? hike.slug !== featuredHike.slug : true;
    }
    return hike.achievementStatus === selectedFilter;
  });

  return (
    <MainLayout
      title={`Hiking & Mountains — ${siteSettings.ownerName}`}
      description={`Mountain achievements, trail logs, summit photography, and hiking blog stories by ${siteSettings.ownerName}.`}
    >
      {/* Page Header & Achievement Summary */}
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            Mountain Log &amp; Trail Journal
          </p>
          <h1 className="font-editorial mt-3 max-w-3xl text-4xl font-medium tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
            Mountains climbed, trails explored, and stories from the ridge.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
            A living record of mountain achievements, brief trail experience summaries, full climb
            blogs, summit photography, and links to social media memories from every ascent.
          </p>

          {/* Unboxed Editorial Telemetry Strip */}
          <dl className="mt-8 grid max-w-xl grid-cols-3 gap-6 border-t border-[var(--border)] pt-6">
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Logged Climbs</dt>
              <dd className="mt-1 font-mono text-2xl font-medium tabular-nums text-[var(--ink)]">
                {publicHikes.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Summited / Done</dt>
              <dd className="mt-1 font-mono text-2xl font-medium tabular-nums text-[var(--accent)]">
                {achievedCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Regions</dt>
              <dd className="mt-1 font-mono text-2xl font-medium tabular-nums text-[var(--ink)]">
                {distinctRegions}
              </dd>
            </div>
          </dl>

          {/* Status Filter Bar */}
          <div
            className="no-scrollbar -mx-5 mt-9 flex flex-nowrap items-center gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0"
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
                  className={`min-h-10 shrink-0 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Climb Spread */}
      {selectedFilter === 'All' && featuredHike && (
        <section className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
            <Reveal>
              <p className="text-xs font-medium text-[var(--ink-muted)]">Featured Climb</p>
              <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
                <div className="lg:col-span-6">
                  <Link
                    to={`/hiking/${featuredHike.slug}`}
                    className="group block overflow-hidden rounded-xl"
                  >
                    <EditorialVisual
                      variant="editorial-frame"
                      tone="forest"
                      title={featuredHike.mountainName}
                      caption={featuredHike.photoCaption}
                      badgeLabel={featuredHike.achievementStatus}
                      imageUrl={featuredHike.imageUrl || featuredHike.defaultImageUrl}
                      hideTitle
                      priority
                      className="min-h-[260px] max-h-[380px] transition-transform duration-500 group-hover:scale-[1.015]"
                    />
                  </Link>
                </div>

                <div className="lg:col-span-6">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)]">
                      <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{featuredHike.achievementStatus}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredHike.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{featuredHike.dateHiked}</span>
                  </div>

                  <p className="mt-3 text-sm font-medium text-[var(--ink-secondary)]">
                    {featuredHike.mountainName}
                  </p>
                  <h2 className="font-editorial mt-1.5 text-3xl font-medium leading-tight tracking-[-0.025em] text-[var(--ink)] sm:text-4xl">
                    <Link
                      to={`/hiking/${featuredHike.slug}`}
                      className="transition-colors hover:text-[var(--accent)]"
                    >
                      {featuredHike.title}
                    </Link>
                  </h2>

                  <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
                    {featuredHike.experienceSummary}
                  </p>

                  <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-5 sm:grid-cols-3">
                    <div>
                      <dt className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        <span>Region</span>
                      </dt>
                      <dd className="mt-1 text-xs font-medium text-[var(--ink)]">
                        {featuredHike.region}
                      </dd>
                    </div>
                    {featuredHike.elevation && (
                      <div>
                        <dt className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                          <Mountain className="h-3 w-3" aria-hidden="true" />
                          <span>Elevation</span>
                        </dt>
                        <dd className="mt-1 font-mono text-xs font-medium tabular-nums text-[var(--ink)]">
                          {featuredHike.elevation}
                        </dd>
                      </div>
                    )}
                    {(featuredHike.distance || featuredHike.duration) && (
                      <div>
                        <dt className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                          <Compass className="h-3 w-3" aria-hidden="true" />
                          <span>Trail</span>
                        </dt>
                        <dd className="mt-1 font-mono text-xs font-medium tabular-nums text-[var(--ink)]">
                          {[featuredHike.distance, featuredHike.duration]
                            .filter(Boolean)
                            .join(' · ')}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="mt-7 flex flex-wrap items-center gap-3.5">
                    <Link
                      to={`/hiking/${featuredHike.slug}`}
                      className="group inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
                    >
                      <span>Read Full Hike Blog</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>

                    {isSafeExternalHttpUrl(featuredHike.socialMemoriesUrl) && (
                      <a
                        href={featuredHike.socialMemoriesUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0"
                      >
                        <span>More Memories</span>
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* Mountain Achievements & Hike Blog Archive */}
      <section>
        <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-editorial text-2xl font-medium tracking-tight text-[var(--ink)]">
              {selectedFilter === 'All'
                ? 'All Mountain Logs & Achievements'
                : `${selectedFilter} Climbs`}
            </h2>
            <p className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
              {listedHikes.length} {listedHikes.length === 1 ? 'climb' : 'climbs'}
            </p>
          </div>

          {listedHikes.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {listedHikes.map((hike) => {
                const cover = hike.imageUrl || hike.defaultImageUrl;
                const specs = [hike.region, hike.elevation, hike.distance]
                  .map((v) => v?.trim())
                  .filter(Boolean) as string[];
                const hasMemories = isSafeExternalHttpUrl(hike.socialMemoriesUrl);

                return (
                  <article
                    key={hike.slug}
                    className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)]"
                  >
                    <div>
                      <Link
                        to={`/hiking/${hike.slug}`}
                        className="block overflow-hidden rounded-lg"
                      >
                        <EditorialVisual
                          variant="editorial-frame"
                          tone="forest"
                          title={hike.mountainName}
                          caption={hike.photoCaption}
                          badgeLabel={hike.achievementStatus}
                          imageUrl={cover}
                          hideTitle
                          className="h-52 transition-transform duration-500 group-hover:scale-[1.015]"
                        />
                      </Link>

                      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)]">
                          <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{hike.achievementStatus}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{hike.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{hike.dateHiked}</span>
                      </div>

                      <p className="mt-2.5 text-xs font-medium text-[var(--ink-secondary)]">
                        {hike.mountainName}
                      </p>
                      <h3 className="font-editorial mt-1 text-xl font-medium leading-snug tracking-[-0.02em] text-[var(--ink)]">
                        <Link
                          to={`/hiking/${hike.slug}`}
                          className="transition-colors hover:text-[var(--accent)]"
                        >
                          {hike.title}
                        </Link>
                      </h3>

                      {specs.length > 0 && (
                        <p className="mt-2 font-mono text-[11px] leading-relaxed tabular-nums text-[var(--ink-muted)]">
                          {specs.join(' · ')}
                        </p>
                      )}

                      <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {hike.experienceSummary}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                      <Link
                        to={`/hiking/${hike.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
                      >
                        <span>Read Hike Story</span>
                        <ArrowRight
                          className="h-4 w-4 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>

                      {hasMemories && (
                        <a
                          href={hike.socialMemoriesUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                        >
                          <span>More Memories</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center">
              <h3 className="font-editorial text-xl font-medium text-[var(--ink)]">
                {selectedFilter === 'All'
                  ? 'Additional mountain logs will appear here.'
                  : `No ${selectedFilter.toLowerCase()} mountain logs yet.`}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-secondary)]">
                {selectedFilter === 'All'
                  ? 'Every new climb recorded in the Hiking CMS appears here with its elevation, trail highlights, photos, and story.'
                  : 'Switch back to All to see every logged mountain climb and template.'}
              </p>
              {selectedFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedFilter('All')}
                  className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                >
                  View All Climbs
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </MainLayout>
  );
}

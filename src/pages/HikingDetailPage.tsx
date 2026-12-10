import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Compass,
  ExternalLink,
  MapPin,
  Mountain,
} from 'lucide-react';
import { motion, useReducedMotion, useScroll } from 'motion/react';
import { MainLayout } from '../layouts/MainLayout';
import { PhotoCollage } from '../components/PhotoCollage';
import { useSiteData } from '../context/SiteDataContext';
import { isSafeExternalHttpUrl } from '../lib/mediaUtils';

export function HikingDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { siteSettings, hikingEntries } = useSiteData();
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  const publicHikes = hikingEntries.filter((h) => h.visibilityStatus !== 'hidden');
  const currentIndex = publicHikes.findIndex((h) => h.slug === slug);
  const hike = currentIndex >= 0 ? publicHikes[currentIndex] : undefined;
  const previousHike = currentIndex > 0 ? publicHikes[currentIndex - 1] : undefined;
  const nextHike =
    currentIndex >= 0 && currentIndex < publicHikes.length - 1
      ? publicHikes[currentIndex + 1]
      : undefined;

  if (!hike) {
    return (
      <MainLayout
        title={`Journey Not Found — ${siteSettings.ownerName}`}
        description="The requested mountain hike log could not be found."
      >
        <div className="min-h-[65vh] bg-[#F5F2E9] text-[#20251F] dark:bg-[#121612] dark:text-[#F5F2E9]">
          <div className="mx-auto max-w-[760px] px-5 py-28 sm:px-8">
            <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#194B38] dark:text-[#7EB89E]">
              Mountain Journal
            </p>
            <h1 className="font-editorial mt-3 text-[clamp(2rem,4vw,3rem)] font-normal tracking-tight">
              Journey not found
            </h1>
            <p className="mt-4 text-base text-[#20251F]/72 dark:text-[#F5F2E9]/72">
              This path does not match any published mountain hike entry.
            </p>
            <Link
              to="/hiking"
              className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#194B38] px-5 py-2.5 text-sm font-medium text-[#F5F2E9] transition-colors hover:bg-[#143D2D] dark:bg-[#7EB89E] dark:text-[#121612]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Mountain Journal</span>
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  const coverImage = hike.imageUrl || hike.defaultImageUrl;
  const hasMemories = isSafeExternalHttpUrl(hike.socialMemoriesUrl);

  const specs = [
    { label: 'Location', value: hike.region, icon: MapPin },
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
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 right-0 top-16 z-40 h-[2.5px] bg-[#20251F]/10 dark:bg-[#F5F2E9]/10"
        >
          <motion.div
            style={{ scaleX: scrollYProgress }}
            className="h-full w-full origin-left bg-[#194B38] dark:bg-[#7EB89E]"
          />
        </div>
      )}

      <div className="bg-[#F5F2E9] text-[#20251F] dark:bg-[#121612] dark:text-[#F5F2E9]">
        <article className="mx-auto max-w-[820px] px-5 py-14 sm:px-8 sm:py-24">
          <Link
            to="/hiking"
            className="inline-flex min-h-10 items-center gap-2 font-mono text-xs tracking-wide text-[#20251F]/65 transition-colors hover:text-[#194B38] dark:text-[#F5F2E9]/65 dark:hover:text-[#7EB89E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Mountain Journal</span>
          </Link>

          <header className="mt-8 border-b border-[#20251F]/12 pb-10 dark:border-[#F5F2E9]/12">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[#20251F]/60 dark:text-[#F5F2E9]/60">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#194B38] dark:text-[#7EB89E]">
                <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{hike.achievementStatus}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{hike.difficulty}</span>
              {hike.dateHiked && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{hike.dateHiked}</span>
                </>
              )}
            </div>

            <p className="mt-5 text-xs font-medium tracking-[0.14em] uppercase text-[#20251F]/58 dark:text-[#F5F2E9]/58">
              {hike.mountainName}
            </p>
            <h1 className="font-editorial mt-2 text-[clamp(2rem,5vw,3.35rem)] font-normal leading-[1.1] tracking-[-0.03em] text-[#20251F] dark:text-[#F5F2E9]">
              {hike.title}
            </h1>

            <p className="mt-6 text-base leading-[1.8] text-[#20251F]/76 sm:text-lg dark:text-[#F5F2E9]/76">
              {hike.experienceSummary}
            </p>

            <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-[#20251F]/12 pt-7 sm:grid-cols-4 dark:border-[#F5F2E9]/12">
              {specs.map((spec) => {
                const Icon = spec.icon;
                return (
                  <div key={spec.label}>
                    <dt className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-[#20251F]/55 dark:text-[#F5F2E9]/55">
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      <span>{spec.label}</span>
                    </dt>
                    <dd className="mt-1.5 font-mono text-sm font-medium tabular-nums text-[#20251F] dark:text-[#F5F2E9]">
                      {spec.value}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </header>

          {/* Summit Photo / Editorial Collage */}
          <div className="mt-10">
            <PhotoCollage
              primaryImage={coverImage}
              galleryImages={hike.galleryImages}
              title={hike.mountainName}
              caption={hike.photoCaption}
              fallbackVariant="editorial-frame"
              fallbackTone="forest"
              badgeLabel={hike.achievementStatus}
              hideTitle
              priority
              className="min-h-[260px]"
            />
          </div>

          {/* Key Achievements & Trail Highlights */}
          {hike.highlights.length > 0 && (
            <section className="mt-12 border border-[#20251F]/12 bg-[#EFECE1] p-6 sm:p-8 dark:border-[#F5F2E9]/12 dark:bg-[#181D18]">
              <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#194B38] dark:text-[#7EB89E]">
                Trail Notes &amp; Highlights
              </p>
              <ul className="mt-5 space-y-3 text-sm leading-relaxed text-[#20251F]/80 dark:text-[#F5F2E9]/80">
                {hike.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3.5">
                    <span className="mt-0.5 font-mono text-xs tabular-nums text-[#194B38] dark:text-[#7EB89E]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Long-form Mountain Story */}
          <div className="mt-12 space-y-6 text-[17px] leading-[1.88] text-[#20251F]/88 dark:text-[#F5F2E9]/88">
            {hike.blogBody.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {/* Footer: Social Media Memories & Prev/Next */}
          <footer className="mt-16 border-t border-[#20251F]/12 pt-10 dark:border-[#F5F2E9]/12">
            {hasMemories && (
              <div className="flex flex-col justify-between gap-5 border border-[#20251F]/12 bg-[#EFECE1] p-6 sm:flex-row sm:items-center sm:p-8 dark:border-[#F5F2E9]/12 dark:bg-[#181D18]">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.12em] uppercase text-[#194B38] dark:text-[#7EB89E]">
                    More Memories from {hike.mountainName}
                  </p>
                  <p className="font-editorial mt-2 text-xl font-normal tracking-tight text-[#20251F] dark:text-[#F5F2E9]">
                    {hike.socialMemoriesLabel?.trim() ||
                      'See more photos, reels & moments from this climb'}
                  </p>
                  <p className="mt-1 text-sm text-[#20251F]/68 dark:text-[#F5F2E9]/68">
                    Opens the external social post, reel, or trek video in a new tab.
                  </p>
                </div>
                <a
                  href={hike.socialMemoriesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#194B38] px-5 py-2.5 text-sm font-medium text-[#F5F2E9] transition-colors hover:bg-[#143D2D] whitespace-nowrap dark:bg-[#7EB89E] dark:text-[#121612]"
                >
                  <span>Open Memories</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}

            {(previousHike || nextHike) && (
              <nav
                aria-label="Adjacent mountain logs"
                className="mt-10 grid grid-cols-1 gap-4 border-t border-[#20251F]/12 pt-8 sm:grid-cols-2 dark:border-[#F5F2E9]/12"
              >
                <div>
                  {previousHike && (
                    <Link
                      to={`/hiking/${previousHike.slug}`}
                      className="group flex h-full flex-col justify-between border border-[#20251F]/12 bg-[#EFECE1]/60 p-5 transition-colors hover:border-[#194B38]/40 dark:border-[#F5F2E9]/12 dark:bg-[#181D18]"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#20251F]/58 dark:text-[#F5F2E9]/58">
                        <ArrowLeft
                          className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
                          aria-hidden="true"
                        />
                        <span>Previous Journey</span>
                      </span>
                      <span className="font-editorial mt-3 text-lg font-normal leading-snug text-[#20251F] group-hover:text-[#194B38] dark:text-[#F5F2E9] dark:group-hover:text-[#7EB89E]">
                        {previousHike.mountainName}
                      </span>
                    </Link>
                  )}
                </div>
                <div>
                  {nextHike && (
                    <Link
                      to={`/hiking/${nextHike.slug}`}
                      className="group flex h-full flex-col justify-between border border-[#20251F]/12 bg-[#EFECE1]/60 p-5 text-right transition-colors hover:border-[#194B38]/40 dark:border-[#F5F2E9]/12 dark:bg-[#181D18]"
                    >
                      <span className="inline-flex items-center justify-end gap-1.5 font-mono text-[11px] text-[#20251F]/58 dark:text-[#F5F2E9]/58">
                        <span>Next Journey</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="font-editorial mt-3 text-lg font-normal leading-snug text-[#20251F] group-hover:text-[#194B38] dark:text-[#F5F2E9] dark:group-hover:text-[#7EB89E]">
                        {nextHike.mountainName}
                      </span>
                    </Link>
                  )}
                </div>
              </nav>
            )}
          </footer>
        </article>
      </div>
    </MainLayout>
  );
}

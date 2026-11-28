import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { EditorialVisual } from '../components/EditorialVisual';
import { Timeline } from '../components/Timeline';
import { Reveal } from '../components/Reveal';
import { ResumeActionLabel, useResume } from '../components/ResumeContext';
import { useSiteData } from '../context/SiteDataContext';
import { MOUNTAIN_TRAIL_PHOTO } from '../content/mountains';
import { isSafeHttpOrRelativeUrl } from '../lib/mediaUtils';

function isPlaceholderBracketedText(text: string): boolean {
  const trimmed = (text || '').trim();
  return trimmed.startsWith('[') && trimmed.endsWith(']');
}

export function AboutPage() {
  const { triggerResumeAction } = useResume();
  const { siteSettings, milestones, journalEntries, hikingEntries } = useSiteData();

  const publicMilestones = milestones.filter((m) => m.visibility !== 'hidden');
  const featuredHike =
    hikingEntries.find((h) => h.visibilityStatus !== 'hidden' && h.featured && h.imageUrl) ||
    hikingEntries.find((h) => h.visibilityStatus !== 'hidden' && h.imageUrl);
  const mountainEntry = journalEntries.find(
    (entry) =>
      (entry.subtype === 'Mountain Hike' || entry.slug === 'mountain-trails-and-summit-log') &&
      entry.visibilityStatus !== 'hidden'
  );
  const mountainPhoto =
    featuredHike?.imageUrl || mountainEntry?.imageUrl || MOUNTAIN_TRAIL_PHOTO;
  const mountainCaption =
    featuredHike?.photoCaption ||
    mountainEntry?.visual?.caption ||
    'Quiet mountain ridge trail — where I step away from screens to reset perspective.';
  const hasInstagramLink = isSafeHttpOrRelativeUrl(siteSettings.instagramUrl);
  const hasYoutubeLink = isSafeHttpOrRelativeUrl(siteSettings.youtubeUrl);
  const hasConfirmedEducation =
    Boolean(siteSettings.educationTitle.trim()) &&
    !isPlaceholderBracketedText(siteSettings.educationTitle);
  const showStoryNote =
    Boolean(siteSettings.aboutStoryNote.trim()) &&
    !/draft section:|admin panel/i.test(siteSettings.aboutStoryNote);

  return (
    <MainLayout
      title={`About — ${siteSettings.ownerName}`}
      description="About Manish Kumar Kashyap: story, interests, education and professional background, integrated journey timeline, and current focus."
    >
      {/* Masthead */}
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-xs font-medium text-[var(--ink-muted)]">About</p>
              <h1 className="font-editorial mt-3 text-4xl font-medium tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
                {siteSettings.ownerName}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
                {siteSettings.philosophy}
              </p>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                I built this space so that engineering projects, entrepreneurial explorations,
                social contributions, and creative experiments do not have to live in separate
                worlds.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={triggerResumeAction}
                  className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <ResumeActionLabel />
                </button>
                <a
                  href="#timeline"
                  className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                >
                  Jump to Timeline
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <EditorialVisual
                variant="portrait-placeholder"
                title={siteSettings.ownerName}
                caption={siteSettings.portraitCaption}
                imageUrl={siteSettings.portraitImageUrl}
                priority
                className="h-full min-h-[320px] lg:min-h-[400px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Story & Interests */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <Reveal>
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  01 · Story
                </p>
                <h2 className="font-editorial text-2xl font-medium tracking-tight text-[var(--ink)] sm:text-3xl">
                  My story
                </h2>
                {siteSettings.aboutStoryBody.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="text-[15px] leading-[1.75] text-[var(--ink-secondary)] sm:text-base"
                  >
                    {paragraph}
                  </p>
                ))}
                {showStoryNote && (
                  <p className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {siteSettings.aboutStoryNote}
                  </p>
                )}
              </div>

              <div className="space-y-4 lg:col-span-6">
                <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  02 · Capabilities &amp; Interests
                </p>
                <h2 className="font-editorial text-2xl font-medium tracking-tight text-[var(--ink)] sm:text-3xl">
                  Interests &amp; curiosity
                </h2>
                <ul className="space-y-4 pt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {siteSettings.aboutInterests.map((interest, idx) => (
                    <li
                      key={`${interest.title}-${idx}`}
                      className={
                        idx < siteSettings.aboutInterests.length - 1
                          ? 'border-b border-[var(--border)] pb-4'
                          : ''
                      }
                    >
                      <span className="block text-[15px] font-semibold text-[var(--ink)]">
                        {interest.title}
                      </span>
                      <span className="mt-1 block">{interest.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Beyond the Desk — Mountains & Hiking */}
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <Reveal>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <EditorialVisual
                  variant="editorial-frame"
                  title="Mountain hiking trail"
                  caption={mountainCaption}
                  imageUrl={mountainPhoto}
                  hideTitle
                  className="min-h-[260px] sm:min-h-[340px] max-h-[420px]"
                />
              </div>

              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  03 · Beyond the Desk
                </p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)] sm:text-3xl">
                  Mountains, trails &amp; outdoor memories.
                </h2>
                <p className="mt-4 text-[15px] leading-[1.75] text-[var(--ink-secondary)]">
                  Hiking in the mountains is where I slow down, think clearly, and reconnect with
                  the real world beyond screens. I keep a small curated trail note here, while more
                  candid climb photos and short videos live on my social channels.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    to="/hiking"
                    className="group inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
                  >
                    <span>Explore Hiking Log</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>

                  {hasInstagramLink && (
                    <a
                      href={siteSettings.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                    >
                      <span>More Memories on Instagram</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}

                  {hasYoutubeLink && (
                    <a
                      href={siteSettings.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap"
                    >
                      <span>Watch on YouTube</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Education & Experience */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <Reveal>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
              <div className="md:col-span-4">
                <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  04 · Background
                </p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)] sm:text-3xl">
                  {hasConfirmedEducation ? 'Education & Experience' : 'Professional Focus'}
                </h2>
              </div>
              <div
                className={`grid grid-cols-1 gap-6 md:col-span-8 ${
                  hasConfirmedEducation ? 'sm:grid-cols-2' : ''
                }`}
              >
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    Professional Experience
                  </p>
                  <p className="mt-3 text-xl font-semibold tracking-tight text-[var(--ink)]">
                    {siteSettings.professionalFocusRole}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {siteSettings.professionalFocusTech}
                  </p>
                </div>
                {hasConfirmedEducation && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                    <p className="text-xs font-medium text-[var(--ink-muted)]">Education</p>
                    <p className="mt-3 text-xl font-semibold tracking-tight text-[var(--ink)]">
                      {siteSettings.educationTitle}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {siteSettings.educationDetail}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Vertical Timeline */}
      <section
        id="timeline"
        className="scroll-mt-20 border-b border-[var(--border)]"
      >
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                05 · Journey Timeline
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-medium tracking-tight text-[var(--ink)]">
                Selected milestones &amp; chapters.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Key releases, ventures, and ongoing community chapters documented as they unfold.
              </p>
            </div>

            <div className="lg:col-span-8">
              <Timeline items={publicMilestones} />
            </div>
          </div>
        </div>
      </section>

      {/* Approach & Currently Exploring */}
      <section className="bg-[var(--surface)]">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <Reveal>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  06 · Philosophy
                </p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)] sm:text-3xl">
                  {siteSettings.aboutApproachTitle}
                </h2>
                <p className="mt-4 text-base leading-[1.75] text-[var(--ink-secondary)]">
                  {siteSettings.aboutApproachBody}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 lg:col-span-6">
                <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                  <span className="font-medium text-[var(--accent)]">Currently Exploring</span>
                  <span className="font-mono tabular-nums">
                    {siteSettings.currentlyExploringUpdated}
                  </span>
                </div>
                <ul className="mt-5 space-y-3.5 text-sm">
                  {siteSettings.currentlyExploringItems.map((item, idx) => (
                    <li key={`${item.label}-${idx}`} className="leading-relaxed">
                      <span className="font-semibold text-[var(--ink)]">{item.label}:</span>{' '}
                      <span className="text-[var(--ink-secondary)]">{item.detail}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 border-t border-[var(--border)] pt-5">
                  <Link
                    to="/contact"
                    className="group inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
                  >
                    <span>Start a conversation</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </MainLayout>
  );
}

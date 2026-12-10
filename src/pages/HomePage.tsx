import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Mountain } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { EditorialVisual } from '../components/EditorialVisual';
import { SectionHeading } from '../components/SectionHeading';
import { ProjectCard } from '../components/ProjectCard';
import { JournalCard } from '../components/JournalCard';
import { Timeline } from '../components/Timeline';
import { Reveal } from '../components/Reveal';
import { useSiteData } from '../context/SiteDataContext';

export function HomePage() {
  const { siteSettings, projects, journalEntries, milestones, blogPosts, hikingEntries } =
    useSiteData();

  const publishedProjects = projects.filter((p) => p.visibilityStatus !== 'hidden');
  const selectedProjects = publishedProjects.filter((p) => p.featured).slice(0, 3);
  const leadProject = selectedProjects[0];
  const secondaryProjects = selectedProjects.slice(1);

  const publishedBlogs = blogPosts.filter((b) => b.status === 'published');
  const latestBlogs = publishedBlogs.slice(0, 3);

  const publishedJournal = journalEntries.filter((j) => j.visibilityStatus !== 'hidden');
  const featuredJournal = publishedJournal.filter((j) => j.featuredOnHome).slice(0, 3);

  const publishedHikes = hikingEntries.filter((h) => h.visibilityStatus !== 'hidden');
  const featuredHike = publishedHikes.find((h) => h.featured) || publishedHikes[0];

  const publicMilestones = milestones.filter((m) => m.visibility !== 'hidden');
  const snapshotMilestones = publicMilestones.filter((m) => m.featuredOnHome).slice(0, 3);

  return (
    <MainLayout
      title={`${siteSettings.ownerName} — ${siteSettings.brandTitle}`}
      description={siteSettings.philosophy}
    >
      {/* Section 01 — Editorial Hero */}
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
          <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[var(--ink-muted)]">
                  <span>{siteSettings.brandTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--accent)]">
                    {siteSettings.currentlyExploringUpdated}
                  </span>
                </div>

                <h1 className="font-editorial mt-5 text-[clamp(2.4rem,4.7vw,3.95rem)] font-medium leading-[1.07] tracking-[-0.03em] text-[var(--ink)]">
                  {siteSettings.heroHeadline}
                </h1>

                <p className="mt-6 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg sm:leading-[1.68]">
                  {siteSettings.heroSupportingDescription}
                </p>

                <div className="mt-7 border-t border-[var(--border)] pt-5 text-xs sm:text-sm text-[var(--ink-secondary)]">
                  <p className="leading-relaxed">
                    <span className="font-medium text-[var(--ink)]">{siteSettings.ownerName}</span>
                    <span aria-hidden="true" className="mx-2 text-[var(--ink-muted)]">
                      ·
                    </span>
                    <span>{siteSettings.professionalFocusRole}</span>
                  </p>
                  <p className="mt-1 font-mono text-[12px] text-[var(--ink-muted)]">
                    {siteSettings.professionalFocusTech}
                  </p>
                </div>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/work"
                  className="group inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
                >
                  <span>View My Work</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-3 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0"
                >
                  Contact Me
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <EditorialVisual
                variant="portrait-placeholder"
                title={siteSettings.ownerName}
                caption={siteSettings.portraitCaption}
                imageUrl={siteSettings.portraitImageUrl}
                priority
                className="h-full min-h-[340px] lg:min-h-[460px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 02 — Introduction */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <Reveal>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10">
              <div className="md:col-span-4">
                <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  01 · Introduction
                </p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                  {siteSettings.introHeading}
                </h2>
              </div>
              <div className="max-w-2xl space-y-5 md:col-span-8">
                {siteSettings.introBody.map((paragraph, index) => (
                  <p
                    key={index}
                    className="text-[15px] leading-[1.75] text-[var(--ink-secondary)] sm:text-base"
                  >
                    {paragraph}
                  </p>
                ))}
                <div className="pt-2">
                  <Link
                    to="/about"
                    className="group inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                  >
                    <span>Read more about my story</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 03 — Selected Work */}
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <Reveal>
            <SectionHeading
              kicker="02 · Selected Work"
              heading="Things I've built and contributed to."
              description="Technical, product, and community initiatives documented with clear roles, stack choices, and honest distinctions between live work and ongoing chapters."
              actionLabel="View All Work"
              actionTo="/work"
            />
          </Reveal>

          <div className="mt-12 space-y-12">
            {leadProject && (
              <Reveal>
                <ProjectCard project={leadProject} featured index={0} />
              </Reveal>
            )}

            {secondaryProjects.length > 0 && (
              <Reveal delay={0.05}>
                <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:gap-12">
                  {secondaryProjects.map((project, idx) => (
                    <ProjectCard key={project.slug} project={project} index={idx + 1} />
                  ))}
                </div>
              </Reveal>
            )}
          </div>
        </div>
      </section>

      {/* Section 04 — Professional Journey */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Reveal>
                <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  03 · Professional Journey
                </p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-[-0.025em] text-[var(--ink)] sm:text-3xl lg:text-[2.25rem] lg:leading-[1.15]">
                  Milestones along the way.
                </h2>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                  Key chapters across building, learning, and community work. The complete vertical
                  timeline lives inside About.
                </p>
                <div className="mt-6">
                  <Link
                    to="/about#timeline"
                    className="group inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                  >
                    <span>Explore Full Timeline</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </Reveal>
            </div>

            <div className="lg:col-span-7">
              <Timeline items={snapshotMilestones} />
            </div>
          </div>
        </div>
      </section>

      {/* Section 05 — Currently Exploring (Clean Learning Dashboard) */}
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <Reveal>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  04 · Now &amp; Learning
                </p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-[-0.025em] text-[var(--ink)] sm:text-3xl lg:text-[2.25rem]">
                  {siteSettings.currentlyExploringTitle}
                </h2>
              </div>
              <p className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
                {siteSettings.currentlyExploringUpdated}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {siteSettings.currentlyExploringItems.map((item, idx) => (
                <div
                  key={`${item.label}-${idx}`}
                  className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--border-strong)]"
                >
                  <div>
                    <span className="font-mono text-xs tabular-nums text-[var(--accent)]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3 className="mt-3.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
                      {item.label}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 06 — Latest Blog Articles */}
      {latestBlogs.length > 0 && (
        <section className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
            <Reveal>
              <SectionHeading
                kicker="05 · Editorial Blog"
                heading="Deep dives on engineering, craft, and systems."
                description="Structured long-form guides and technical articles with practical architecture notes."
                actionLabel="Read All Articles"
                actionTo="/blog"
              />

              <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {latestBlogs.map((post) => (
                  <Link
                    key={post.slug}
                    to={`/blog/${post.slug}`}
                    className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                        <span className="font-mono uppercase tracking-wider text-[var(--accent)]">
                          {post.category}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {post.readingTimeMinutes || 5} min
                        </span>
                      </div>
                      <h3 className="font-editorial mt-3 text-xl font-medium leading-snug tracking-[-0.02em] text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
                        {post.title}
                      </h3>
                      <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {post.metaDescription || post.introduction}
                      </p>
                    </div>
                    <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--ink-muted)]">
                      <span className="font-mono tabular-nums">{post.publishedDate}</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
                        Read article
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* Section 07 — Latest from Manish (Journal + Mountain Log Highlight) */}
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <Reveal>
            <SectionHeading
              kicker="06 · Journal & Field Notes"
              heading="Recently, from my corner of the world."
              description="Selected essays, sketchbook studies, product updates, and dispatches from mountain trails."
              actionLabel="Explore Journal"
              actionTo="/journal"
            />

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredJournal.map((entry) => (
                <JournalCard key={entry.slug} entry={entry} />
              ))}
            </div>

            {featuredHike && (
              <div className="mt-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
                <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                  <div className="max-w-2xl">
                    <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--accent)]">
                      <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mountain Log · {featuredHike.achievementStatus}</span>
                    </p>
                    <h3 className="font-editorial mt-2 text-2xl font-medium tracking-[-0.02em] text-[var(--ink)]">
                      {featuredHike.title || featuredHike.mountainName}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {featuredHike.experienceSummary}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[var(--ink-muted)]">
                      {featuredHike.region && <span>{featuredHike.region}</span>}
                      {featuredHike.elevation && <span>· {featuredHike.elevation}</span>}
                      {featuredHike.dateHiked && <span>· {featuredHike.dateHiked}</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <Link
                      to={`/hiking/${featuredHike.slug}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                    >
                      <span>Read Trail Log</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/hiking"
                      className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                    >
                      <span>All Climbs ({publishedHikes.length})</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* Section 08 — Closing Contact CTA (Theme-Aware Light & Dark Mode) */}
      <section>
        <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
          <Reveal>
            <div className="rounded-xl border border-[var(--cta-border)] bg-[var(--cta-bg)] px-7 py-14 text-[var(--cta-ink)] sm:px-14 sm:py-16">
              <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <p className="text-xs font-medium text-[var(--cta-ink-muted)] tabular-nums">
                    07 · Connect
                  </p>
                  <h2 className="font-editorial mt-3 text-3xl font-medium leading-tight tracking-[-0.025em] sm:text-4xl">
                    {siteSettings.closingCtaHeadline}
                  </h2>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--cta-ink-secondary)]">
                    {siteSettings.closingCtaSubcopy}
                  </p>
                </div>
                <div className="flex lg:col-span-4 lg:justify-end">
                  <Link
                    to="/contact"
                    className="group inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
                  >
                    <span>{siteSettings.closingCtaButtonLabel}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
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

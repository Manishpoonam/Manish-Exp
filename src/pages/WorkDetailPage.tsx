import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  ExternalLink,
  FileText,
} from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { PhotoCollage } from '../components/PhotoCollage';
import { ProjectCard } from '../components/ProjectCard';
import { ProjectDemoVideo } from '../components/ProjectDemoVideo';
import { useSiteData } from '../context/SiteDataContext';
import {
  isSafeActionUrl,
  isSafeExternalHttpUrl,
  parseDemoVideoUrl,
} from '../lib/mediaUtils';

interface SectionIndexItem {
  id: string;
  index: string;
  label: string;
}

function ProjectActionButton({
  label,
  url,
  variant = 'primary',
}: {
  label: string;
  url: string;
  variant?: 'primary' | 'subtle';
}) {
  const trimmed = url.trim();
  const className =
    variant === 'primary'
      ? 'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap'
      : 'inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]';

  if (trimmed.startsWith('/')) {
    return (
      <Link to={trimmed} className={className}>
        <span>{label}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    );
  }

  const isMailto = trimmed.toLowerCase().startsWith('mailto:');
  return (
    <a
      href={trimmed}
      target={isMailto ? undefined : '_blank'}
      rel={isMailto ? undefined : 'noopener noreferrer'}
      className={className}
    >
      <span>{label}</span>
      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
    </a>
  );
}

export function WorkDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { siteSettings, projects, journalEntries } = useSiteData();
  const project = projects.find((p) => p.slug === slug && p.visibilityStatus !== 'hidden');
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [achievementImgFailed, setAchievementImgFailed] = useState(false);

  const hasDemoVideo = Boolean(parseDemoVideoUrl(project?.demoVideoUrl));
  const validDocuments = useMemo(
    () =>
      (project?.documents || []).filter(
        (d) => d.title.trim().length > 0 && isSafeExternalHttpUrl(d.url)
      ),
    [project?.documents]
  );

  const sections = useMemo<SectionIndexItem[]>(() => {
    const items: SectionIndexItem[] = [];
    if (hasDemoVideo) {
      items.push({ id: 'demo', index: '00', label: 'Product Demo' });
    }
    items.push(
      { id: 'overview', index: '01', label: 'Overview' },
      { id: 'problem', index: '02', label: 'The Problem' },
      { id: 'role', index: '03', label: 'My Role' },
      { id: 'implementation', index: '04', label: 'Implementation' },
      { id: 'outcome', index: '05', label: 'Outcome' }
    );
    if (validDocuments.length > 0) {
      items.push({ id: 'documents', index: '06', label: 'Documents & PDFs' });
      items.push({ id: 'learning', index: '07', label: 'Learning' });
    } else {
      items.push({ id: 'learning', index: '06', label: 'Learning' });
    }
    return items;
  }, [hasDemoVideo, validDocuments.length]);

  useEffect(() => {
    setAchievementImgFailed(false);
  }, [project?.achievementImageUrl]);

  useEffect(() => {
    if (!project) return;
    setActiveSection(sections[0]?.id || 'overview');
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [project, sections]);

  if (!project) {
    return (
      <MainLayout
        title={`Case Study Not Found — ${siteSettings.ownerName}`}
        description="The requested project case study could not be found."
      >
        <div className="mx-auto max-w-[900px] px-5 py-28 sm:px-8">
          <p className="text-xs font-medium text-[var(--ink-muted)]">Work</p>
          <h1 className="font-editorial mt-3 text-4xl font-medium tracking-tight text-[var(--ink)]">
            Case study not found
          </h1>
          <p className="mt-4 text-base text-[var(--ink-secondary)]">
            This project route does not match any published case study.
          </p>
          <Link
            to="/work"
            className="mt-7 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Work</span>
          </Link>
        </div>
      </MainLayout>
    );
  }

  const relatedEntries = journalEntries.filter(
    (entry) =>
      entry.visibilityStatus !== 'hidden' && project.relatedJournalSlugs.includes(entry.slug)
  );

  const relatedProjects = projects
    .filter((p) => p.slug !== project.slug && p.visibilityStatus !== 'hidden')
    .slice(0, 2);

  const hasAchievementUrl = isSafeExternalHttpUrl(project.achievementUrl);
  const hasAchievementImg =
    isSafeExternalHttpUrl(project.achievementImageUrl) && !achievementImgFailed;
  const hasAchievement =
    Boolean(project.achievementLabel?.trim()) && (hasAchievementUrl || hasAchievementImg);

  const hasCta = Boolean(project.ctaLabel?.trim()) && isSafeActionUrl(project.ctaUrl);
  const learningSectionNumber = validDocuments.length > 0 ? '07' : '06';

  const structuredData = {
    '@type': 'CreativeWork',
    name: project.title,
    description: project.shortDescription,
    genre: project.category,
    author: {
      '@type': 'Person',
      name: siteSettings.ownerName,
    },
    keywords: project.implementation.stack.join(', '),
  };

  return (
    <MainLayout
      title={`${project.title} — Work · ${siteSettings.ownerName}`}
      description={project.shortDescription}
      structuredData={structuredData}
    >
      <article>
        <header className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
            <Link
              to="/work"
              className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Work</span>
            </Link>

            <div className="mt-7 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
              <span className="font-medium text-[var(--ink)]">{project.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{project.period}</span>
              <span aria-hidden="true">·</span>
              <span
                className={project.status === 'draft' ? 'font-medium text-[var(--warning)]' : ''}
              >
                {project.statusNote}
              </span>
            </div>

            <div className="mt-3 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-3xl">
                <h1 className="font-editorial text-4xl font-medium tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
                  {project.title}
                </h1>

                <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
                  {project.shortDescription}
                </p>
              </div>

              {hasCta && project.ctaLabel && project.ctaUrl && (
                <div className="shrink-0">
                  <ProjectActionButton label={project.ctaLabel.trim()} url={project.ctaUrl} />
                </div>
              )}
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[var(--border)] pt-6 text-sm sm:grid-cols-3">
              <div>
                <span className="text-xs font-medium text-[var(--ink-muted)]">My Role</span>
                <p className="mt-1 font-medium text-[var(--ink)]">{project.role}</p>
              </div>
              <div>
                <span className="text-xs font-medium text-[var(--ink-muted)]">Core Stack</span>
                <p className="mt-1 text-[var(--ink-secondary)]">
                  {project.implementation.stack.slice(0, 4).join(' · ')}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-5">
                {project.liveUrl && (
                  <div>
                    <span className="text-xs font-medium text-[var(--ink-muted)]">Live View</span>
                    <p className="mt-1">
                      {project.liveUrl.startsWith('/') ? (
                        <Link
                          to={project.liveUrl}
                          className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
                        >
                          <span>Visit Live Site</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
                        >
                          <span>Visit Live Site</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </p>
                  </div>
                )}
                {project.githubUrl && (
                  <div>
                    <span className="text-xs font-medium text-[var(--ink-muted)]">Source</span>
                    <p className="mt-1">
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
                      >
                        <span>GitHub Repository</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-10">
              <PhotoCollage
                primaryImage={project.imageUrl}
                primaryAlt={project.visualAlt}
                galleryImages={project.galleryImages}
                galleryMeta={project.galleryMeta}
                title={project.title}
                caption={project.visual.caption}
                fallbackVariant="project"
                fallbackTone={project.visual.tone}
                badgeLabel={project.visual.aspectLabel}
                hideTitle
                priority
                className="min-h-[280px] sm:min-h-[380px] max-h-[520px]"
              />
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Sticky Case Study Index with Live Scroll-Spy */}
            <aside className="hidden lg:block lg:col-span-3">
              <div className="sticky top-24 space-y-2 border-l border-[var(--border)] pl-4">
                <p className="text-xs font-medium text-[var(--ink-muted)]">Case Study Index</p>
                <nav aria-label="Case study sections" className="mt-3 flex flex-col gap-2.5">
                  {sections.map((sec) => {
                    const isActive = activeSection === sec.id;
                    return (
                      <a
                        key={sec.id}
                        href={`#${sec.id}`}
                        aria-current={isActive ? 'location' : undefined}
                        className={`text-xs transition-colors ${
                          isActive
                            ? 'font-semibold text-[var(--accent)]'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <span
                          className={`mr-2 font-mono tabular-nums ${
                            isActive ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          {sec.index}
                        </span>
                        {sec.label}
                      </a>
                    );
                  })}
                </nav>
              </div>
            </aside>

            {/* Main Structured Narrative */}
            <div className="space-y-14 lg:col-span-9">
              {hasDemoVideo && (
                <section id="demo" className="scroll-mt-24 border-b border-[var(--border)] pb-12">
                  <p className="font-mono text-xs tabular-nums text-[var(--accent)]">
                    00 · Product Demo
                  </p>
                  <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)]">
                    Walkthrough &amp; Demo Video
                  </h2>
                  <div className="mt-5 max-w-3xl">
                    <ProjectDemoVideo
                      demoUrl={project.demoVideoUrl}
                      secondaryUrl={project.demoVideoSecondaryUrl}
                      projectTitle={project.title}
                    />
                  </div>
                </section>
              )}

              <section id="overview" className="scroll-mt-24 border-b border-[var(--border)] pb-12">
                <p className="font-mono text-xs tabular-nums text-[var(--accent)]">01 · Overview</p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)]">
                  Background &amp; Context
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-[1.75] text-[var(--ink-secondary)]">
                  {project.overview}
                </p>
              </section>

              <section id="problem" className="scroll-mt-24 border-b border-[var(--border)] pb-12">
                <p className="font-mono text-xs tabular-nums text-[var(--accent)]">
                  02 · The Problem
                </p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)]">
                  Problem Statement &amp; Objectives
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-[1.75] text-[var(--ink-secondary)]">
                  {project.problem}
                </p>
              </section>

              <section id="role" className="scroll-mt-24 border-b border-[var(--border)] pb-12">
                <p className="font-mono text-xs tabular-nums text-[var(--accent)]">03 · My Role</p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)]">
                  Personal Contribution
                </h2>
                <ul className="mt-5 max-w-2xl space-y-3.5 text-base leading-relaxed text-[var(--ink-secondary)]">
                  {project.myRole.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span
                        className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section
                id="implementation"
                className="scroll-mt-24 border-b border-[var(--border)] pb-12"
              >
                <p className="font-mono text-xs tabular-nums text-[var(--accent)]">
                  04 · Implementation
                </p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)]">
                  Approach, Technologies &amp; Decisions
                </h2>

                <div className="mt-5 max-w-2xl space-y-7">
                  <p className="text-base leading-[1.75] text-[var(--ink-secondary)]">
                    {project.implementation.summary}
                  </p>

                  <div>
                    <h3 className="text-xs font-medium text-[var(--ink-muted)]">
                      Technologies Used
                    </h3>
                    <p className="mt-2 text-sm font-medium text-[var(--ink)]">
                      {project.implementation.stack.join(' · ')}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xs font-medium text-[var(--ink-muted)]">Key Decisions</h3>
                    <ul className="mt-2.5 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {project.implementation.decisions.map((decision, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ink-muted)]"
                            aria-hidden="true"
                          />
                          <span>{decision}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-medium text-[var(--ink-muted)]">
                      Challenges &amp; Solutions
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {project.implementation.challenges}
                    </p>
                  </div>
                </div>
              </section>

              <section id="outcome" className="scroll-mt-24 border-b border-[var(--border)] pb-12">
                <p className="font-mono text-xs tabular-nums text-[var(--accent)]">05 · Outcome</p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)]">
                  Final Outcome &amp; Deliverables
                </h2>
                <div className="mt-5 max-w-2xl space-y-5">
                  <p className="text-base leading-[1.75] text-[var(--ink-secondary)]">
                    {project.outcome.summary}
                  </p>
                  <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--ink)]">
                    {project.outcome.deliverables.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  {project.outcome.verifiedMetricsNote && (
                    <p className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {project.outcome.verifiedMetricsNote}
                    </p>
                  )}

                  {/* Single Custom Achievement / Recognition Card (hidden when blank) */}
                  {hasAchievement && (
                    <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-4 min-w-0">
                        {hasAchievementImg && project.achievementImageUrl ? (
                          <img
                            src={project.achievementImageUrl.trim()}
                            alt={project.achievementLabel?.trim() || 'Recognition'}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => setAchievementImgFailed(true)}
                            className="h-14 w-14 shrink-0 rounded-lg border border-[var(--border)] object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                            <Award className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                            Milestone &amp; Recognition
                          </p>
                          <p className="mt-0.5 text-base font-semibold tracking-tight text-[var(--ink)]">
                            {project.achievementLabel?.trim()}
                          </p>
                        </div>
                      </div>

                      {hasAchievementUrl && project.achievementUrl && (
                        <a
                          href={project.achievementUrl.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                        >
                          <span>View Link</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </section>

              {/* Project Documents & PDFs from Drive (up to 4 cards, opens in new tab) */}
              {validDocuments.length > 0 && (
                <section
                  id="documents"
                  className="scroll-mt-24 border-b border-[var(--border)] pb-12"
                >
                  <p className="font-mono text-xs tabular-nums text-[var(--accent)]">
                    06 · Documents &amp; PDFs
                  </p>
                  <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)]">
                    Supporting Presentations, Reports &amp; Specs
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Each PDF opens directly in a new tab for fast, reliable reading across desktop
                    and mobile.
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {validDocuments.map((docItem, idx) => (
                      <div
                        key={`${docItem.url}-${idx}`}
                        className="flex flex-col justify-between gap-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)]"
                      >
                        <div className="flex items-start gap-3.5">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                            <FileText className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                              PDF · {docItem.type}
                            </p>
                            <h3 className="mt-1 text-base font-semibold leading-snug text-[var(--ink)]">
                              {docItem.title}
                            </h3>
                            {docItem.caption && (
                              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                                {docItem.caption}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="border-t border-[var(--border)] pt-3.5">
                          <a
                            href={docItem.url.trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                          >
                            <span>Open PDF</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section id="learning" className="scroll-mt-24">
                <p className="font-mono text-xs tabular-nums text-[var(--accent)]">
                  {learningSectionNumber} · Learning
                </p>
                <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)]">
                  Lessons Learned &amp; Next Steps
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-[1.75] text-[var(--ink-secondary)]">
                  {project.learning}
                </p>
              </section>

              {/* High-Intent Closing Call-to-Action Card */}
              {hasCta && project.ctaLabel && project.ctaUrl && (
                <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 sm:p-8">
                  <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div className="max-w-xl">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
                        Next Step
                      </p>
                      <h2 className="font-editorial mt-1.5 text-2xl font-medium tracking-tight text-[var(--ink)]">
                        Interested in collaborating around {project.title}?
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        Open to conversations with NGOs, product teams, partners, and collaborators.
                      </p>
                    </div>
                    <ProjectActionButton label={project.ctaLabel.trim()} url={project.ctaUrl} />
                  </div>
                </section>
              )}

              {relatedEntries.length > 0 && (
                <div className="border-t border-[var(--border)] pt-12">
                  <h2 className="font-editorial text-xl font-medium tracking-tight text-[var(--ink)]">
                    Related Journal Notes
                  </h2>
                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {relatedEntries.map((entry) => (
                      <Link
                        key={entry.slug}
                        to={`/journal/${entry.slug}`}
                        className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)]"
                      >
                        <p className="text-xs text-[var(--ink-muted)]">
                          {entry.subtype} ·{' '}
                          <span className="font-mono tabular-nums">{entry.date}</span>
                        </p>
                        <p className="mt-2 flex items-center justify-between gap-2 text-base font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                          <span>{entry.title}</span>
                          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {relatedProjects.length > 0 && (
            <div className="mt-20 border-t border-[var(--border)] pt-14">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">Continue Exploring</p>
                  <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[var(--ink)]">
                    Related Projects
                  </h2>
                </div>
                <Link
                  to="/work"
                  className="text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
                >
                  View All Work
                </Link>
              </div>
              <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-2 lg:gap-12">
                {relatedProjects.map((rel) => (
                  <ProjectCard key={rel.slug} project={rel} />
                ))}
              </div>
            </div>
          )}
        </div>
      </article>
    </MainLayout>
  );
}

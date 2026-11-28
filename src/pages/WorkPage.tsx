import { useState } from 'react';
import { MainLayout } from '../layouts/MainLayout';
import { PROJECT_CATEGORIES, type ProjectCategory } from '../content/projects';
import { ProjectCard } from '../components/ProjectCard';
import { Reveal } from '../components/Reveal';
import { useSiteData } from '../context/SiteDataContext';

export function WorkPage() {
  const { siteSettings, projects } = useSiteData();
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProjectCategory>('All');

  const visibleProjects = projects.filter((p) => p.visibilityStatus !== 'hidden');
  const filteredProjects =
    selectedCategory === 'All'
      ? visibleProjects
      : visibleProjects.filter((p) => p.category === selectedCategory);

  const showFeaturedSpread = selectedCategory === 'All' && filteredProjects.length > 0;
  const leadProject = showFeaturedSpread ? filteredProjects[0] : null;
  const gridProjects = showFeaturedSpread ? filteredProjects.slice(1) : filteredProjects;

  return (
    <MainLayout
      title={`Work — ${siteSettings.ownerName}`}
      description="Case studies across digital projects, products and ventures, and community initiatives by Manish Kumar Kashyap."
    >
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <p className="text-xs font-medium text-[var(--ink-muted)]">Work &amp; Case Studies</p>
          <h1 className="font-editorial mt-3 max-w-3xl text-4xl font-medium tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
            Projects, ventures, and community work.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
            Every entry follows the same honest structure—the problem, my actual role,
            implementation choices, verified outcomes, and what I learned.
          </p>

          <div
            className="no-scrollbar -mx-5 mt-9 flex flex-nowrap items-center gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0"
            role="group"
            aria-label="Filter projects by category"
          >
            {PROJECT_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  aria-pressed={active}
                  className={`min-h-10 rounded-lg border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          {filteredProjects.length > 0 ? (
            <div className="space-y-14">
              {leadProject && (
                <Reveal>
                  <ProjectCard project={leadProject} featured index={0} />
                </Reveal>
              )}

              {gridProjects.length > 0 && (
                <Reveal delay={0.04}>
                  <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:gap-12">
                    {gridProjects.map((project, idx) => (
                      <ProjectCard
                        key={project.slug}
                        project={project}
                        index={showFeaturedSpread ? idx + 1 : idx}
                      />
                    ))}
                  </div>
                </Reveal>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center">
              <h2 className="font-editorial text-2xl font-medium tracking-tight text-[var(--ink)]">
                No published entries in {selectedCategory} yet.
              </h2>
              <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
                Rather than inventing filler projects, this category remains empty until a genuine
                case study is ready to share.
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="mt-6 inline-flex min-h-10 items-center rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                Show All Projects
              </button>
            </div>
          )}
        </div>
      </section>
    </MainLayout>
  );
}

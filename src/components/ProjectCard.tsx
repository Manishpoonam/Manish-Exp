import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { LiveProject } from '../context/SiteDataContext';
import { EditorialVisual } from './EditorialVisual';

interface ProjectCardProps {
  project: LiveProject;
  featured?: boolean;
  index?: number;
}

export function ProjectCard({ project, featured = false, index }: ProjectCardProps) {
  const indexLabel = typeof index === 'number' ? String(index + 1).padStart(2, '0') : null;
  const stackPreview = (project.implementation?.stack || []).slice(0, 4).join(' · ');

  if (featured) {
    return (
      <article className="group grid grid-cols-1 gap-8 border-t border-[var(--border)] pt-8 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="lg:col-span-7">
          <Link
            to={`/work/${project.slug}`}
            className="block overflow-hidden rounded-xl focus-visible:outline-none"
          >
            <div className="transition-transform duration-500 ease-out group-hover:scale-[1.015]">
              <EditorialVisual
                variant="project"
                tone={project.visual.tone}
                title={project.title}
                alt={project.visualAlt}
                caption={project.visual.caption}
                badgeLabel={project.visual.aspectLabel}
                imageUrl={project.imageUrl}
                hideTitle
                className="min-h-[260px] sm:min-h-[340px] max-h-[420px]"
              />
            </div>
          </Link>
        </div>

        <div className="lg:col-span-5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
            {indexLabel && (
              <span className="font-mono tabular-nums text-[var(--accent)]">{indexLabel}</span>
            )}
            {indexLabel && <span aria-hidden="true">/</span>}
            <span className="font-medium text-[var(--ink)]">{project.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{project.period}</span>
            {project.status === 'draft' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[var(--warning)]">{project.statusNote}</span>
              </>
            )}
          </div>

          <h3 className="font-editorial mt-3 text-2xl font-medium tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
            <Link
              to={`/work/${project.slug}`}
              className="transition-colors hover:text-[var(--accent)]"
            >
              {project.title}
            </Link>
          </h3>

          <p className="mt-3.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
            {project.shortDescription}
          </p>

          <div className="mt-6 space-y-2 border-t border-[var(--border)] pt-5 text-xs">
            <p className="text-[var(--ink-secondary)]">
              <span className="font-medium text-[var(--ink)]">Role:</span> {project.role}
            </p>
            {stackPreview && (
              <p className="text-[var(--ink-muted)]">
                <span className="font-medium text-[var(--ink)]">Stack:</span> {stackPreview}
              </p>
            )}
          </div>

          <div className="mt-6">
            <Link
              to={`/work/${project.slug}`}
              className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
            >
              <span>Read Case Study</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col justify-between border-t border-[var(--border)] pt-7">
      <div>
        <Link
          to={`/work/${project.slug}`}
          className="block overflow-hidden rounded-xl focus-visible:outline-none"
        >
          <div className="transition-transform duration-500 ease-out group-hover:scale-[1.015]">
            <EditorialVisual
              variant="project"
              tone={project.visual.tone}
              title={project.title}
              alt={project.visualAlt}
              caption={project.visual.caption}
              badgeLabel={project.visual.aspectLabel}
              imageUrl={project.imageUrl}
              hideTitle
              className="min-h-[220px] max-h-[260px]"
            />
          </div>
        </Link>

        <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-muted)]">
          {indexLabel && (
            <span className="font-mono tabular-nums text-[var(--accent)]">{indexLabel}</span>
          )}
          {indexLabel && <span aria-hidden="true">/</span>}
          <span className="font-medium text-[var(--ink)]">{project.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{project.period}</span>
          {project.status === 'draft' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[var(--warning)]">{project.statusNote}</span>
            </>
          )}
        </div>

        <h3 className="font-editorial mt-2.5 text-xl font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-2xl">
          <Link
            to={`/work/${project.slug}`}
            className="transition-colors hover:text-[var(--accent)]"
          >
            {project.title}
          </Link>
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {project.shortDescription}
        </p>

        <div className="mt-4 space-y-1.5 text-xs">
          <p className="text-[var(--ink-secondary)]">
            <span className="font-medium text-[var(--ink)]">Role:</span> {project.role}
          </p>
          {stackPreview && <p className="text-[var(--ink-muted)]">{stackPreview}</p>}
        </div>
      </div>

      <div className="mt-6 pt-2">
        <Link
          to={`/work/${project.slug}`}
          className="inline-flex min-h-9 items-center gap-2 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
        >
          <span>View Case Study</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}

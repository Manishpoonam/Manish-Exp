import { Link } from 'react-router-dom';
import { ArrowRight, Maximize2 } from 'lucide-react';
import type { LiveJournalEntry } from '../context/SiteDataContext';
import { EditorialVisual } from './EditorialVisual';

interface JournalCardProps {
  entry: LiveJournalEntry;
  onInspectCreative?: (entry: LiveJournalEntry) => void;
}

export function JournalCard({ entry, onInspectCreative }: JournalCardProps) {
  if (entry.formatGroup === 'Creative Work') {
    return (
      <article className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)]">
        <div>
          <div className="relative overflow-hidden rounded-lg">
            <EditorialVisual
              variant="sketch-study"
              title={entry.title}
              caption={entry.visual?.caption}
              badgeLabel={entry.subtype}
              imageUrl={entry.imageUrl}
              hideTitle
              className="min-h-[210px] max-h-[250px]"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-muted)]">
            <span className="font-medium text-[var(--ink)]">{entry.subtype}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{entry.date}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.readTimeOrMedium}</span>
          </div>

          <h3 className="font-editorial mt-2 text-lg font-medium leading-snug tracking-tight text-[var(--ink)]">
            <Link
              to={`/journal/${entry.slug}`}
              className="transition-colors hover:text-[var(--accent)]"
            >
              {entry.title}
            </Link>
          </h3>

          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {entry.excerpt}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 border-t border-[var(--border)] pt-4">
          <Link
            to={`/journal/${entry.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
          >
            <span>Open Study</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>

          {onInspectCreative && (
            <button
              type="button"
              onClick={() => onInspectCreative(entry)}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Inspect</span>
            </button>
          )}
        </div>
      </article>
    );
  }

  if (entry.formatGroup === 'Notes & Updates') {
    return (
      <article className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-6 transition-colors hover:border-[var(--border-strong)]">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[var(--accent)]">{entry.subtype}</span>
            <span className="font-mono tabular-nums text-[var(--ink-muted)]">{entry.date}</span>
          </div>

          <h3 className="font-editorial mt-3 text-lg font-medium leading-snug tracking-tight text-[var(--ink)]">
            <Link
              to={`/journal/${entry.slug}`}
              className="transition-colors hover:text-[var(--accent)]"
            >
              {entry.title}
            </Link>
          </h3>

          <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {entry.excerpt}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs">
          <span className="text-[var(--ink-muted)]">{entry.readTimeOrMedium}</span>
          <Link
            to={`/journal/${entry.slug}`}
            className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
          >
            <span>Read Note</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--border-strong)]">
      <div>
        {entry.imageUrl && (
          <Link to={`/journal/${entry.slug}`} className="mb-4 block overflow-hidden rounded-lg">
            <EditorialVisual
              variant="editorial-frame"
              title={entry.title}
              imageUrl={entry.imageUrl}
              hideTitle
              className="h-44"
            />
          </Link>
        )}

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-muted)]">
          <span className="font-medium text-[var(--ink)]">{entry.subtype}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{entry.date}</span>
          <span aria-hidden="true">·</span>
          <span>{entry.readTimeOrMedium}</span>
          {entry.status === 'draft' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--ink-muted)]">In progress</span>
            </>
          )}
        </div>

        <h3 className="font-editorial mt-3 text-xl font-medium leading-snug tracking-[-0.02em] text-[var(--ink)]">
          <Link
            to={`/journal/${entry.slug}`}
            className="transition-colors hover:text-[var(--accent)]"
          >
            {entry.title}
          </Link>
        </h3>

        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">{entry.excerpt}</p>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4">
        <span className="text-xs text-[var(--ink-muted)]">
          {entry.tags.slice(0, 2).join(' · ')}
        </span>
        <Link
          to={`/journal/${entry.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
        >
          <span>Read Entry</span>
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}

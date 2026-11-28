import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { LiveJournalEntry } from '../context/SiteDataContext';
import { EditorialVisual } from './EditorialVisual';

interface LightboxModalProps {
  entry: LiveJournalEntry | null;
  onClose: () => void;
}

export function LightboxModal({ entry, onClose }: LightboxModalProps) {
  useEffect(() => {
    if (!entry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, onClose]);

  if (!entry) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--ink)] shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-[var(--ink-muted)]">
              {entry.subtype} · {entry.date} · {entry.readTimeOrMedium}
            </p>
            <h2
              id="lightbox-title"
              className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--ink)]"
            >
              {entry.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close artwork viewer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6">
          <EditorialVisual
            variant={entry.visual?.kind === 'sketch-study' ? 'sketch-study' : 'editorial-frame'}
            tone={entry.visual?.tone || (entry.subtype === 'Mountain Hike' ? 'forest' : 'ivory')}
            title={entry.title}
            caption={entry.visual?.caption}
            badgeLabel={entry.readTimeOrMedium}
            imageUrl={entry.imageUrl || entry.defaultImageUrl}
            hideTitle
            className="min-h-[320px] max-h-[520px]"
          />
        </div>

        <div className="mt-5 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {entry.body.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

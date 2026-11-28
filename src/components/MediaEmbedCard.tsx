import { useState } from 'react';
import { ExternalLink, Play, Image as ImageIcon } from 'lucide-react';
import type { ExternalMediaHighlight } from '../content/journal';

interface MediaEmbedCardProps {
  item: ExternalMediaHighlight;
}

export function MediaEmbedCard({ item }: MediaEmbedCardProps) {
  const [embedLoaded, setEmbedLoaded] = useState(false);

  return (
    <article className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--border-strong)]">
      <div>
        <div className="flex items-center justify-between gap-2 font-mono text-xs text-[var(--ink-muted)]">
          <span className="font-sans font-medium text-[var(--ink)]">{item.platform}</span>
          <span>{item.date}</span>
        </div>

        <h3 className="mt-2.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
          {item.title}
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {item.description}
        </p>

        {/* Click-to-load lightweight preview box */}
        <div className="mt-5 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--bg)]">
          {embedLoaded && item.platform === 'YouTube' && item.youtubeEmbedId ? (
            <div className="aspect-video w-full">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${item.youtubeEmbedId}?autoplay=1`}
                title={item.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-5 py-8 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                {item.platform === 'YouTube' ? (
                  <Play className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              {item.isPlaceholder ? (
                <p className="mt-3 max-w-xs text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Awaiting verified {item.platform} permalink — ready to connect from the Admin
                  Panel. External embeds load only on explicit click.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setEmbedLoaded(true)}
                  className="mt-4 inline-flex min-h-9 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                >
                  Load {item.platform} Preview
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs">
        <span className="text-[var(--ink-muted)]">
          {item.isPlaceholder ? 'Manual Curation Ready' : 'Direct Platform Attribution'}
        </span>
        {!item.isPlaceholder ? (
          <a
            href={item.platformUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
          >
            <span>Open on {item.platform}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="font-mono text-[var(--ink-muted)]">Link pending</span>
        )}
      </div>
    </article>
  );
}

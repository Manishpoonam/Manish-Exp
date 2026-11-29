import { useEffect, useState } from 'react';
import { ArrowUpRight, ExternalLink, Play, Video } from 'lucide-react';
import { detectPlatformLabel, isSafeExternalHttpUrl, parseDemoVideoUrl } from '../lib/mediaUtils';

interface ProjectDemoVideoProps {
  demoUrl?: string;
  secondaryUrl?: string;
  projectTitle: string;
}

export function ProjectDemoVideo({
  demoUrl,
  secondaryUrl,
  projectTitle,
}: ProjectDemoVideoProps) {
  const parsed = parseDemoVideoUrl(demoUrl);
  const [playing, setPlaying] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);

  // Reset player state if navigating between case studies
  useEffect(() => {
    setPlaying(false);
    setThumbFailed(false);
  }, [demoUrl]);

  if (!parsed) return null;

  const hasSecondary = isSafeExternalHttpUrl(secondaryUrl);
  const secondaryInfo = hasSecondary && secondaryUrl ? detectPlatformLabel(secondaryUrl.trim()) : null;

  const isEmbeddable =
    (parsed.embedType === 'youtube' || parsed.embedType === 'vimeo') && Boolean(parsed.embedUrl);

  return (
    <div className="space-y-3">
      {isEmbeddable ? (
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          {playing && parsed.embedUrl ? (
            <div className="relative aspect-video w-full bg-black">
              <iframe
                src={parsed.embedUrl}
                title={`${projectTitle} — Demo video on ${parsed.platform}`}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`Play ${projectTitle} demo video from ${parsed.platform}`}
              className="group relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden bg-[#161816] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {parsed.thumbnailUrl && !thumbFailed ? (
                <img
                  src={parsed.thumbnailUrl}
                  alt={`${projectTitle} demo video preview`}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setThumbFailed(true)}
                  className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-500 ease-out group-hover:scale-[1.02] group-hover:opacity-90"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-[#1f2c24] via-[#171917] to-[#26231e]"
                />
              )}

              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/25"
              />

              <div className="relative z-10 flex flex-col items-center px-6 text-center">
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-[var(--accent)]/95 text-white shadow-xl transition-transform duration-300 group-hover:scale-105 group-hover:bg-[var(--accent-hover)]">
                  <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
                </span>
                <p className="font-editorial mt-4 text-xl font-medium tracking-tight text-white sm:text-2xl">
                  Watch Product Walkthrough
                </p>
                <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-white/80">
                  {parsed.platform} · Click to load video
                </p>
              </div>
            </button>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-2">
              <Video className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>
                {playing
                  ? `Playing embedded ${parsed.platform} walkthrough`
                  : `Click to play — loads ${parsed.platform} only on demand`}
              </span>
            </span>
            <a
              href={parsed.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
            >
              <span>Open on {parsed.platform}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : (
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
              <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                External Demo · {parsed.platform}
              </p>
              <h3 className="font-editorial mt-1 text-xl font-medium tracking-tight text-[var(--ink)]">
                Product Walkthrough on {parsed.platform}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {parsed.mayRequireLogin
                  ? `Opens the original demo post on ${parsed.platform} in a new tab (some platforms may ask you to sign in).`
                  : `Opens the demo video on ${parsed.platform} in a new tab.`}
              </p>
            </div>
          </div>

          <a
            href={parsed.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
          >
            <span>Watch demo on {parsed.platform}</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      )}

      {hasSecondary && secondaryUrl && secondaryInfo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
          <span>
            Also shared as a reference post on{' '}
            <strong className="font-medium text-[var(--ink)]">{secondaryInfo.platform}</strong>
          </span>
          <a
            href={secondaryUrl.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
          >
            <span>View {secondaryInfo.platform} post</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}

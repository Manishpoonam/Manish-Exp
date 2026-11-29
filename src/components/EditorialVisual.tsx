import { useEffect, useState } from 'react';
import { useResolvedMediaUrl } from '../lib/mediaStore';

interface EditorialVisualProps {
  variant: 'portrait-placeholder' | 'project' | 'sketch-study' | 'editorial-frame';
  tone?: 'forest' | 'terracotta' | 'sage' | 'charcoal' | 'ivory';
  title: string;
  alt?: string;
  caption?: string;
  badgeLabel?: string;
  imageUrl?: string;
  priority?: boolean;
  hideTitle?: boolean;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const TONE_STYLES = {
  forest: {
    bg: 'bg-[var(--tone-forest-bg)]',
    accent: 'var(--tone-forest-accent)',
    isDark: false,
  },
  sage: {
    bg: 'bg-[var(--tone-sage-bg)]',
    accent: 'var(--tone-sage-accent)',
    isDark: false,
  },
  terracotta: {
    bg: 'bg-[var(--tone-terracotta-bg)]',
    accent: 'var(--tone-terracotta-accent)',
    isDark: false,
  },
  ivory: {
    bg: 'bg-[var(--tone-ivory-bg)]',
    accent: 'var(--tone-ivory-accent)',
    isDark: false,
  },
  charcoal: {
    bg: 'bg-[#171717]',
    accent: '#8FA8E8',
    isDark: true,
  },
};

function ArchitecturalMotif({
  tone,
  accentColor,
}: {
  tone: 'forest' | 'terracotta' | 'sage' | 'charcoal' | 'ivory';
  accentColor: string;
}) {
  if (tone === 'forest') {
    return (
      <svg
        viewBox="0 0 360 190"
        className="h-full w-full max-h-[180px]"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="24"
          y="20"
          width="312"
          height="150"
          rx="6"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line x1="24" y1="54" x2="336" y2="54" stroke="currentColor" strokeOpacity="0.12" />
        <line x1="138" y1="54" x2="138" y2="170" stroke="currentColor" strokeOpacity="0.12" />
        <rect
          x="42"
          y="72"
          width="78"
          height="10"
          rx="2"
          fill={accentColor}
          fillOpacity="0.35"
        />
        <rect
          x="42"
          y="92"
          width="58"
          height="6"
          rx="2"
          fill="currentColor"
          fillOpacity="0.15"
        />
        <rect
          x="42"
          y="106"
          width="68"
          height="6"
          rx="2"
          fill="currentColor"
          fillOpacity="0.1"
        />
        <rect
          x="158"
          y="72"
          width="156"
          height="78"
          rx="4"
          stroke={accentColor}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <path
          d="M178 130 L214 98 L244 118 L286 86"
          stroke={accentColor}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (tone === 'terracotta') {
    return (
      <svg
        viewBox="0 0 360 190"
        className="h-full w-full max-h-[180px]"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="180"
          cy="95"
          r="66"
          stroke={accentColor}
          strokeOpacity="0.38"
          strokeWidth="1.2"
        />
        <circle
          cx="180"
          cy="95"
          r="42"
          stroke="currentColor"
          strokeOpacity="0.15"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <path
          d="M148 118 C148 82, 174 58, 212 52 C202 82, 184 106, 148 118 Z"
          stroke={accentColor}
          strokeWidth="1.5"
        />
        <line x1="60" y1="95" x2="104" y2="95" stroke="currentColor" strokeOpacity="0.16" />
        <line x1="256" y1="95" x2="300" y2="95" stroke="currentColor" strokeOpacity="0.16" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 360 190"
      className="h-full w-full max-h-[180px]"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="136" cy="95" r="46" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.2" />
      <circle cx="180" cy="95" r="46" stroke={accentColor} strokeOpacity="0.5" strokeWidth="1.3" />
      <circle cx="224" cy="95" r="46" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.2" />
      <line x1="56" y1="154" x2="304" y2="154" stroke="currentColor" strokeOpacity="0.14" />
    </svg>
  );
}

export function EditorialVisual({
  variant,
  tone = 'sage',
  title,
  alt,
  caption,
  badgeLabel,
  imageUrl,
  priority = false,
  hideTitle = false,
  className = '',
}: EditorialVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedImageUrl = useResolvedMediaUrl(imageUrl);
  const hasRawImage = Boolean(imageUrl && imageUrl.trim().length > 0);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const showImage = Boolean(hasRawImage && !imgFailed);

  // Flex-column container guarantees captions are never clipped inside fixed-height frames
  if (showImage) {
    return (
      <figure
        className={`relative flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] ${className}`}
      >
        <div className="min-h-0 flex-1 overflow-hidden">
          {resolvedImageUrl ? (
            <img
              src={resolvedImageUrl}
              alt={alt?.trim() || title}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out"
            />
          ) : (
            <div className="h-full w-full animate-pulse bg-[var(--surface-subtle)]" />
          )}
        </div>
        {caption && (
          <figcaption className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  // Refined Editorial Monogram Portrait Card (no dashed wireframe or admin instructions)
  if (variant === 'portrait-placeholder') {
    const initials = getInitials(title);
    return (
      <div
        className={`relative flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-9 ${className}`}
        role="img"
        aria-label={`Editorial portrait monogram for ${title}`}
      >
        <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span className="font-medium text-[var(--ink-secondary)]">Portrait Monograph</span>
          <span className="font-mono tabular-nums text-[11px]">2026</span>
        </div>

        <div className="relative my-6 flex flex-1 flex-col items-center justify-center">
          <svg
            viewBox="0 0 260 260"
            className="pointer-events-none absolute inset-0 m-auto h-56 w-56 text-[var(--border-strong)]"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="130" cy="130" r="112" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
            <circle
              cx="130"
              cy="130"
              r="84"
              stroke="var(--accent)"
              strokeOpacity="0.28"
              strokeWidth="1"
            />
            <line x1="18" y1="130" x2="242" y2="130" stroke="currentColor" strokeOpacity="0.3" />
            <line x1="130" y1="18" x2="130" y2="242" stroke="currentColor" strokeOpacity="0.3" />
          </svg>
          <span className="font-editorial relative text-6xl font-medium tracking-tight text-[var(--ink)] sm:text-7xl">
            {initials}
          </span>
          <span className="relative mt-3 text-xs font-medium text-[var(--ink-secondary)]">
            {title}
          </span>
        </div>

        <div className="border-t border-[var(--border)] pt-4 text-xs leading-relaxed text-[var(--ink-muted)]">
          {caption || 'Personal digital headquarters — projects, writing, and visual studies.'}
        </div>
      </div>
    );
  }

  if (variant === 'sketch-study') {
    return (
      <div
        className={`relative flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--tone-ivory-bg)] p-5 sm:p-6 ${className}`}
      >
        <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span className="font-medium text-[var(--ink-secondary)]">
            {badgeLabel || 'Sketchbook Study'}
          </span>
          <span className="font-mono text-[11px]">Ink &amp; Paper</span>
        </div>

        <div className="my-4 flex flex-1 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)]/80 p-5">
          <svg
            viewBox="0 0 240 150"
            className="h-28 w-full max-w-[210px] text-[var(--ink)]"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="16"
              y="14"
              width="208"
              height="122"
              rx="4"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="1"
            />
            <path
              d="M65 112 C65 72, 95 45, 130 38 C122 68, 105 94, 65 112 Z"
              stroke="var(--accent)"
              strokeWidth="1.4"
            />
            <path
              d="M65 112 C95 88, 118 68, 154 44"
              stroke="currentColor"
              strokeOpacity="0.55"
              strokeWidth="1.2"
            />
            <circle cx="168" cy="54" r="14" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
            <line
              x1="42"
              y1="112"
              x2="198"
              y2="112"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="1"
            />
          </svg>
        </div>

        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">{caption || title}</p>
      </div>
    );
  }

  const toneSpec = TONE_STYLES[tone];

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-xl border p-6 sm:p-7 ${
        toneSpec.isDark
          ? 'border-[#262623] text-[#F7F7F5]'
          : 'border-[var(--border)] text-[var(--ink)]'
      } ${toneSpec.bg} ${className}`}
    >
      <div
        className={`flex items-center justify-between gap-2 text-xs ${
          toneSpec.isDark ? 'text-[#A8A8A1]' : 'text-[var(--ink-muted)]'
        }`}
      >
        <span className="font-medium">{badgeLabel || 'Case Study'}</span>
      </div>

      <div className="my-4 flex flex-1 items-center justify-center">
        <ArchitecturalMotif tone={tone} accentColor={toneSpec.accent} />
      </div>

      {!hideTitle ? (
        <div className="border-t border-current/10 pt-3.5">
          <p
            className={`font-editorial text-lg font-medium leading-snug ${
              toneSpec.isDark ? 'text-[#F7F7F5]' : 'text-[var(--ink)]'
            }`}
          >
            {title}
          </p>
          {caption && (
            <p
              className={`mt-1 text-xs leading-relaxed ${
                toneSpec.isDark ? 'text-[#C4C4BE]' : 'text-[var(--ink-secondary)]'
              }`}
            >
              {caption}
            </p>
          )}
        </div>
      ) : caption ? (
        <p
          className={`border-t border-current/10 pt-3 text-xs leading-relaxed ${
            toneSpec.isDark ? 'text-[#C4C4BE]' : 'text-[var(--ink-secondary)]'
          }`}
        >
          {caption}
        </p>
      ) : null}
    </div>
  );
}

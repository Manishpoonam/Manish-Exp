import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { Bookmark } from 'lucide-react';
import {
  FOCAL_POINT_OBJECT_CLASS,
  normalizeBlogFocalPoint,
  type BlogFocalPoint,
} from '../../content/blog';
import { ResolvedImg } from '../ResolvedImg';

/** Deterministic integer hash so every slug produces a distinct geometric cover */
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

interface CoverPalette {
  lightFrom: string;
  lightVia: string;
  lightTo: string;
  darkFrom: string;
  darkVia: string;
  darkTo: string;
  stroke: string;
  accent: string;
}

function getCategoryPalette(category: string | undefined, seed: number): CoverPalette {
  const c = (category || '').toLowerCase();
  if (c.includes('product') || c.includes('design') || c.includes('ui') || c.includes('ux')) {
    return {
      lightFrom: '#F5EDE6',
      lightVia: '#EFE4DA',
      lightTo: '#E5D3C4',
      darkFrom: '#231A15',
      darkVia: '#1B1512',
      darkTo: '#2B1F18',
      stroke: '#C46D4E',
      accent: '#D97B59',
    };
  }
  if (c.includes('mountain') || c.includes('hik') || c.includes('trail') || c.includes('travel')) {
    return {
      lightFrom: '#E8F0EC',
      lightVia: '#DCE8E2',
      lightTo: '#CCDCD4',
      darkFrom: '#13201B',
      darkVia: '#111A16',
      darkTo: '#1A2D25',
      stroke: '#3D7A5E',
      accent: '#59A682',
    };
  }
  if (c.includes('community') || c.includes('impact') || c.includes('social')) {
    return {
      lightFrom: '#F3F0E6',
      lightVia: '#EAE4D5',
      lightTo: '#DFD6C2',
      darkFrom: '#211E15',
      darkVia: '#191712',
      darkTo: '#292418',
      stroke: '#B27C36',
      accent: '#D49A4A',
    };
  }
  if (c.includes('growth') || c.includes('life') || c.includes('book') || c.includes('note')) {
    return {
      lightFrom: '#EEEAF5',
      lightVia: '#E4DEF0',
      lightTo: '#D7CEE8',
      darkFrom: '#1C1826',
      darkVia: '#15131C',
      darkTo: '#231D30',
      stroke: '#6D5BD0',
      accent: '#8B7AE8',
    };
  }
  // Engineering / Web / Default — shift subtly by seed so sibling posts look unique
  if (seed % 2 === 1) {
    return {
      lightFrom: '#E7EEF8',
      lightVia: '#DAE5F5',
      lightTo: '#C9D9F0',
      darkFrom: '#121B2B',
      darkVia: '#101622',
      darkTo: '#18253B',
      stroke: '#2459D3',
      accent: '#5B8DEF',
    };
  }
  return {
    lightFrom: '#EAF0F6',
    lightVia: '#DEE8F2',
    lightTo: '#D0DFEE',
    darkFrom: '#131C26',
    darkVia: '#10171F',
    darkTo: '#1B2838',
    stroke: '#2E6BD9',
    accent: '#6395F2',
  };
}

/**
 * Ambient low-opacity gradient mesh + faint grain overlay behind the /blog masthead.
 * Drift animation automatically disables under prefers-reduced-motion.
 */
export function BlogHeaderBackdrop() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -top-12 -bottom-10 overflow-hidden"
    >
      {/* Primary cobalt editorial mesh blob */}
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                x: [0, 28, -16, 0],
                y: [0, -18, 14, 0],
                scale: [1, 1.06, 0.96, 1],
              }
        }
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -left-24 -top-16 h-[360px] w-[480px] rounded-full opacity-[0.13] blur-3xl dark:opacity-[0.16]"
        style={{
          background:
            'radial-gradient(circle at 40% 40%, var(--accent) 0%, transparent 72%)',
        }}
      />

      {/* Secondary warm architectural stone-terracotta mesh blob */}
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                x: [0, -24, 18, 0],
                y: [0, 16, -12, 0],
                scale: [1, 0.95, 1.05, 1],
              }
        }
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-12 top-2 h-[320px] w-[420px] rounded-full opacity-[0.12] blur-3xl dark:opacity-[0.14]"
        style={{
          background:
            'radial-gradient(circle at 60% 50%, var(--tone-terracotta-accent) 0%, transparent 72%)',
        }}
      />

      {/* Faint paper grain / noise texture via inline SVG turbulence */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.035] mix-blend-multiply dark:opacity-[0.05] dark:mix-blend-screen"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="blog-masthead-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#blog-masthead-grain)" />
      </svg>
    </div>
  );
}

interface GenerativeBentoCoverProps {
  slug: string;
  title: string;
  category?: string;
  imageUrl?: string;
  imageAlt?: string;
  focalPoint?: BlogFocalPoint;
  priority?: boolean;
  /** 'full' for text over bottom of image, 'top' for subtle top badge/bookmark legibility */
  scrim?: 'none' | 'top' | 'full';
  className?: string;
  viewTransitionName?: string;
}

/**
 * Full-bleed Bento cover: uses real image when present, otherwise generates a unique
 * gradient + architectural geometric composition per category & slug.
 */
export function GenerativeBentoCover({
  slug,
  title,
  category,
  imageUrl,
  imageAlt,
  focalPoint,
  priority = false,
  scrim = 'none',
  className = '',
  viewTransitionName,
}: GenerativeBentoCoverProps) {
  const shouldReduceMotion = useReducedMotion();
  const seed = useMemo(() => hashString(`${category || 'blog'}:${slug}`), [category, slug]);
  const palette = useMemo(() => getCategoryPalette(category, seed), [category, seed]);
  const motif = seed % 4;
  const cx = 360 + (seed % 160);
  const cy = 160 + ((seed >> 4) % 140);
  const angle = 115 + (seed % 50);

  const zoomClass = shouldReduceMotion
    ? ''
    : 'transition-transform duration-500 ease-out group-hover:scale-[1.045]';

  const hasImage = Boolean(imageUrl && imageUrl.trim());
  const objectPositionClass = FOCAL_POINT_OBJECT_CLASS[normalizeBlogFocalPoint(focalPoint)];

  return (
    <div
      className={`relative overflow-hidden bg-[var(--surface-subtle)] ${className}`}
      style={viewTransitionName ? { viewTransitionName } : undefined}
    >
      {hasImage ? (
        <ResolvedImg
          src={imageUrl}
          alt={imageAlt?.trim() || title}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover ${objectPositionClass} ${zoomClass}`}
        />
      ) : (
        <div aria-hidden="true" className={`absolute inset-0 h-full w-full ${zoomClass}`}>
          {/* Light mode gradient base */}
          <div
            className="absolute inset-0 dark:hidden"
            style={{
              background: `linear-gradient(${angle}deg, ${palette.lightFrom} 0%, ${palette.lightVia} 52%, ${palette.lightTo} 100%)`,
            }}
          />
          {/* Dark mode gradient base */}
          <div
            className="absolute inset-0 hidden dark:block"
            style={{
              background: `linear-gradient(${angle}deg, ${palette.darkFrom} 0%, ${palette.darkVia} 52%, ${palette.darkTo} 100%)`,
            }}
          />

          {/* Soft focal radial bloom */}
          <div
            className="absolute inset-0 opacity-35 dark:opacity-40"
            style={{
              background: `radial-gradient(circle at ${Math.round((cx / 640) * 100)}% ${Math.round(
                (cy / 480) * 100
              )}%, ${palette.accent} 0%, transparent 62%)`,
            }}
          />

          {/* Unique architectural geometric pattern per slug */}
          <svg
            viewBox="0 0 640 480"
            preserveAspectRatio="xMidYMid slice"
            className="relative h-full w-full"
            fill="none"
          >
            {/* Subtle structural hairline grid */}
            <path
              d="M0 120 H640 M0 240 H640 M0 360 H640 M160 0 V480 M320 0 V480 M480 0 V480"
              stroke={palette.stroke}
              strokeOpacity="0.1"
              strokeWidth="1"
            />

            {motif === 0 && (
              <>
                <circle cx={cx} cy={cy} r="205" stroke={palette.stroke} strokeOpacity="0.24" strokeWidth="1.5" />
                <circle cx={cx} cy={cy} r="142" stroke={palette.stroke} strokeOpacity="0.36" strokeWidth="1.5" strokeDasharray="6 8" />
                <circle cx={cx} cy={cy} r="78" fill={palette.accent} fillOpacity="0.2" />
                <path
                  d={`M48 ${420 - (seed % 60)} Q220 ${250 - (seed % 40)} 360 320 T620 190`}
                  stroke={palette.stroke}
                  strokeOpacity="0.55"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <rect
                  x="56"
                  y="68"
                  width="188"
                  height="120"
                  rx="14"
                  stroke={palette.stroke}
                  strokeOpacity="0.25"
                  strokeWidth="1.5"
                />
              </>
            )}

            {motif === 1 && (
              <>
                <rect
                  x="64"
                  y="52"
                  width="310"
                  height="376"
                  rx="18"
                  fill={palette.accent}
                  fillOpacity="0.08"
                  stroke={palette.stroke}
                  strokeOpacity="0.28"
                  strokeWidth="1.5"
                />
                <rect
                  x="276"
                  y="98"
                  width="292"
                  height="284"
                  rx="18"
                  stroke={palette.stroke}
                  strokeOpacity="0.34"
                  strokeWidth="1.5"
                />
                <circle cx="422" cy="240" r="88" fill={palette.accent} fillOpacity="0.22" />
                <circle cx="422" cy="240" r="42" stroke={palette.stroke} strokeOpacity="0.6" strokeWidth="2" />
                <path
                  d="M64 188 H568 M276 52 V428"
                  stroke={palette.stroke}
                  strokeOpacity="0.2"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />
              </>
            )}

            {motif === 2 && (
              <>
                <path
                  d="M-20 390 L150 200 L285 315 L430 140 L570 285 L660 215 L660 490 L-20 490 Z"
                  fill={palette.accent}
                  fillOpacity="0.16"
                />
                <path
                  d="M-20 430 L190 250 L325 360 L470 195 L660 365"
                  stroke={palette.stroke}
                  strokeOpacity="0.52"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="486" cy="116" r="56" fill={palette.accent} fillOpacity="0.24" />
                <circle cx="486" cy="116" r="86" stroke={palette.stroke} strokeOpacity="0.24" strokeWidth="1.5" />
              </>
            )}

            {motif === 3 && (
              <>
                <path
                  d="M40 440 L440 40 M140 440 L540 40 M240 440 L640 40 M-60 440 L340 40"
                  stroke={palette.stroke}
                  strokeOpacity="0.16"
                  strokeWidth="1.4"
                />
                <polygon
                  points="320,76 520,192 520,384 320,444 120,384 120,192"
                  fill={palette.accent}
                  fillOpacity="0.1"
                  stroke={palette.stroke}
                  strokeOpacity="0.34"
                  strokeWidth="1.5"
                />
                <circle cx="320" cy="248" r="108" stroke={palette.stroke} strokeOpacity="0.45" strokeWidth="1.8" />
                <circle cx="320" cy="248" r="36" fill={palette.accent} fillOpacity="0.34" />
              </>
            )}
          </svg>
        </div>
      )}

      {/* Measured contrast scrim when badges or text sit over the cover */}
      {scrim === 'full' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0C0E]/92 via-[#0B0C0E]/55 to-[#0B0C0E]/15"
        />
      )}
      {scrim === 'top' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 via-black/15 to-transparent"
        />
      )}
    </div>
  );
}

interface BentoInteractiveShellProps {
  children: React.ReactNode;
  className?: string;
  index?: number;
  maxTilt?: number;
}

/**
 * Interactive Bento tile wrapper with:
 * - Subtle 3D tilt (max 2 degrees, zero scale increase, perspective provided by grid wrapper)
 * - Subtle hover lift (-4px translateY) and shadow without overflowing its grid cell
 * - Cursor-follow additive spotlight glow
 * - Full transform reset on mouseleave and blur
 * - Automatically disables tilt and lift on touch devices and under prefers-reduced-motion
 */
export function BentoInteractiveShell({
  children,
  className = '',
  index = 0,
  maxTilt = 2,
}: BentoInteractiveShellProps) {
  const shouldReduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [hasFinePointer, setHasFinePointer] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setHasFinePointer(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const interactiveEnabled = !shouldReduceMotion && hasFinePointer;

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawLiftY = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);

  const rotateX = useSpring(rawRotateX, { stiffness: 280, damping: 26, mass: 0.45 });
  const rotateY = useSpring(rawRotateY, { stiffness: 280, damping: 26, mass: 0.45 });
  const liftY = useSpring(rawLiftY, { stiffness: 320, damping: 28, mass: 0.4 });

  const spotlightBg = useMotionTemplate`radial-gradient(380px circle at ${spotX}px ${spotY}px, color-mix(in srgb, var(--accent) 14%, transparent), transparent 70%)`;

  const resetInteraction = useCallback(() => {
    setHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawLiftY.set(0);
  }, [rawRotateX, rawRotateY, rawLiftY]);

  useEffect(() => {
    if (!interactiveEnabled) {
      resetInteraction();
    }
  }, [interactiveEnabled, resetInteraction]);

  const handleMouseEnter = useCallback(() => {
    if (!interactiveEnabled) return;
    setHovered(true);
    rawLiftY.set(-4);
  }, [interactiveEnabled, rawLiftY]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!interactiveEnabled || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      spotX.set(x);
      spotY.set(y);

      const normX = Math.max(-1, Math.min(1, (x / rect.width - 0.5) * 2));
      const normY = Math.max(-1, Math.min(1, (y / rect.height - 0.5) * 2));
      const capped = Math.min(maxTilt, 2);
      rawRotateY.set(normX * capped);
      rawRotateX.set(-normY * capped);
    },
    [interactiveEnabled, maxTilt, rawRotateX, rawRotateY, spotX, spotY]
  );

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLDivElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
        resetInteraction();
      }
    },
    [resetInteraction]
  );

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.42,
        delay: shouldReduceMotion ? 0 : Math.min(index * 0.06, 0.28),
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`min-w-0 ${className}`}
    >
      <motion.div
        ref={cardRef}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={resetInteraction}
        onPointerCancel={resetInteraction}
        onBlur={handleBlur}
        style={
          interactiveEnabled
            ? {
                y: liftY,
                rotateX,
                rotateY,
              }
            : undefined
        }
        className="group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-[border-color,box-shadow] duration-300 hover:border-[var(--border-strong)] hover:shadow-[0_14px_32px_-16px_rgba(0,0,0,0.16)] dark:hover:shadow-[0_16px_36px_-16px_rgba(0,0,0,0.62)]"
      >
        {/* Cursor-follow spotlight overlay (strictly additive glow, never hides text) */}
        {interactiveEnabled && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
            style={{
              background: spotlightBg,
              opacity: hovered ? 0.85 : 0,
            }}
          />
        )}
        {children}
      </motion.div>
    </motion.div>
  );
}

interface SpringBookmarkButtonProps {
  saved: boolean;
  title: string;
  onToggle: () => void;
  overlayTone?: 'dark' | 'surface';
}

/** Independent bookmark action button with spring fill animation */
export function SpringBookmarkButton({
  saved,
  title,
  onToggle,
  overlayTone = 'surface',
}: SpringBookmarkButtonProps) {
  const shouldReduceMotion = useReducedMotion();

  const toneClass =
    overlayTone === 'dark'
      ? 'border border-white/20 bg-black/45 text-white/90 backdrop-blur-md hover:bg-black/65 hover:text-white'
      : 'border border-[var(--border)] bg-[var(--bg)]/85 text-[var(--ink-secondary)] backdrop-blur-sm hover:border-[var(--border-strong)] hover:text-[var(--ink)]';

  return (
    <motion.button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.88 }}
      aria-label={saved ? `Remove ${title} from saved articles` : `Save ${title} to reading list`}
      aria-pressed={saved}
      title={saved ? 'Saved to reading list' : 'Save article'}
      className={`relative z-20 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${toneClass}`}
    >
      <motion.span
        key={saved ? 'saved' : 'unsaved'}
        initial={shouldReduceMotion ? false : { scale: saved ? 0.72 : 0.9 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 460, damping: 18 }}
        className="inline-flex items-center justify-center"
      >
        <Bookmark
          className={`h-4 w-4 transition-colors duration-200 ${
            saved
              ? overlayTone === 'dark'
                ? 'fill-[#6EA0FF] text-[#6EA0FF]'
                : 'fill-[var(--accent)] text-[var(--accent)]'
              : ''
          }`}
          aria-hidden="true"
        />
      </motion.span>
    </motion.button>
  );
}

/** Shimmer skeleton matching the Bento grid while initial data hydrates */
export function BlogBentoSkeleton() {
  return (
    <div aria-label="Loading blog articles" role="status" className="mt-8 space-y-5 lg:space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12 lg:gap-6">
        <div className="min-h-[420px] animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)] md:col-span-12 lg:col-span-7" />
        <div className="min-h-[420px] animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)] md:col-span-12 lg:col-span-5" />
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12 lg:gap-6">
        <div className="min-h-[190px] animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)] md:col-span-6" />
        <div className="min-h-[190px] animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)] md:col-span-6" />
      </div>
    </div>
  );
}

/** Editorial minimal SVG illustration for empty / no-match states */
export function BlogEmptyIllustration({ variant }: { variant: 'saved' | 'search' }) {
  return (
    <svg
      width="88"
      height="68"
      viewBox="0 0 88 68"
      fill="none"
      aria-hidden="true"
      className="mx-auto text-[var(--ink-muted)]"
    >
      <rect
        x="10"
        y="12"
        width="68"
        height="44"
        rx="10"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <line x1="44" y1="12" x2="44" y2="56" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" />
      {variant === 'saved' ? (
        <path
          d="M36 22 H52 V46 L44 40 L36 46 Z"
          stroke="var(--accent)"
          strokeWidth="1.8"
          strokeLinejoin="round"
          fill="var(--accent)"
          fillOpacity="0.14"
        />
      ) : (
        <>
          <circle
            cx="41"
            cy="32"
            r="9.5"
            stroke="var(--accent)"
            strokeWidth="1.8"
            fill="var(--accent)"
            fillOpacity="0.12"
          />
          <line
            x1="48"
            y1="39"
            x2="55"
            y2="46"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';

interface AnimatedCountUpProps {
  value: number;
  reducedMotion: boolean;
  className?: string;
}

/**
 * Smooth ease-out count-up when scrolling into view.
 * Instantly displays the final number when prefers-reduced-motion is enabled.
 */
export function AnimatedCountUp({
  value,
  reducedMotion,
  className = '',
}: AnimatedCountUpProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [displayValue, setDisplayValue] = useState<number>(reducedMotion ? value : 0);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(value);
      return;
    }
    if (!inView) return;

    let rafId = 0;
    const durationMs = 700;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * value));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, inView, reducedMotion]);

  return (
    <span ref={ref} className={className}>
      {reducedMotion ? value : displayValue}
    </span>
  );
}

interface ElevationProfileLineProps {
  reducedMotion: boolean;
}

/**
 * Self-drawing SVG elevation profile line (animates stroke-dashoffset on scroll-in).
 */
export function ElevationProfileLine({ reducedMotion }: ElevationProfileLineProps) {
  const ref = useRef<SVGSVGElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });

  const pathLengthPx = 190;

  return (
    <svg
      ref={ref}
      viewBox="0 0 132 34"
      fill="none"
      aria-hidden="true"
      className="h-7 w-28 shrink-0 text-[var(--accent)]"
    >
      {/* Subtle reference baseline */}
      <line
        x1="2"
        y1="30"
        x2="130"
        y2="30"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1"
        strokeDasharray="2 3"
      />
      {/* Faint elevation fill area */}
      <path
        d="M4 29 L22 24 L39 26 L58 14 L74 18 L94 6 L112 16 L128 11 L128 30 L4 30 Z"
        fill="currentColor"
        fillOpacity="0.09"
      />
      {/* Self-drawing ridge profile path via stroke-dashoffset */}
      <motion.path
        d="M4 29 L22 24 L39 26 L58 14 L74 18 L94 6 L112 16 L128 11"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={pathLengthPx}
        initial={reducedMotion ? false : { strokeDashoffset: pathLengthPx }}
        animate={
          reducedMotion || inView
            ? { strokeDashoffset: 0 }
            : { strokeDashoffset: pathLengthPx }
        }
        transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
      />
      {/* Summit peak dot */}
      <motion.circle
        cx="94"
        cy="6"
        r="2.6"
        fill="currentColor"
        initial={reducedMotion ? false : { scale: 0, opacity: 0 }}
        animate={
          reducedMotion || inView
            ? { scale: 1, opacity: 1 }
            : { scale: 0, opacity: 0 }
        }
        transition={{ duration: 0.35, delay: reducedMotion ? 0 : 0.72 }}
      />
    </svg>
  );
}

interface EmptyMountainIllustrationProps {
  reducedMotion: boolean;
}

/**
 * Calm mountain & summit flag illustration for the dashed empty-state card.
 */
export function EmptyMountainIllustration({ reducedMotion }: EmptyMountainIllustrationProps) {
  return (
    <div className="mx-auto flex h-24 w-36 items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 160 96" fill="none" className="h-full w-full text-[var(--ink)]">
        {/* Gently floating mist line */}
        <motion.path
          d="M22 26 C32 21, 46 21, 56 26"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.5"
          strokeLinecap="round"
          animate={reducedMotion ? undefined : { y: [-2, 3, -2] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M114 34 C124 29, 136 29, 144 34"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1.4"
          strokeLinecap="round"
          animate={reducedMotion ? undefined : { y: [3, -2, 3] }}
          transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Back mountain peak */}
        <path
          d="M16 84 L54 38 L86 76 L112 46 L146 84"
          stroke="currentColor"
          strokeOpacity="0.24"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Main central summit */}
        <path
          d="M36 84 L80 28 L124 84 Z"
          fill="var(--accent)"
          fillOpacity="0.08"
          stroke="currentColor"
          strokeOpacity="0.65"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Snowline accent */}
        <path
          d="M66 46 L74 51 L80 45 L86 51 L94 46"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Summit flag pole + subtly waving flag */}
        <line
          x1="80"
          y1="28"
          x2="80"
          y2="10"
          stroke="var(--accent)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <motion.path
          d="M80 11 L97 15.5 L80 20 Z"
          fill="var(--accent)"
          style={{ transformOrigin: '80px 15px' }}
          animate={reducedMotion ? undefined : { rotate: [-2.5, 2.5, -2.5] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Baseline */}
        <line
          x1="12"
          y1="84"
          x2="148"
          y2="84"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

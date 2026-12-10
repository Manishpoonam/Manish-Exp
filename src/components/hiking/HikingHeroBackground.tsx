import type { RefObject } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

interface HikingHeroBackgroundProps {
  heroRef: RefObject<HTMLElement | null>;
  reducedMotion: boolean;
}

/**
 * Subtle editorial topographic contour pattern + 3-layer parallax mountain ridge silhouette
 * + delicate floating mist/altitude markers behind the Hiking hero.
 */
export function HikingHeroBackground({ heroRef, reducedMotion }: HikingHeroBackgroundProps) {
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  // Parallax drifts (compositor-only translateY, disabled when prefers-reduced-motion)
  const contourY = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const ridgeFarY = useTransform(scrollYProgress, [0, 1], [0, -18]);
  const ridgeMidY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const ridgeNearY = useTransform(scrollYProgress, [0, 1], [0, -56]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Topographic contour lines pattern drifting subtly on scroll */}
      <motion.div
        style={reducedMotion ? undefined : { y: contourY }}
        className="absolute -inset-x-8 -top-12 -bottom-16 opacity-[0.06] dark:opacity-[0.09] will-change-transform"
      >
        <svg
          viewBox="0 0 1440 760"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full text-[var(--ink)]"
          fill="none"
        >
          {/* Left summit contour rings */}
          <path
            d="M-60 210 C80 120, 260 95, 410 175 C540 245, 620 190, 740 135 C890 65, 1080 90, 1230 185 C1330 248, 1410 215, 1510 175"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M-40 270 C110 185, 290 155, 435 230 C570 300, 665 250, 785 190 C930 120, 1110 150, 1255 240 C1355 302, 1435 270, 1520 235"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <path
            d="M-20 335 C135 255, 315 220, 465 295 C600 362, 705 315, 830 250 C970 178, 1140 210, 1285 300 C1380 358, 1455 328, 1520 298"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M0 405 C165 325, 345 295, 495 365 C635 430, 750 385, 875 320 C1015 248, 1175 280, 1315 365 C1405 420, 1475 390, 1530 365"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M110 140 C180 95, 295 92, 360 145 C415 190, 385 248, 305 262 C215 278, 115 248, 92 198 C78 168, 86 155, 110 140 Z"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <path
            d="M162 158 C210 128, 282 130, 322 162 C352 186, 336 220, 286 228 C230 238, 168 220, 152 190 C145 176, 149 166, 162 158 Z"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 5"
          />
          {/* Right peak contour rings */}
          <path
            d="M940 165 C1025 110, 1165 112, 1240 172 C1305 224, 1270 296, 1175 314 C1070 334, 950 298, 922 238 C905 202, 914 182, 940 165 Z"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <path
            d="M1002 188 C1058 152, 1148 156, 1196 194 C1232 224, 1212 268, 1154 278 C1088 290, 1014 268, 996 230 C986 210, 990 198, 1002 188 Z"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 5"
          />
          {/* Subtle lower elevation contours */}
          <path
            d="M-30 500 C180 430, 390 420, 560 475 C725 528, 880 465, 1060 420 C1210 382, 1345 418, 1490 465"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M-20 570 C210 505, 420 500, 600 548 C775 595, 935 535, 1110 492 C1255 456, 1375 492, 1500 532"
            stroke="currentColor"
            strokeWidth="0.9"
          />
        </svg>
      </motion.div>

      {/* Gentle floating decorative mist/altitude dots (max 6px movement, disabled on reduced motion) */}
      <motion.div
        animate={reducedMotion ? undefined : { y: [-3, 3, -3] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute right-[10%] top-[18%] hidden h-2 w-2 rounded-full bg-[var(--accent)]/25 sm:block"
      />
      <motion.div
        animate={reducedMotion ? undefined : { y: [4, -4, 4] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute right-[18%] top-[28%] hidden h-1.5 w-1.5 rounded-full bg-[var(--ink)]/20 md:block"
      />
      <motion.div
        animate={reducedMotion ? undefined : { y: [-4, 3, -4] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute right-[12%] top-[23%] hidden w-24 md:block"
      >
        <svg viewBox="0 0 120 26" fill="none" className="w-full text-[var(--ink)] opacity-[0.1]">
          <path
            d="M8 20 C22 10, 44 10, 56 17 C66 11, 86 12, 98 18 C104 18, 110 19, 114 21"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </motion.div>

      {/* Faint 3-layer mountain-ridge silhouette at the bottom of the hero */}
      <div className="absolute inset-x-0 bottom-0 h-36 sm:h-48 lg:h-56">
        {/* Far ridge */}
        <motion.svg
          style={reducedMotion ? undefined : { y: ridgeFarY }}
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-full w-full text-[var(--accent)] opacity-[0.045] dark:opacity-[0.08] will-change-transform"
          fill="currentColor"
        >
          <path d="M0 220 L0 148 L145 96 L280 132 L460 54 L635 118 L810 42 L995 112 L1175 62 L1320 116 L1440 84 L1440 220 Z" />
        </motion.svg>

        {/* Mid ridge */}
        <motion.svg
          style={reducedMotion ? undefined : { y: ridgeMidY }}
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[85%] w-full text-[var(--ink)] opacity-[0.04] dark:opacity-[0.075] will-change-transform"
          fill="currentColor"
        >
          <path d="M0 200 L0 136 L195 82 L365 138 L555 74 L745 128 L930 66 L1120 134 L1295 88 L1440 124 L1440 200 Z" />
        </motion.svg>

        {/* Near ridge */}
        <motion.svg
          style={reducedMotion ? undefined : { y: ridgeNearY }}
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[68%] w-full text-[var(--ink)] opacity-[0.055] dark:opacity-[0.095] will-change-transform"
          fill="currentColor"
        >
          <path d="M0 160 L0 118 L120 92 L290 128 L495 84 L690 126 L885 88 L1065 132 L1260 94 L1440 118 L1440 160 Z" />
        </motion.svg>
      </div>
    </div>
  );
}

import type { RefObject } from 'react';
import { Link } from 'react-router-dom';

export interface HeroSocialLink {
  label: string;
  href: string;
}

interface HeroLayerProps {
  heroImageSrc: string;
  heroImageAlt: string;
  logoText: string;
  ctaLabel?: string;
  ctaTo?: string;
  counterLabel?: string;
  socialLinks: HeroSocialLink[];
  heroWord?: string;
  prefersReducedMotion: boolean;
  heroImageRef: RefObject<HTMLImageElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
  heroWordRef: RefObject<HTMLHeadingElement | null>;
  chromeTopRef: RefObject<HTMLDivElement | null>;
  chromeBottomRef: RefObject<HTMLDivElement | null>;
  onImageLoad?: () => void;
}

export function HeroLayer({
  heroImageSrc,
  heroImageAlt,
  logoText,
  ctaLabel = 'Plan a trek',
  ctaTo = '/contact',
  counterLabel = '01 /04',
  socialLinks,
  heroWord = 'Hike.',
  prefersReducedMotion,
  heroImageRef,
  overlayRef,
  heroWordRef,
  chromeTopRef,
  chromeBottomRef,
  onImageLoad,
}: HeroLayerProps) {
  return (
    <div
      className={
        prefersReducedMotion
          ? 'hiking-stage-height relative w-full overflow-hidden bg-black text-white'
          : 'absolute inset-0 overflow-hidden bg-black text-white'
      }
    >
      {/* Layer 1: Full-bleed hero image with dark vignette */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          ref={heroImageRef}
          src={heroImageSrc}
          alt={heroImageAlt}
          width={1920}
          height={1080}
          fetchPriority="high"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={onImageLoad}
          className="h-full w-full object-cover object-center will-change-transform"
        />
        {/* Subtle cinematic dark vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0.52) 68%, rgba(0,0,0,0.82) 100%)',
          }}
        />
      </div>

      {/* Layer 2: Black gradient overlay (opacity 0 -> 1 on scroll) */}
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/85 via-black/95 to-black opacity-0 will-change-[opacity]"
      />

      {/* Layer 3: Centered Hero Word inside overflow-hidden mask wrapper */}
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-6">
        <div className="overflow-hidden py-2">
          <h1
            ref={heroWordRef}
            className="hiking-font-geometric select-none text-center font-extrabold leading-[0.95] tracking-[-0.04em] text-white will-change-transform text-[clamp(2.5rem,16vw,4.5rem)] sm:text-[clamp(3rem,9vw,7rem)]"
          >
            {heroWord}
          </h1>
        </div>
      </div>

      {/* Layer 4: Top bar (logo + black pill CTA) and bottom bar (counter + social links) */}
      <div
        ref={chromeTopRef}
        className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-4 will-change-transform"
        style={{
          paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
          paddingLeft: 'max(1.25rem, env(safe-area-inset-left))',
          paddingRight: 'max(1.25rem, env(safe-area-inset-right))',
        }}
      >
        <span className="hiking-font-geometric truncate text-sm font-bold tracking-[-0.02em] text-white sm:text-base">
          {logoText}
        </span>

        <Link
          to={ctaTo}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full border border-white/20 bg-black px-5 py-2.5 text-xs font-semibold tracking-wide text-white transition-colors hover:border-white/45 hover:bg-neutral-900 whitespace-nowrap sm:px-6 sm:text-sm"
        >
          {ctaLabel}
        </Link>
      </div>

      <div
        ref={chromeBottomRef}
        className="absolute inset-x-0 bottom-0 z-30 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between will-change-transform"
        style={{
          paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1.25rem, env(safe-area-inset-left))',
          paddingRight: 'max(1.25rem, env(safe-area-inset-right))',
        }}
      >
        {/* Bottom-left section counter */}
        <p className="font-mono text-xs font-medium tracking-[0.14em] tabular-nums text-white/85 sm:text-sm">
          {counterLabel}
        </p>

        {/* Bottom-right text links (wraps neatly to second row on <640px with 44px tap targets) */}
        <nav
          aria-label="Social profiles"
          className="flex flex-wrap items-center gap-x-4 gap-y-0.5 sm:justify-end sm:gap-x-5"
        >
          {socialLinks.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center text-xs font-medium tracking-wide text-white/85 transition-colors hover:text-white sm:min-h-0 sm:py-1 sm:text-sm"
            >
              {item.label}.
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}

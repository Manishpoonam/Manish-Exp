import {
  FOCAL_POINT_OBJECT_CLASS,
  normalizeBlogFocalPoint,
  type BlogFocalPoint,
} from '../content/blog';
import { ResolvedImg } from './ResolvedImg';

interface BlogCoverVisualProps {
  imageUrl?: string;
  imageAlt?: string;
  title: string;
  category?: string;
  focalPoint?: BlogFocalPoint;
  priority?: boolean;
  /** Consistent card aspect ratio: '4/3' (default), '5/4' (featured), or '16/9' (article hero) */
  ratio?: '4/3' | '5/4' | '16/9';
  className?: string;
}

type ArtworkVariant = 'engineering' | 'product' | 'mountains' | 'community' | 'growth';

function pickArtworkVariant(category?: string): ArtworkVariant {
  const c = (category || '').toLowerCase();
  if (c.includes('product') || c.includes('design') || c.includes('ui') || c.includes('ux')) {
    return 'product';
  }
  if (c.includes('mountain') || c.includes('hik') || c.includes('travel') || c.includes('trail')) {
    return 'mountains';
  }
  if (c.includes('community') || c.includes('impact') || c.includes('social') || c.includes('ngo')) {
    return 'community';
  }
  if (c.includes('growth') || c.includes('personal') || c.includes('life') || c.includes('book')) {
    return 'growth';
  }
  return 'engineering';
}

const RATIO_CLASS: Record<NonNullable<BlogCoverVisualProps['ratio']>, string> = {
  '4/3': 'aspect-[4/3]',
  '5/4': 'aspect-[5/4]',
  '16/9': 'aspect-[16/9]',
};

/**
 * Full-bleed editorial illustration used when an article does not yet have a custom cover photo.
 * Intentionally contains NO overlaid text or category badges so card metadata stays clean and non-duplicated.
 */
function EditorialBlogArtwork({ variant }: { variant: ArtworkVariant }) {
  if (variant === 'product') {
    return (
      <div
        aria-hidden="true"
        className="relative h-full w-full overflow-hidden bg-[var(--tone-terracotta-bg)] text-[var(--ink)]"
      >
        <svg
          viewBox="0 0 640 480"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          fill="none"
        >
          {/* Subtle architectural editorial grid */}
          <path
            d="M0 120 H640 M0 240 H640 M0 360 H640 M160 0 V480 M320 0 V480 M480 0 V480"
            stroke="currentColor"
            strokeOpacity="0.06"
            strokeWidth="1"
          />
          {/* Large balanced Swiss geometric forms */}
          <rect
            x="44"
            y="40"
            width="340"
            height="400"
            rx="16"
            fill="var(--surface)"
            fillOpacity="0.72"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="1.5"
          />
          <circle
            cx="426"
            cy="240"
            r="158"
            fill="var(--tone-terracotta-accent)"
            fillOpacity="0.18"
          />
          <circle
            cx="426"
            cy="240"
            r="116"
            stroke="var(--tone-terracotta-accent)"
            strokeOpacity="0.72"
            strokeWidth="2"
          />
          <circle
            cx="426"
            cy="240"
            r="62"
            fill="var(--tone-terracotta-accent)"
            fillOpacity="0.32"
          />
          {/* Editorial layout bars */}
          <rect
            x="84"
            y="84"
            width="138"
            height="18"
            rx="4"
            fill="var(--tone-terracotta-accent)"
            fillOpacity="0.75"
          />
          <rect
            x="84"
            y="122"
            width="244"
            height="12"
            rx="3"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <rect
            x="84"
            y="146"
            width="198"
            height="12"
            rx="3"
            fill="currentColor"
            fillOpacity="0.12"
          />
          {/* Wireframe cards inside composition */}
          <rect
            x="84"
            y="196"
            width="116"
            height="136"
            rx="10"
            fill="var(--bg)"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="1.5"
          />
          <rect
            x="216"
            y="196"
            width="126"
            height="62"
            rx="10"
            fill="var(--tone-terracotta-accent)"
            fillOpacity="0.22"
            stroke="var(--tone-terracotta-accent)"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <rect
            x="216"
            y="270"
            width="126"
            height="62"
            rx="10"
            fill="var(--bg)"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="1.5"
          />
          {/* Precision crosshairs */}
          <path
            d="M84 374 H342 M426 52 V428 M242 240 H604"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <circle cx="216" cy="196" r="5" fill="var(--tone-terracotta-accent)" />
          <circle cx="426" cy="240" r="6" fill="var(--tone-terracotta-accent)" />
        </svg>
      </div>
    );
  }

  if (variant === 'mountains') {
    return (
      <div
        aria-hidden="true"
        className="relative h-full w-full overflow-hidden bg-[var(--tone-sage-bg)] text-[var(--ink)]"
      >
        <svg
          viewBox="0 0 640 480"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          fill="none"
        >
          <circle
            cx="470"
            cy="128"
            r="74"
            fill="var(--tone-sage-accent)"
            fillOpacity="0.22"
          />
          <circle
            cx="470"
            cy="128"
            r="46"
            stroke="var(--tone-sage-accent)"
            strokeOpacity="0.65"
            strokeWidth="2"
          />
          {/* Layered mountain ridge silhouettes */}
          <path
            d="M-20 420 L135 204 L258 326 L388 156 L536 332 L660 248 L660 500 L-20 500 Z"
            fill="var(--tone-sage-accent)"
            fillOpacity="0.16"
          />
          <path
            d="M-20 448 L184 236 L306 356 L456 202 L660 392 L660 500 L-20 500 Z"
            fill="var(--tone-sage-accent)"
            fillOpacity="0.28"
          />
          {/* Topographic elevation contour lines */}
          <path
            d="M24 398 Q170 250 296 346 T616 286"
            stroke="var(--tone-sage-accent)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M44 432 Q196 306 322 384 T600 342"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'community') {
    return (
      <div
        aria-hidden="true"
        className="relative h-full w-full overflow-hidden bg-[var(--tone-ivory-bg)] text-[var(--ink)]"
      >
        <svg
          viewBox="0 0 640 480"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          fill="none"
        >
          <circle cx="236" cy="240" r="144" fill="var(--tone-forest-accent)" fillOpacity="0.12" />
          <circle cx="404" cy="240" r="144" fill="var(--tone-terracotta-accent)" fillOpacity="0.14" />
          <circle
            cx="236"
            cy="240"
            r="144"
            stroke="var(--tone-forest-accent)"
            strokeOpacity="0.55"
            strokeWidth="2"
          />
          <circle
            cx="404"
            cy="240"
            r="144"
            stroke="var(--tone-terracotta-accent)"
            strokeOpacity="0.55"
            strokeWidth="2"
          />
          <circle
            cx="320"
            cy="240"
            r="68"
            fill="var(--surface)"
            fillOpacity="0.88"
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeWidth="1.5"
          />
          <circle cx="320" cy="240" r="22" fill="var(--tone-forest-accent)" fillOpacity="0.8" />
          <path
            d="M92 240 H548 M320 60 V420"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'growth') {
    return (
      <div
        aria-hidden="true"
        className="relative h-full w-full overflow-hidden bg-[var(--tone-ivory-bg)] text-[var(--ink)]"
      >
        <svg
          viewBox="0 0 640 480"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          fill="none"
        >
          <rect
            x="64"
            y="48"
            width="512"
            height="384"
            rx="16"
            fill="var(--surface)"
            fillOpacity="0.72"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="1.5"
          />
          <line x1="320" y1="48" x2="320" y2="432" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.5" />
          <path
            d="M120 356 C120 220, 210 144, 300 120 C276 226, 218 308, 120 356 Z"
            fill="var(--tone-forest-accent)"
            fillOpacity="0.22"
            stroke="var(--tone-forest-accent)"
            strokeWidth="2"
          />
          <path
            d="M120 356 C192 280, 240 218, 296 124"
            stroke="var(--tone-forest-accent)"
            strokeOpacity="0.7"
            strokeWidth="1.6"
          />
          <rect x="364" y="114" width="144" height="14" rx="4" fill="currentColor" fillOpacity="0.22" />
          <rect x="364" y="148" width="168" height="10" rx="3" fill="currentColor" fillOpacity="0.12" />
          <rect x="364" y="172" width="152" height="10" rx="3" fill="currentColor" fillOpacity="0.12" />
          <rect x="364" y="196" width="124" height="10" rx="3" fill="currentColor" fillOpacity="0.12" />
          <circle cx="448" cy="316" r="56" stroke="var(--tone-forest-accent)" strokeOpacity="0.45" strokeWidth="1.8" />
          <circle cx="448" cy="316" r="24" fill="var(--tone-forest-accent)" fillOpacity="0.32" />
        </svg>
      </div>
    );
  }

  // Default: 'engineering' — bold, full-bleed architectural editorial browser & signal diagram
  return (
    <div
      aria-hidden="true"
      className="relative h-full w-full overflow-hidden bg-[var(--tone-forest-bg)] text-[var(--ink)]"
    >
      <svg
        viewBox="0 0 640 480"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        fill="none"
      >
        {/* Subtle blueprint grid */}
        <path
          d="M0 96 H640 M0 192 H640 M0 288 H640 M0 384 H640 M128 0 V480 M256 0 V480 M384 0 V480 M512 0 V480"
          stroke="currentColor"
          strokeOpacity="0.06"
          strokeWidth="1"
        />
        {/* Main architectural frame filling ~86% of canvas */}
        <rect
          x="36"
          y="36"
          width="568"
          height="408"
          rx="16"
          fill="var(--surface)"
          fillOpacity="0.82"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1.5"
        />
        {/* Top bar divider & window controls */}
        <line x1="36" y1="98" x2="604" y2="98" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1.5" />
        <circle cx="72" cy="67" r="6" fill="var(--tone-forest-accent)" fillOpacity="0.65" />
        <circle cx="94" cy="67" r="6" fill="currentColor" fillOpacity="0.16" />
        <circle cx="116" cy="67" r="6" fill="currentColor" fillOpacity="0.12" />
        <rect x="164" y="59" width="212" height="16" rx="6" fill="currentColor" fillOpacity="0.08" />

        {/* Left sidebar column */}
        <line x1="224" y1="98" x2="224" y2="444" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1.5" />
        <rect
          x="64"
          y="132"
          width="124"
          height="16"
          rx="4"
          fill="var(--tone-forest-accent)"
          fillOpacity="0.72"
        />
        <rect x="64" y="168" width="96" height="10" rx="3" fill="currentColor" fillOpacity="0.18" />
        <rect x="64" y="192" width="114" height="10" rx="3" fill="currentColor" fillOpacity="0.12" />
        <rect x="64" y="216" width="84" height="10" rx="3" fill="currentColor" fillOpacity="0.12" />
        <rect
          x="64"
          y="264"
          width="132"
          height="142"
          rx="10"
          fill="var(--tone-forest-accent)"
          fillOpacity="0.11"
          stroke="var(--tone-forest-accent)"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <rect x="82" y="288" width="76" height="10" rx="3" fill="var(--tone-forest-accent)" fillOpacity="0.55" />
        <rect x="82" y="312" width="96" height="8" rx="3" fill="currentColor" fillOpacity="0.15" />
        <rect x="82" y="332" width="82" height="8" rx="3" fill="currentColor" fillOpacity="0.12" />
        <rect x="82" y="352" width="66" height="8" rx="3" fill="currentColor" fillOpacity="0.12" />

        {/* Main right stage with generous rising curve */}
        <rect
          x="258"
          y="132"
          width="314"
          height="182"
          rx="12"
          fill="var(--bg)"
          stroke="var(--tone-forest-accent)"
          strokeOpacity="0.45"
          strokeWidth="1.6"
        />
        <path
          d="M284 274 L352 204 L416 244 L488 168 L546 196 L546 296 L284 296 Z"
          fill="var(--tone-forest-accent)"
          fillOpacity="0.16"
        />
        <path
          d="M284 274 L352 204 L416 244 L488 168 L546 196"
          stroke="var(--tone-forest-accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="352" cy="204" r="5.5" fill="var(--surface)" stroke="var(--tone-forest-accent)" strokeWidth="2.5" />
        <circle cx="488" cy="168" r="6.5" fill="var(--tone-forest-accent)" />

        {/* Bottom semantic blocks */}
        <rect x="258" y="338" width="146" height="68" rx="10" fill="currentColor" fillOpacity="0.06" />
        <rect x="424" y="338" width="148" height="68" rx="10" fill="var(--tone-forest-accent)" fillOpacity="0.14" />
        <rect x="278" y="358" width="84" height="10" rx="3" fill="currentColor" fillOpacity="0.2" />
        <rect x="278" y="378" width="106" height="8" rx="3" fill="currentColor" fillOpacity="0.12" />
        <rect x="444" y="358" width="92" height="10" rx="3" fill="var(--tone-forest-accent)" fillOpacity="0.6" />
        <rect x="444" y="378" width="76" height="8" rx="3" fill="currentColor" fillOpacity="0.14" />
      </svg>
    </div>
  );
}

export function BlogCoverVisual({
  imageUrl,
  imageAlt,
  title,
  category,
  focalPoint,
  priority = false,
  ratio = '4/3',
  className = '',
}: BlogCoverVisualProps) {
  const variant = pickArtworkVariant(category);
  const ratioClass = RATIO_CLASS[ratio];
  const objectPositionClass = FOCAL_POINT_OBJECT_CLASS[normalizeBlogFocalPoint(focalPoint)];

  return (
    <div
      className={`relative w-full overflow-hidden bg-[var(--surface-subtle)] ${ratioClass} ${className}`}
    >
      {imageUrl && imageUrl.trim() ? (
        <ResolvedImg
          src={imageUrl}
          alt={imageAlt?.trim() || title}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          className={`h-full w-full object-cover ${objectPositionClass} transition-transform duration-500 ease-out group-hover:scale-[1.03]`}
        />
      ) : (
        <EditorialBlogArtwork variant={variant} />
      )}
    </div>
  );
}

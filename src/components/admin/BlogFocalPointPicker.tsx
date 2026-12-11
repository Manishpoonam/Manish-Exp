import React from 'react';
import { Crosshair } from 'lucide-react';
import {
  BLOG_FOCAL_POINT_OPTIONS,
  FOCAL_POINT_OBJECT_CLASS,
  normalizeBlogFocalPoint,
  type BlogFocalPoint,
} from '../../content/blog';
import { ResolvedImg } from '../ResolvedImg';

interface BlogFocalPointPickerProps {
  imageUrl: string;
  imageAlt?: string;
  focalPoint?: BlogFocalPoint;
  onChange: (next: BlogFocalPoint) => void;
  onImageLoaded?: (dims: { width: number; height: number }) => void;
}

/**
 * Featured image preview with an interactive 3x3 visual focal-point selector.
 * Uses pure Tailwind object-position classes (zero inline styles).
 */
export function BlogFocalPointPicker({
  imageUrl,
  imageAlt,
  focalPoint,
  onChange,
  onImageLoaded,
}: BlogFocalPointPickerProps) {
  const activeFocal = normalizeBlogFocalPoint(focalPoint);
  const activeOption =
    BLOG_FOCAL_POINT_OPTIONS.find((opt) => opt.value === activeFocal) ||
    BLOG_FOCAL_POINT_OPTIONS[4];
  const hasImage = Boolean(imageUrl && imageUrl.trim());

  return (
    <div className="space-y-2">
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg)]">
        {hasImage ? (
          <>
            <ResolvedImg
              src={imageUrl}
              alt={imageAlt || 'Featured cover preview'}
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth > 0 && img.naturalHeight > 0 && onImageLoaded) {
                  onImageLoaded({
                    width: img.naturalWidth,
                    height: img.naturalHeight,
                  });
                }
              }}
              className={`h-full w-full object-cover ${FOCAL_POINT_OBJECT_CLASS[activeFocal]}`}
            />

            {/* Interactive 3x3 focal-point grid overlay */}
            <div
              role="radiogroup"
              aria-label="Featured image focal point"
              className="absolute inset-0 grid grid-cols-3 grid-rows-3"
            >
              {BLOG_FOCAL_POINT_OPTIONS.map((opt) => {
                const selected = opt.value === activeFocal;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`Set focal point to ${opt.label}`}
                    title={`Focal point: ${opt.label}`}
                    onClick={() => onChange(opt.value)}
                    className="group relative flex items-center justify-center border border-white/15 transition-colors hover:bg-black/20 focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <span
                      className={`h-3 w-3 rounded-full border transition-transform ${
                        selected
                          ? 'scale-110 border-white bg-[var(--accent)] shadow-md ring-2 ring-black/40'
                          : 'border-white/60 bg-black/30 opacity-0 group-hover:opacity-100'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center p-3 text-center text-xs text-[var(--ink-muted)]">
            Editorial frame fallback if empty
          </div>
        )}
      </div>

      {hasImage && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1">
            <Crosshair className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
            <span>Focal:</span>
            <strong className="font-medium text-[var(--ink)]">{activeOption.label}</strong>
          </span>
          {activeFocal !== 'center' && (
            <button
              type="button"
              onClick={() => onChange('center')}
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      )}
    </div>
  );
}

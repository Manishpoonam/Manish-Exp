import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { EditorialVisual } from './EditorialVisual';
import { ResolvedImg } from './ResolvedImg';

interface CollagePhotoMeta {
  alt?: string;
  caption?: string;
}

interface CollagePhotoItem {
  url: string;
  alt: string;
  caption: string;
}

interface PhotoCollageProps {
  primaryImage?: string;
  primaryAlt?: string;
  galleryImages?: string[];
  galleryMeta?: CollagePhotoMeta[];
  title: string;
  caption?: string;
  fallbackVariant?: 'portrait-placeholder' | 'project' | 'sketch-study' | 'editorial-frame';
  fallbackTone?: 'forest' | 'terracotta' | 'sage' | 'charcoal' | 'ivory';
  badgeLabel?: string;
  priority?: boolean;
  hideTitle?: boolean;
  className?: string;
}

export function PhotoCollage({
  primaryImage,
  primaryAlt,
  galleryImages = [],
  galleryMeta = [],
  title,
  caption,
  fallbackVariant = 'editorial-frame',
  fallbackTone = 'forest',
  badgeLabel,
  priority = true,
  hideTitle = false,
  className = '',
}: PhotoCollageProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const photos = useMemo<CollagePhotoItem[]>(() => {
    const list: CollagePhotoItem[] = [];
    const seen = new Set<string>();
    const main = (primaryImage || '').trim();
    if (main) {
      seen.add(main);
      list.push({
        url: main,
        alt: primaryAlt?.trim() || title,
        caption: caption?.trim() || '',
      });
    }
    galleryImages.forEach((extra, idx) => {
      const cleaned = (extra || '').trim();
      if (cleaned && !seen.has(cleaned) && list.length < 3) {
        seen.add(cleaned);
        const meta = galleryMeta[idx];
        list.push({
          url: cleaned,
          alt: meta?.alt?.trim() || `${title} — photo ${list.length + 1}`,
          caption: meta?.caption?.trim() || '',
        });
      }
    });
    return list;
  }, [primaryImage, primaryAlt, galleryImages, galleryMeta, title, caption]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % photos.length));
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, photos.length]);

  // 0 images: fall back to calm editorial graphic frame
  if (photos.length === 0) {
    return (
      <EditorialVisual
        variant={fallbackVariant}
        tone={fallbackTone}
        title={title}
        alt={primaryAlt}
        caption={caption}
        badgeLabel={badgeLabel}
        priority={priority}
        hideTitle={hideTitle}
        className={className}
      />
    );
  }

  // 1 image: clean full-width EditorialVisual with click-to-zoom lightbox
  if (photos.length === 1) {
    return (
      <>
        <div
          role="button"
          tabIndex={0}
          onClick={() => setLightboxIndex(0)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setLightboxIndex(0);
            }
          }}
          aria-label={`Inspect ${title} photo fullscreen`}
          className="group relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl"
        >
          <EditorialVisual
            variant={fallbackVariant}
            tone={fallbackTone}
            title={title}
            alt={photos[0].alt}
            caption={photos[0].caption || caption}
            badgeLabel={badgeLabel}
            imageUrl={photos[0].url}
            priority={priority}
            hideTitle={hideTitle}
            className={className}
          />
          <span className="pointer-events-none absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/55 px-2.5 py-1.5 text-[11px] font-medium text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
            <Expand className="h-3 w-3" aria-hidden="true" />
            <span>Expand</span>
          </span>
        </div>

        {lightboxIndex !== null && (
          <CollageLightbox
            photos={photos}
            index={lightboxIndex}
            title={title}
            fallbackCaption={caption}
            onClose={() => setLightboxIndex(null)}
            onChangeIndex={setLightboxIndex}
          />
        )}
      </>
    );
  }

  // 2 or 3 images: Editorial Bento Collage
  return (
    <>
      <figure className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        {photos.length === 2 ? (
          <div className="grid grid-cols-1 gap-1.5 bg-[var(--border)] sm:grid-cols-12">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              aria-label={`Inspect ${photos[0].alt}`}
              className="group relative overflow-hidden bg-[var(--surface-subtle)] sm:col-span-7 aspect-[16/10] sm:aspect-auto sm:h-[380px] lg:h-[430px] focus:outline-none"
            >
              <ResolvedImg
                src={photos[0].url}
                alt={photos[0].alt}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
              />
              {photos[0].caption && (
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3.5 pt-8 pb-3 text-left text-xs leading-snug text-white">
                  {photos[0].caption}
                </span>
              )}
              <span className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                <Expand className="h-3 w-3" aria-hidden="true" />
                <span>View</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLightboxIndex(1)}
              aria-label={`Inspect ${photos[1].alt}`}
              className="group relative overflow-hidden bg-[var(--surface-subtle)] sm:col-span-5 aspect-[4/3] sm:aspect-auto sm:h-[380px] lg:h-[430px] focus:outline-none"
            >
              <ResolvedImg
                src={photos[1].url}
                alt={photos[1].alt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
              />
              {photos[1].caption && (
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3.5 pt-8 pb-3 text-left text-xs leading-snug text-white">
                  {photos[1].caption}
                </span>
              )}
              <span className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                <Expand className="h-3 w-3" aria-hidden="true" />
                <span>View</span>
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-1.5 bg-[var(--border)] md:grid-cols-12">
            {/* Primary Hero Frame */}
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              aria-label={`Inspect ${photos[0].alt}`}
              className="group relative overflow-hidden bg-[var(--surface-subtle)] md:col-span-7 aspect-[16/10] md:aspect-auto md:h-[440px] lg:h-[480px] focus:outline-none"
            >
              <ResolvedImg
                src={photos[0].url}
                alt={photos[0].alt}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
              />
              {photos[0].caption && (
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3.5 pt-8 pb-3 text-left text-xs leading-snug text-white">
                  {photos[0].caption}
                </span>
              )}
              <span className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                <Expand className="h-3 w-3" aria-hidden="true" />
                <span>1 / 3</span>
              </span>
            </button>

            {/* Stacked Companion Frames */}
            <div className="grid grid-cols-2 gap-1.5 md:col-span-5 md:grid-cols-1 md:grid-rows-2 md:h-[440px] lg:h-[480px]">
              <button
                type="button"
                onClick={() => setLightboxIndex(1)}
                aria-label={`Inspect ${photos[1].alt}`}
                className="group relative overflow-hidden bg-[var(--surface-subtle)] aspect-[4/3] md:aspect-auto md:h-full focus:outline-none"
              >
                <ResolvedImg
                  src={photos[1].url}
                  alt={photos[1].alt}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                {photos[1].caption && (
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 pt-7 pb-2.5 text-left text-[11px] leading-snug text-white line-clamp-2">
                    {photos[1].caption}
                  </span>
                )}
                <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-black/55 px-2 py-1 text-[10px] font-medium text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                  <Expand className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>2 / 3</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setLightboxIndex(2)}
                aria-label={`Inspect ${photos[2].alt}`}
                className="group relative overflow-hidden bg-[var(--surface-subtle)] aspect-[4/3] md:aspect-auto md:h-full focus:outline-none"
              >
                <ResolvedImg
                  src={photos[2].url}
                  alt={photos[2].alt}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                {photos[2].caption && (
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 pt-7 pb-2.5 text-left text-[11px] leading-snug text-white line-clamp-2">
                    {photos[2].caption}
                  </span>
                )}
                <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-black/55 px-2 py-1 text-[10px] font-medium text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                  <Expand className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>3 / 3</span>
                </span>
              </button>
            </div>
          </div>
        )}

        <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
          <span className="leading-relaxed">
            {caption || `${title} — tap any frame to inspect fullscreen.`}
          </span>
          <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
            {photos.length} photos
          </span>
        </figcaption>
      </figure>

      {lightboxIndex !== null && (
        <CollageLightbox
          photos={photos}
          index={lightboxIndex}
          title={title}
          fallbackCaption={caption}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={setLightboxIndex}
        />
      )}
    </>
  );
}

function CollageLightbox({
  photos,
  index,
  title,
  fallbackCaption,
  onClose,
  onChangeIndex,
}: {
  photos: CollagePhotoItem[];
  index: number;
  title: string;
  fallbackCaption?: string;
  onClose: () => void;
  onChangeIndex: (next: number) => void;
}) {
  const hasMultiple = photos.length > 1;
  const current = photos[index] || photos[0];
  const activeCaption = current.caption || (index === 0 ? fallbackCaption : '');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photo gallery`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6 text-[var(--ink)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3.5">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)] tabular-nums">
              Photo {index + 1} of {photos.length}
            </p>
            <h2 className="mt-0.5 truncate text-base font-semibold tracking-tight text-[var(--ink)]">
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo gallery"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mt-4 flex items-center justify-center">
          {hasMultiple && (
            <button
              type="button"
              onClick={() => onChangeIndex((index - 1 + photos.length) % photos.length)}
              aria-label="Previous photo"
              className="absolute left-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-xs transition-colors hover:bg-black/80"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          <ResolvedImg
            src={current.url}
            alt={current.alt}
            className="max-h-[66dvh] w-full rounded-xl object-contain bg-black/5"
          />

          {hasMultiple && (
            <button
              type="button"
              onClick={() => onChangeIndex((index + 1) % photos.length)}
              aria-label="Next photo"
              className="absolute right-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-xs transition-colors hover:bg-black/80"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>

        {hasMultiple && (
          <div className="mt-4 flex items-center justify-center gap-2">
            {photos.map((photo, idx) => (
              <button
                key={`${photo.url}-${idx}`}
                type="button"
                onClick={() => onChangeIndex(idx)}
                aria-label={`View photo ${idx + 1}: ${photo.alt}`}
                className={`h-12 w-16 overflow-hidden rounded-lg border-2 transition-opacity ${
                  idx === index
                    ? 'border-[var(--accent)] opacity-100'
                    : 'border-transparent opacity-55 hover:opacity-85'
                }`}
              >
                <ResolvedImg src={photo.url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {activeCaption && (
          <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">{activeCaption}</p>
        )}
      </div>
    </div>
  );
}

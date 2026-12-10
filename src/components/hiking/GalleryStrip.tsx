import type { RefObject } from 'react';

export interface GalleryCardItem {
  letter: string;
  src: string;
  alt: string;
}

interface GalleryStripProps {
  cards: GalleryCardItem[];
  paragraph: string;
  prefersReducedMotion: boolean;
  galleryLayerRef: RefObject<HTMLDivElement | null>;
  cardRefs: RefObject<Array<HTMLDivElement | null>>;
  letterRefs: RefObject<Array<HTMLSpanElement | null>>;
  paragraphRef: RefObject<HTMLParagraphElement | null>;
  onImageLoad?: () => void;
}

export function GalleryStrip({
  cards,
  paragraph,
  prefersReducedMotion,
  galleryLayerRef,
  cardRefs,
  letterRefs,
  paragraphRef,
  onImageLoad,
}: GalleryStripProps) {
  return (
    <div
      ref={galleryLayerRef}
      aria-label="Trail portrait gallery"
      className={
        prefersReducedMotion
          ? 'relative w-full bg-black py-16 text-white sm:py-24'
          : 'pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center bg-black text-white opacity-0'
      }
      style={{
        paddingLeft: 'max(1.5rem, env(safe-area-inset-left))',
        paddingRight: 'max(1.5rem, env(safe-area-inset-right))',
        paddingTop: prefersReducedMotion ? undefined : 'max(1.25rem, env(safe-area-inset-top))',
        paddingBottom: prefersReducedMotion
          ? undefined
          : 'max(1.25rem, env(safe-area-inset-bottom))',
      }}
    >
      <div className="mx-auto flex w-full max-w-[1380px] flex-col items-center justify-center">
        {/*
          Responsive card layout:
          - <640px: 2x2 grid, cards ~38vw wide
          - 640-1024px: 4 cards in a row at ~20vw
          - >1024px: 4 cards in a row at ~18vw
        */}
        <div className="grid grid-cols-2 justify-items-center gap-x-4 gap-y-5 sm:flex sm:w-full sm:items-center sm:justify-center sm:gap-4 lg:gap-7">
          {cards.map((card, index) => (
            <div
              key={`${card.letter}-${index}`}
              ref={(el) => {
                if (cardRefs.current) {
                  cardRefs.current[index] = el;
                }
              }}
              className="hiking-card flex w-[38vw] max-w-[190px] flex-col items-center will-change-transform sm:w-[20vw] sm:max-w-[230px] lg:w-[18vw] lg:max-w-[270px]"
            >
              <div className="w-full overflow-hidden rounded-[6px] bg-neutral-950 shadow-[0_14px_38px_rgba(0,0,0,0.72)] ring-1 ring-white/10">
                <img
                  src={card.src}
                  alt={card.alt}
                  width={600}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onLoad={onImageLoad}
                  className="hiking-card-media aspect-[3/4] w-full object-cover object-center"
                />
              </div>

              <span
                ref={(el) => {
                  if (letterRefs.current) {
                    letterRefs.current[index] = el;
                  }
                }}
                aria-hidden="true"
                className="hiking-font-geometric mt-2 select-none font-extrabold leading-none tracking-[-0.03em] text-[2.5rem] text-white/55 will-change-transform sm:mt-3 sm:text-[3.25rem] lg:mt-4 lg:text-[4.25rem]"
                style={{ color: 'rgba(255, 255, 255, 0.55)' }}
              >
                {card.letter}
              </span>
            </div>
          ))}
        </div>

        {/* Centered trail paragraph underneath gallery */}
        <p
          ref={paragraphRef}
          className="mt-6 max-w-[560px] px-0 text-center text-[13px] leading-[1.7] text-[#e5e5e5] will-change-transform sm:mt-10 sm:px-4 sm:text-[14px] lg:mt-14"
        >
          {paragraph}
        </p>
      </div>
    </div>
  );
}

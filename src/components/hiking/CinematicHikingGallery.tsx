import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import type { LiveHikingEntry } from '../../context/SiteDataContext';
import { ResolvedImg } from '../ResolvedImg';

import galleryAscentImg from '../../assets/images/hiking_gallery_ascent_1796893742252.jpg';
import gallerySummitImg from '../../assets/images/hiking_gallery_summit_1796893744350.jpg';
import galleryValleyImg from '../../assets/images/hiking_gallery_valley_1796893743524.jpg';
import galleryDuskImg from '../../assets/images/hiking_gallery_dusk_1796893742409.jpg';

const EASE_EDITORIAL: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface GalleryFrame {
  id: string;
  src: string;
  alt: string;
  indexLabel: string;
  caption: string;
  sublabel?: string;
  slug?: string;
  isUploaded: boolean;
}

const CURATED_EDITORIAL_FRAMES: Omit<GalleryFrame, 'indexLabel'>[] = [
  {
    id: 'study-ascent',
    src: galleryAscentImg,
    alt: 'Narrow stone trail ascending through mist-shrouded pine forest at dawn',
    caption: 'Through the conifer line',
    sublabel: 'Early ascent',
    isUploaded: false,
  },
  {
    id: 'study-summit',
    src: gallerySummitImg,
    alt: 'Alpine granite ridge emerging above a quiet sea of valley clouds at first light',
    caption: 'Above the cloud deck',
    sublabel: 'High ridge',
    isUploaded: false,
  },
  {
    id: 'study-valley',
    src: galleryValleyImg,
    alt: 'Quiet mountain stream winding past mossy boulders under overcast fog',
    caption: 'Along the cold water',
    sublabel: 'Valley floor',
    isUploaded: false,
  },
  {
    id: 'study-dusk',
    src: galleryDuskImg,
    alt: 'Layered dark forest mountain ridges fading into soft ivory twilight horizon',
    caption: 'Last light on the horizon',
    sublabel: 'Evening descent',
    isUploaded: false,
  },
];

// Staggered vertical offsets & subtle parallax travel for the 4-column desktop editorial spread
const DESKTOP_COLUMN_OFFSETS = [
  'lg:mt-0',
  'lg:mt-24',
  'lg:mt-10',
  'lg:mt-32',
];

const PARALLAX_RANGES: Array<[number, number]> = [
  [18, -18],
  [40, -28],
  [12, -24],
  [48, -32],
];

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

interface GalleryColumnProps {
  frame: GalleryFrame;
  index: number;
  parallaxEnabled: boolean;
  shouldReduceMotion: boolean;
  scrollYProgress: ReturnType<typeof useScroll>['scrollYProgress'];
}

function GalleryColumn({
  frame,
  index,
  parallaxEnabled,
  shouldReduceMotion,
  scrollYProgress,
}: GalleryColumnProps) {
  const [fromY, toY] = PARALLAX_RANGES[index] || [0, 0];
  const parallaxY = useTransform(scrollYProgress, [0, 1], [fromY, toY]);

  const figureContent = (
    <figure className="group">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#202620]">
        {frame.isUploaded ? (
          <ResolvedImg
            src={frame.src}
            alt={frame.alt}
            width={600}
            height={800}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out lg:group-hover:scale-[1.035]"
          />
        ) : (
          <img
            src={frame.src}
            alt={frame.alt}
            width={600}
            height={800}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out lg:group-hover:scale-[1.035]"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#F5F2E9]/10"
        />
      </div>

      <figcaption className="mt-3.5 flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[#F5F2E9]/90 transition-colors lg:group-hover:text-[#F5F2E9]">
            {frame.caption}
          </p>
          {frame.sublabel && (
            <p className="mt-0.5 truncate text-xs text-[#F5F2E9]/55">{frame.sublabel}</p>
          )}
        </div>
        <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#F5F2E9]/45">
          {frame.indexLabel}
        </span>
      </figcaption>
    </figure>
  );

  return (
    <motion.div
      style={parallaxEnabled ? { y: parallaxY } : undefined}
      className={DESKTOP_COLUMN_OFFSETS[index] || ''}
    >
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.16 }}
        transition={{
          duration: 0.72,
          delay: shouldReduceMotion ? 0 : index * 0.09,
          ease: EASE_EDITORIAL,
        }}
      >
        {frame.slug ? (
          <Link
            to={`/hiking/${frame.slug}`}
            className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5F2E9]"
          >
            {figureContent}
          </Link>
        ) : (
          figureContent
        )}
      </motion.div>
    </motion.div>
  );
}

interface CinematicHikingGalleryProps {
  publicHikes: LiveHikingEntry[];
}

export function CinematicHikingGallery({ publicHikes }: CinematicHikingGalleryProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = Boolean(useReducedMotion());
  const isDesktop = useIsDesktop();
  const parallaxEnabled = isDesktop && !shouldReduceMotion;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  // Prioritize real uploaded photographs from Firestore entries first; fill remaining slots up to 4 with atmospheric mountain studies
  const frames = useMemo<GalleryFrame[]>(() => {
    const collected: Omit<GalleryFrame, 'indexLabel'>[] = [];
    const seenUrls = new Set<string>();

    for (const hike of publicHikes) {
      if (collected.length >= 4) break;
      const primary = hike.imageUrl?.trim();
      if (primary && !seenUrls.has(primary)) {
        seenUrls.add(primary);
        collected.push({
          id: `hike-cover-${hike.slug}`,
          src: primary,
          alt: hike.photoCaption?.trim() || `${hike.mountainName} — ${hike.region}`,
          caption: hike.mountainName,
          sublabel: hike.region || hike.dateHiked,
          slug: hike.slug,
          isUploaded: true,
        });
      }
    }

    if (collected.length < 4) {
      for (const hike of publicHikes) {
        for (const extraUrl of hike.galleryImages || []) {
          if (collected.length >= 4) break;
          const clean = extraUrl?.trim();
          if (clean && !seenUrls.has(clean)) {
            seenUrls.add(clean);
            collected.push({
              id: `hike-gallery-${hike.slug}-${collected.length}`,
              src: clean,
              alt: `${hike.mountainName} trail photograph`,
              caption: hike.mountainName,
              sublabel: hike.region || hike.dateHiked,
              slug: hike.slug,
              isUploaded: true,
            });
          }
        }
      }
    }

    for (const study of CURATED_EDITORIAL_FRAMES) {
      if (collected.length >= 4) break;
      collected.push(study);
    }

    return collected.slice(0, 4).map((item, idx) => ({
      ...item,
      indexLabel: String(idx + 1).padStart(2, '0'),
    }));
  }, [publicHikes]);

  return (
    <section
      ref={sectionRef}
      aria-label="Mountain visual monograph"
      className="relative overflow-x-clip bg-[#161B16] text-[#F5F2E9]"
    >
      <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 sm:py-32 lg:px-12 lg:py-40">
        {/* Quiet Editorial Header */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
          className="flex flex-col justify-between gap-4 border-b border-[#F5F2E9]/12 pb-8 sm:flex-row sm:items-end"
        >
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-[#F5F2E9]/55">
              02 · Field Plates
            </p>
            <h2 className="font-editorial mt-3 text-[clamp(1.75rem,3.4vw,2.75rem)] font-normal leading-[1.15] tracking-[-0.025em] text-[#F5F2E9]">
              Frames along the elevation line.
            </h2>
          </div>
          <p className="max-w-xs text-xs leading-relaxed text-[#F5F2E9]/60 sm:text-right">
            Quiet moments gathered between tree line, stone switchbacks, and first light above the
            clouds.
          </p>
        </motion.div>

        {/* Staggered 4-Photograph Editorial Composition (Desktop) -> Clean 1/2-Col Flow (Mobile/Tablet) */}
        <div className="mt-14 grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4 lg:gap-x-8 lg:pb-12">
          {frames.map((frame, index) => (
            <GalleryColumn
              key={frame.id}
              frame={frame}
              index={index}
              parallaxEnabled={parallaxEnabled}
              shouldReduceMotion={shouldReduceMotion}
              scrollYProgress={scrollYProgress}
            />
          ))}
        </div>

        {/* Contemplative Editorial Text Underneath the Gallery */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: EASE_EDITORIAL }}
          className="mt-20 grid grid-cols-1 gap-8 border-t border-[#F5F2E9]/12 pt-12 lg:mt-28 lg:grid-cols-12 lg:items-end"
        >
          <div className="lg:col-span-7">
            <p className="font-editorial text-[clamp(1.5rem,2.8vw,2.35rem)] font-normal leading-[1.28] tracking-[-0.02em] text-[#F5F2E9]">
              Out here, distance stops being a number on a map and becomes breath, weather, and
              steady attention to the next step.
            </p>
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <p className="text-sm leading-[1.8] text-[#F5F2E9]/68">
              Each photograph marks a shift in altitude and stillness—from damp pine valleys at dawn
              to wind-scoured ridges where the horizon opens wide.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

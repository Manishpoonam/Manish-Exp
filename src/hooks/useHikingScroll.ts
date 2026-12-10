import { useEffect, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

/**
 * Centralized GSAP timeline & responsive choreography config.
 * Tweak any timing, offset, parallax, or pin length here in one place.
 */
export const HIKING_SCROLL_CONFIG = {
  ease: 'power2.inOut',

  // Pin durations & scrub weights per breakpoint
  pin: {
    desktopEnd: '+=250%',
    tabletEnd: '+=210%',
    mobileEnd: '+=180%',
    desktopScrub: 1,
    tabletScrub: 0.85,
    mobileScrub: 0.6,
    anticipatePin: 1,
  },

  // Timeline progress timestamps (normalized 0.00 -> 1.00)
  timeline: {
    // 0.00 - 0.30: Hero exit, image parallax, black overlay, UI chrome exit
    heroStart: 0.0,
    heroDuration: 0.3,
    heroWordEndYPercent: -120,
    chromeEndY: -60,

    // Hero image parallax per breakpoint
    desktopImageEndYPercent: -15,
    desktopImageEndScale: 1.08,
    tabletImageEndYPercent: -12,
    tabletImageEndScale: 1.05,
    mobileImageEndYPercent: -8, // lighter parallax on mobile, no scale

    // 0.25 - 0.60: Gallery cards + T R E K letters enter with 0.08 stagger
    galleryRevealAt: 0.22,
    galleryRevealDuration: 0.08,
    cardsStart: 0.25,
    cardStagger: 0.08,
    cardDuration: 0.11, // 4th card starts at 0.49 and settles at 0.60
    cardStartY: 120,
    letterStartY: 30,
    letterEndOpacity: 0.55,

    // Final zig-zag Y offsets (px) for cards 1..4
    zigZagDesktop: [0, -48, 32, -24] as const,
    zigZagTablet: [0, -28, 20, -14] as const,
    zigZagMobile: [0, -16, 16, -16] as const,

    // 0.55 - 0.80: Centered paragraph reveal
    paragraphStart: 0.55,
    paragraphDuration: 0.25,
    paragraphStartY: 20,

    // 0.80 - 1.00: Hold before releasing pin
    holdStart: 0.8,
    holdDuration: 0.2,
  },
} as const;

export interface HikingScrollRefs {
  sectionRef: RefObject<HTMLElement | null>;
  heroImageRef: RefObject<HTMLImageElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
  heroWordRef: RefObject<HTMLHeadingElement | null>;
  chromeTopRef: RefObject<HTMLDivElement | null>;
  chromeBottomRef: RefObject<HTMLDivElement | null>;
  galleryLayerRef: RefObject<HTMLDivElement | null>;
  cardRefs: RefObject<Array<HTMLDivElement | null>>;
  letterRefs: RefObject<Array<HTMLSpanElement | null>>;
  paragraphRef: RefObject<HTMLParagraphElement | null>;
}

export function useHikingScroll(refs: HikingScrollRefs) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  // Track prefers-reduced-motion dynamically
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    setPrefersReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Lenis smooth scroll synced cleanly with GSAP's ticker (disabled when reduced-motion is preferred)
  useEffect(() => {
    if (prefersReducedMotion) return;

    const prevScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      document.documentElement.style.scrollBehavior = prevScrollBehavior;
    };
  }, [prefersReducedMotion]);

  // GSAP ScrollTrigger + matchMedia choreography
  useEffect(() => {
    const section = refs.sectionRef.current;
    if (!section) return;

    const heroImage = refs.heroImageRef.current;
    const overlay = refs.overlayRef.current;
    const heroWord = refs.heroWordRef.current;
    const chromeTop = refs.chromeTopRef.current;
    const chromeBottom = refs.chromeBottomRef.current;
    const galleryLayer = refs.galleryLayerRef.current;
    const cards = (refs.cardRefs.current || []).filter(Boolean) as HTMLDivElement[];
    const letters = (refs.letterRefs.current || []).filter(Boolean) as HTMLSpanElement[];
    const paragraph = refs.paragraphRef.current;

    const cfg = HIKING_SCROLL_CONFIG;
    const t = cfg.timeline;
    const mm = gsap.matchMedia();

    const buildPinnedTimeline = (mode: 'desktop' | 'tablet' | 'mobile') => {
      const isMobile = mode === 'mobile';
      const isTablet = mode === 'tablet';

      const endValue = isMobile
        ? cfg.pin.mobileEnd
        : isTablet
          ? cfg.pin.tabletEnd
          : cfg.pin.desktopEnd;

      const scrubValue = isMobile
        ? cfg.pin.mobileScrub
        : isTablet
          ? cfg.pin.tabletScrub
          : cfg.pin.desktopScrub;

      const zigZag = isMobile
        ? t.zigZagMobile
        : isTablet
          ? t.zigZagTablet
          : t.zigZagDesktop;

      const imageEndYPercent = isMobile
        ? t.mobileImageEndYPercent
        : isTablet
          ? t.tabletImageEndYPercent
          : t.desktopImageEndYPercent;

      const imageEndScale = isMobile
        ? 1
        : isTablet
          ? t.tabletImageEndScale
          : t.desktopImageEndScale;

      if (isMobile) {
        ScrollTrigger.normalizeScroll(true);
      }

      // Deterministic initial states (strictly transform & opacity for GSAP)
      if (heroWord) gsap.set(heroWord, { yPercent: 0, opacity: 1 });
      if (heroImage) gsap.set(heroImage, { yPercent: 0, scale: 1 });
      if (overlay) gsap.set(overlay, { opacity: 0 });
      if (chromeTop) gsap.set(chromeTop, { y: 0, opacity: 1 });
      if (chromeBottom) gsap.set(chromeBottom, { y: 0, opacity: 1 });
      if (galleryLayer) {
        gsap.set(galleryLayer, { opacity: 0 });
        galleryLayer.style.pointerEvents = 'none';
      }
      if (cards.length) gsap.set(cards, { opacity: 0, y: t.cardStartY });
      if (letters.length) gsap.set(letters, { opacity: 0, y: t.letterStartY });
      if (paragraph) gsap.set(paragraph, { opacity: 0, y: t.paragraphStartY });

      const tl = gsap.timeline({
        defaults: { ease: cfg.ease },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: endValue,
          pin: true,
          scrub: scrubValue,
          anticipatePin: cfg.pin.anticipatePin,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (galleryLayer) {
              galleryLayer.style.pointerEvents = self.progress >= t.cardsStart ? 'auto' : 'none';
            }
          },
        },
      });

      // 0.00 - 0.30: Hero word masked exit, hero image parallax, black overlay, UI chrome exit
      if (heroWord) {
        tl.to(
          heroWord,
          { yPercent: t.heroWordEndYPercent, duration: t.heroDuration },
          t.heroStart
        );
      }

      if (heroImage) {
        tl.to(
          heroImage,
          isMobile
            ? { yPercent: imageEndYPercent, duration: t.heroDuration }
            : { yPercent: imageEndYPercent, scale: imageEndScale, duration: t.heroDuration },
          t.heroStart
        );
      }

      if (overlay) {
        tl.to(overlay, { opacity: 1, duration: t.heroDuration }, t.heroStart);
      }

      const chromeNodes = [chromeTop, chromeBottom].filter(Boolean);
      if (chromeNodes.length) {
        tl.to(
          chromeNodes,
          { y: t.chromeEndY, opacity: 0, duration: t.heroDuration },
          t.heroStart
        );
      }

      // Reveal pure #000 gallery layer right as cards begin entering
      if (galleryLayer) {
        tl.to(
          galleryLayer,
          { opacity: 1, duration: t.galleryRevealDuration },
          t.galleryRevealAt
        );
      }

      // 0.25 - 0.60: Four cards & synchronized T R E K letters enter into zig-zag positions
      cards.forEach((card, index) => {
        const startAt = t.cardsStart + index * t.cardStagger;
        const targetY = zigZag[index] ?? 0;

        tl.to(
          card,
          {
            opacity: 1,
            y: targetY,
            duration: t.cardDuration,
          },
          startAt
        );

        const letter = letters[index];
        if (letter) {
          tl.to(
            letter,
            {
              opacity: t.letterEndOpacity,
              y: 0,
              duration: t.cardDuration,
            },
            startAt
          );
        }
      });

      // 0.55 - 0.80: Centered trail paragraph reveal
      if (paragraph) {
        tl.to(
          paragraph,
          {
            opacity: 1,
            y: 0,
            duration: t.paragraphDuration,
          },
          t.paragraphStart
        );
      }

      // 0.80 - 1.00: Hold final composition cleanly before releasing pin
      tl.to({}, { duration: t.holdDuration }, t.holdStart);

      return () => {
        tl.scrollTrigger?.kill();
        tl.kill();
        if (galleryLayer) {
          galleryLayer.style.pointerEvents = '';
        }
        if (isMobile) {
          ScrollTrigger.normalizeScroll(false);
        }
      };
    };

    mm.add('(min-width: 1025px) and (prefers-reduced-motion: no-preference)', () =>
      buildPinnedTimeline('desktop')
    );

    mm.add(
      '(min-width: 640px) and (max-width: 1024px) and (prefers-reduced-motion: no-preference)',
      () => buildPinnedTimeline('tablet')
    );

    mm.add('(max-width: 639px) and (prefers-reduced-motion: no-preference)', () =>
      buildPinnedTimeline('mobile')
    );

    // Reduced-motion mode: no pin, no scrub; hero & gallery stacked normally with simple fade-in on view
    mm.add('(prefers-reduced-motion: reduce)', () => {
      const fadeTargets = [galleryLayer, ...cards, paragraph].filter(Boolean) as HTMLElement[];

      if (typeof IntersectionObserver === 'undefined') {
        fadeTargets.forEach((el) => {
          el.style.opacity = '1';
        });
        return;
      }

      fadeTargets.forEach((el) => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 400ms ease';
      });

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              (entry.target as HTMLElement).style.opacity = '1';
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );

      fadeTargets.forEach((el) => observer.observe(el));

      return () => {
        observer.disconnect();
        fadeTargets.forEach((el) => {
          el.style.opacity = '';
          el.style.transition = '';
        });
      };
    });

    // Refresh ScrollTrigger after MainLayout's 240ms entry transform settles and on resize
    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 320);

    let resizeRaf = 0;
    const handleResize = () => {
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    };

    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.clearTimeout(refreshTimer);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      window.removeEventListener('resize', handleResize);
      mm.revert();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      ScrollTrigger.normalizeScroll(false);
    };
  }, [
    refs.sectionRef,
    refs.heroImageRef,
    refs.overlayRef,
    refs.heroWordRef,
    refs.chromeTopRef,
    refs.chromeBottomRef,
    refs.galleryLayerRef,
    refs.cardRefs,
    refs.letterRefs,
    refs.paragraphRef,
  ]);

  const refreshScrollTriggers = () => {
    ScrollTrigger.refresh();
  };

  return { prefersReducedMotion, refreshScrollTriggers };
}

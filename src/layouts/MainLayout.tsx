import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

export interface MainLayoutSeoMeta {
  ogType?: 'website' | 'article';
  keywords?: string[];
  author?: string;
  image?: string;
  imageAlt?: string;
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  tags?: string[];
  robots?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  twitterCard?: 'summary' | 'summary_large_image';
}

interface MainLayoutProps {
  title: string;
  description: string;
  seo?: MainLayoutSeoMeta;
  structuredData?: Record<string, unknown>;
  children: React.ReactNode;
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string | undefined) {
  const selector = `meta[${attr}="${key}"]`;
  const existing = document.querySelector(selector);
  if (!content || !content.trim()) {
    if (existing && existing.getAttribute('data-dynamic-seo') === 'true') {
      existing.remove();
    }
    return;
  }
  const el = existing || document.createElement('meta');
  if (!existing) {
    el.setAttribute(attr, key);
    el.setAttribute('data-dynamic-seo', 'true');
    document.head.appendChild(el);
  }
  el.setAttribute('content', content.trim());
}

export function MainLayout({ title, description, seo, structuredData, children }: MainLayoutProps) {
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    document.title = title;
    const currentUrl = `${window.location.origin}${location.pathname}`;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    const effectiveOgTitle = seo?.ogTitle?.trim() || title;
    const effectiveOgDesc = seo?.ogDescription?.trim() || description;
    const effectiveTwitterCard =
      seo?.twitterCard === 'summary' ? 'summary' : 'summary_large_image';

    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', effectiveOgTitle);
    setMeta('meta[property="og:description"]', effectiveOgDesc);
    setMeta('meta[property="og:type"]', seo?.ogType || 'website');
    setMeta('meta[name="twitter:title"]', effectiveOgTitle);
    setMeta('meta[name="twitter:description"]', effectiveOgDesc);
    upsertMetaTag('name', 'twitter:card', effectiveTwitterCard);

    upsertMetaTag(
      'name',
      'keywords',
      seo?.keywords && seo.keywords.length > 0 ? seo.keywords.join(', ') : undefined
    );
    upsertMetaTag('name', 'author', seo?.author);
    upsertMetaTag('name', 'robots', seo?.robots);

    const DEFAULT_OG_PATH = '/src/assets/images/og_social_card_1796923290505.jpg';
    const rawImg = seo?.image?.trim() || '';
    const fsMediaMatch = /^firestore-media:\/\/([a-zA-Z0-9_-]{2,128})$/.exec(rawImg);
    const resolvedImage = fsMediaMatch
      ? `${window.location.origin}/api/media/${encodeURIComponent(fsMediaMatch[1])}`
      : rawImg && /^https?:\/\//i.test(rawImg)
        ? rawImg
        : rawImg && rawImg.startsWith('/')
          ? `${window.location.origin}${rawImg}`
          : `${window.location.origin}${DEFAULT_OG_PATH}`;

    upsertMetaTag('property', 'og:image', resolvedImage);
    upsertMetaTag(
      'property',
      'og:image:alt',
      seo?.imageAlt || `${title} — The Manish Experience`
    );
    upsertMetaTag('name', 'twitter:image', resolvedImage);
    upsertMetaTag(
      'name',
      'twitter:image:alt',
      seo?.imageAlt || `${title} — The Manish Experience`
    );

    upsertMetaTag('property', 'article:published_time', seo?.publishedTime);
    upsertMetaTag('property', 'article:modified_time', seo?.modifiedTime);
    upsertMetaTag('property', 'article:section', seo?.section);
    upsertMetaTag('property', 'article:author', seo?.ogType === 'article' ? seo?.author : undefined);

    // Clear previous dynamic article:tag metas before inserting current article tags
    document
      .querySelectorAll('meta[property="article:tag"][data-dynamic-seo="true"]')
      .forEach((node) => node.remove());
    if (seo?.tags && seo.tags.length > 0) {
      seo.tags.slice(0, 12).forEach((tag) => {
        const cleaned = tag.trim();
        if (!cleaned) return;
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'article:tag');
        meta.setAttribute('content', cleaned);
        meta.setAttribute('data-dynamic-seo', 'true');
        document.head.appendChild(meta);
      });
    }

    const customCanonical =
      seo?.canonicalUrl?.trim() && /^https?:\/\//i.test(seo.canonicalUrl.trim())
        ? seo.canonicalUrl.trim()
        : undefined;
    const resolvedCanonical = customCanonical || currentUrl;

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', resolvedCanonical);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', resolvedCanonical);
  }, [title, description, seo, location.pathname]);

  useEffect(() => {
    const scriptId = 'page-structured-data-jsonld';
    const existingScript = document.getElementById(scriptId);

    if (!structuredData) {
      if (existingScript) existingScript.remove();
      return;
    }

    const script = existingScript || document.createElement('script');
    script.id = scriptId;
    script.setAttribute('type', 'application/ld+json');
    const hasGraph = Array.isArray(structuredData['@graph']);
    const payload = hasGraph
      ? {
          '@context': 'https://schema.org',
          ...structuredData,
        }
      : {
          '@context': 'https://schema.org',
          url: `${window.location.origin}${location.pathname}`,
          ...structuredData,
        };
    script.textContent = JSON.stringify(payload);
    if (!existingScript) {
      document.head.appendChild(script);
    }

    return () => {
      const node = document.getElementById(scriptId);
      if (node) node.remove();
    };
  }, [structuredData, location.pathname]);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname, location.hash, shouldReduceMotion]);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <Header />

      <motion.main
        id="main-content"
        key={location.pathname}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1"
      >
        {children}
      </motion.main>

      <Footer />
    </div>
  );
}

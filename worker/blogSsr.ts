import type {
  CfHtmlRewriterConstructor,
  CfHtmlRewriterElement,
  WorkerBlogPost,
  WorkerEnv,
  WorkerSitemapBlogEntry,
} from './types';
import { fetchBlogPostBySlug, fetchPublishedBlogEntries } from './firestore';
import {
  renderBlogArticleHtml,
  renderBlogIndexHtml,
  renderBlogNotFoundHtml,
} from './markdownHtml';
import {
  BRAND_TITLE,
  DEFAULT_OG_IMAGE_PATH,
  DEFAULT_SITE_DESCRIPTION,
  OWNER_NAME,
  escapeHtmlAttr,
  isSafeHttpUrl,
  isValidDocId,
  resolvePublicImageUrl,
  safeJsonLdStringify,
} from './utils';

interface EdgePageSeoConfig {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'article';
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogImageAlt: string;
  twitterCard: 'summary' | 'summary_large_image';
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  tags?: string[];
  structuredData?: Record<string, unknown>;
  rootHtml: string;
  status: number;
  cacheControl: string;
}

/**
 * Fetches the built SPA index.html from the Cloudflare ASSETS binding safely.
 * Requests `/` (instead of `/index.html`) to avoid Cloudflare's default `html_handling`
 * 307 redirect from `/index.html` -> `/`, and follows one same-origin redirect if present.
 */
async function fetchSpaShell(request: Request, env: WorkerEnv): Promise<Response | null> {
  const rootUrl = new URL('/', request.url);
  const firstRes = await env.ASSETS.fetch(
    new Request(rootUrl.toString(), {
      method: 'GET',
      headers: { Accept: 'text/html' },
    })
  );

  if (firstRes.status >= 300 && firstRes.status < 400) {
    const location = firstRes.headers.get('Location');
    if (location) {
      const nextUrl = new URL(location, rootUrl);
      if (nextUrl.origin === rootUrl.origin) {
        const secondRes = await env.ASSETS.fetch(
          new Request(nextUrl.toString(), {
            method: 'GET',
            headers: { Accept: 'text/html' },
          })
        );
        if (secondRes.ok) return secondRes;
      }
    }
  }

  return firstRes.ok ? firstRes : null;
}

function buildExtraHeadTags(config: EdgePageSeoConfig): string {
  const tags: string[] = [
    `<link rel="canonical" href="${escapeHtmlAttr(config.canonicalUrl)}" />`,
    `<meta name="robots" content="${escapeHtmlAttr(config.robots)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(config.canonicalUrl)}" />`,
  ];

  if (config.author) {
    tags.push(`<meta name="author" content="${escapeHtmlAttr(config.author)}" />`);
  }
  if (config.publishedTime) {
    tags.push(
      `<meta property="article:published_time" content="${escapeHtmlAttr(
        config.publishedTime
      )}" data-dynamic-seo="true" />`
    );
  }
  if (config.modifiedTime) {
    tags.push(
      `<meta property="article:modified_time" content="${escapeHtmlAttr(
        config.modifiedTime
      )}" data-dynamic-seo="true" />`
    );
  }
  if (config.section) {
    tags.push(
      `<meta property="article:section" content="${escapeHtmlAttr(
        config.section
      )}" data-dynamic-seo="true" />`
    );
  }
  if (config.tags && config.tags.length > 0) {
    for (const tag of config.tags.slice(0, 8)) {
      tags.push(
        `<meta property="article:tag" content="${escapeHtmlAttr(tag)}" data-dynamic-seo="true" />`
      );
    }
  }
  if (config.structuredData) {
    tags.push(
      `<script id="page-structured-data-jsonld" type="application/ld+json">${safeJsonLdStringify(
        config.structuredData
      )}</script>`
    );
  }

  return `\n    ${tags.join('\n    ')}\n  `;
}

/**
 * Rewrites the SPA index.html using Cloudflare's native streaming HTMLRewriter.
 * Includes a deterministic fallback only when executed outside the Workers runtime (e.g. local Node tests).
 */
async function transformSpaShell(
  shellResponse: Response,
  config: EdgePageSeoConfig
): Promise<Response> {
  const extraHeadHtml = buildExtraHeadTags(config);
  const responseHeaders = new Headers(shellResponse.headers);
  responseHeaders.set('Content-Type', 'text/html; charset=utf-8');
  responseHeaders.set('Cache-Control', config.cacheControl);
  responseHeaders.set('X-Content-Type-Options', 'nosniff');
  responseHeaders.delete('Content-Length');
  responseHeaders.delete('ETag');

  const NativeHtmlRewriter = (
    globalThis as unknown as { HTMLRewriter?: CfHtmlRewriterConstructor }
  ).HTMLRewriter;

  if (typeof NativeHtmlRewriter === 'function') {
    const baseResponse = new Response(shellResponse.body, {
      status: config.status,
      headers: responseHeaders,
    });

    const rewriter = new NativeHtmlRewriter()
      .on('title', {
        element(el: CfHtmlRewriterElement) {
          el.setInnerContent(config.title);
        },
      })
      .on('meta[name="description"]', {
        element(el: CfHtmlRewriterElement) {
          el.setAttribute('content', config.description);
        },
      })
      .on('meta[property="og:title"]', {
        element(el: CfHtmlRewriterElement) {
          el.setAttribute('content', config.ogTitle);
        },
      })
      .on('meta[property="og:description"]', {
        element(el: CfHtmlRewriterElement) {
          el.setAttribute('content', config.ogDescription);
        },
      })
      .on('meta[property="og:type"]', {
        element(el: CfHtmlRewriterElement) {
          el.setAttribute('content', config.ogType);
        },
      })
      .on('meta[property="og:image"]', {
        element(el: CfHtmlRewriterElement) {
          el.setAttribute('content', config.ogImage);
        },
      })
      .on('meta[property="og:image:alt"]', {
        element(el: CfHtmlRewriterElement) {
          el.setAttribute('content', config.ogImageAlt);
        },
      })
      .on('meta[name="twitter:card"]', {
        element(el: CfHtmlRewriterElement) {
          el.setAttribute('content', config.twitterCard);
        },
      })
      .on('meta[name="twitter:title"]', {
        element(el: CfHtmlRewriterElement) {
          el.setAttribute('content', config.ogTitle);
        },
      })
      .on('meta[name="twitter:description"]', {
        element(el: CfHtmlRewriterElement) {
          el.setAttribute('content', config.ogDescription);
        },
      })
      .on('meta[name="twitter:image"]', {
        element(el: CfHtmlRewriterElement) {
          el.setAttribute('content', config.ogImage);
        },
      })
      .on('head', {
        element(el: CfHtmlRewriterElement) {
          el.append(extraHeadHtml, { html: true });
        },
      })
      .on('div#root', {
        element(el: CfHtmlRewriterElement) {
          el.setInnerContent(config.rootHtml, { html: true });
        },
      });

    return rewriter.transform(baseResponse);
  }

  // Fallback for local Node verification where global HTMLRewriter is unavailable
  const rawHtml = await shellResponse.text();
  const safeTitle = escapeHtmlAttr(config.title);
  const safeDesc = escapeHtmlAttr(config.description);
  const safeOgTitle = escapeHtmlAttr(config.ogTitle);
  const safeOgDesc = escapeHtmlAttr(config.ogDescription);
  const safeImage = escapeHtmlAttr(config.ogImage);
  const safeImageAlt = escapeHtmlAttr(config.ogImageAlt);

  const rewritten = rawHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${safeOgTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${safeOgDesc}" />`
    )
    .replace(
      /<meta\s+property="og:type"[\s\S]*?\/>/i,
      `<meta property="og:type" content="${config.ogType}" />`
    )
    .replace(
      /<meta\s+property="og:image"[\s\S]*?\/>/i,
      `<meta property="og:image" content="${safeImage}" />`
    )
    .replace(
      /<meta\s+property="og:image:alt"[\s\S]*?\/>/i,
      `<meta property="og:image:alt" content="${safeImageAlt}" />`
    )
    .replace(
      /<meta\s+name="twitter:card"[\s\S]*?\/>/i,
      `<meta name="twitter:card" content="${config.twitterCard}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${safeOgTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${safeOgDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
      `<meta name="twitter:image" content="${safeImage}" />`
    )
    .replace(/<\/head>/i, `${extraHeadHtml}</head>`)
    .replace(/<div id="root"><\/div>/i, `<div id="root">${config.rootHtml}</div>`);

  return new Response(rewritten, {
    status: config.status,
    headers: responseHeaders,
  });
}

function buildBlogPostStructuredData(
  post: WorkerBlogPost,
  canonicalUrl: string,
  description: string,
  ogImage: string,
  baseUrl: string
): Record<string, unknown> {
  const datePublished = post.publishedDate || undefined;
  const dateModified = post.updatedDate || datePublished;
  const keywords = Array.from(
    new Set([post.focusKeyword, ...post.secondaryKeywords, ...post.tags].filter(Boolean))
  ).join(', ');

  const authorNode: Record<string, unknown> = {
    '@type': 'Person',
    name: post.author || OWNER_NAME,
  };
  if (post.authorBio) {
    authorNode.description = post.authorBio;
  }

  const blogPostingNode: Record<string, unknown> = {
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    image: [ogImage],
    author: authorNode,
    publisher: {
      '@type': 'Person',
      name: OWNER_NAME,
    },
    articleSection: post.category || 'Editorial',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    url: canonicalUrl,
  };
  if (datePublished) blogPostingNode.datePublished = datePublished;
  if (dateModified) blogPostingNode.dateModified = dateModified;
  if (keywords) blogPostingNode.keywords = keywords;

  const breadcrumbNode: Record<string, unknown> = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${baseUrl}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: canonicalUrl },
    ],
  };

  const graph: Array<Record<string, unknown>> = [blogPostingNode, breadcrumbNode];

  if (post.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: post.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

/**
 * Handles GET/HEAD `/blog/:slug`:
 * - Fetches live post from Firestore REST API
 * - Returns genuine HTTP 404 for unknown, draft, scheduled, or archived slugs
 * - Injects SEO meta, OpenGraph/Twitter tags, JSON-LD, and full readable <article> HTML via HTMLRewriter
 */
export async function handleBlogPostRoute(
  request: Request,
  env: WorkerEnv,
  baseUrl: string,
  rawSlug: string
): Promise<Response> {
  let slug = '';
  try {
    slug = decodeURIComponent(rawSlug).trim();
  } catch {
    slug = '';
  }

  const shell = await fetchSpaShell(request, env);
  if (!shell) {
    return env.ASSETS.fetch(request);
  }

  const post = isValidDocId(slug) ? await fetchBlogPostBySlug(env, slug) : null;

  if (!post) {
    const safeSlugLabel = slug || 'unknown';
    const defaultImage = `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`;
    return transformSpaShell(shell, {
      title: `Article Not Found — ${BRAND_TITLE}`,
      description: 'The requested article could not be found.',
      canonicalUrl: `${baseUrl}/blog`,
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogTitle: `Article Not Found — ${BRAND_TITLE}`,
      ogDescription: 'The requested article could not be found.',
      ogImage: defaultImage,
      ogImageAlt: BRAND_TITLE,
      twitterCard: 'summary_large_image',
      rootHtml: renderBlogNotFoundHtml(safeSlugLabel),
      status: 404,
      cacheControl: 'no-store',
    });
  }

  const defaultCanonical = `${baseUrl}/blog/${encodeURIComponent(post.slug)}`;
  const canonicalUrl =
    post.canonicalUrl && isSafeHttpUrl(post.canonicalUrl) ? post.canonicalUrl : defaultCanonical;

  const pageTitle = post.seoTitle || `${post.title} — ${OWNER_NAME}`;
  const description =
    post.metaDescription ||
    post.cardExcerpt ||
    post.introduction.replace(/\s+/g, ' ').trim().slice(0, 160) ||
    DEFAULT_SITE_DESCRIPTION;

  const ogTitle = post.ogTitle || post.seoTitle || post.title;
  const ogDescription = post.ogDescription || description;
  const ogImage = resolvePublicImageUrl(post.ogImageUrl || post.featuredImageUrl, baseUrl);
  const ogImageAlt = post.featuredImageAlt || post.title;

  const shouldNoindex = post.noindex === true || post.status === 'unlisted';
  const robots = shouldNoindex ? 'noindex, nofollow' : 'index,follow';

  const structuredData = buildBlogPostStructuredData(
    post,
    canonicalUrl,
    description,
    ogImage,
    baseUrl
  );

  return transformSpaShell(shell, {
    title: pageTitle,
    description,
    canonicalUrl,
    robots,
    ogType: 'article',
    ogTitle,
    ogDescription,
    ogImage,
    ogImageAlt,
    twitterCard: post.twitterCard,
    author: post.author || OWNER_NAME,
    publishedTime: post.publishedDate || undefined,
    modifiedTime: post.updatedDate || post.publishedDate || undefined,
    section: post.category || 'Editorial',
    tags: post.tags,
    structuredData,
    rootHtml: renderBlogArticleHtml(post, baseUrl),
    status: 200,
    cacheControl: 'public, max-age=300, s-maxage=3600',
  });
}

/**
 * Handles GET/HEAD `/blog` index page with blog-specific metadata and crawlable article links.
 */
export async function handleBlogIndexRoute(
  request: Request,
  env: WorkerEnv,
  baseUrl: string
): Promise<Response> {
  const [shell, entries] = await Promise.all([
    fetchSpaShell(request, env),
    fetchPublishedBlogEntries(env),
  ]);

  if (!shell) {
    return env.ASSETS.fetch(request);
  }

  const publishedEntries: WorkerSitemapBlogEntry[] = entries ?? [];
  const defaultImage = `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`;
  const title = `Blog — ${OWNER_NAME} | ${BRAND_TITLE}`;
  const description =
    'Long-form technical articles, deep dives, product design guides, and engineering essays by Manish Kumar Kashyap.';

  const structuredData: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: `${BRAND_TITLE} Blog`,
    description,
    url: `${baseUrl}/blog`,
    author: {
      '@type': 'Person',
      name: OWNER_NAME,
    },
    blogPost: publishedEntries.slice(0, 20).map((entry) => ({
      '@type': 'BlogPosting',
      headline: entry.title,
      description: entry.description,
      url: `${baseUrl}/blog/${encodeURIComponent(entry.slug)}`,
      datePublished: entry.publishedDate || entry.lastmod,
    })),
  };

  return transformSpaShell(shell, {
    title,
    description,
    canonicalUrl: `${baseUrl}/blog`,
    robots: 'index,follow',
    ogType: 'website',
    ogTitle: title,
    ogDescription: description,
    ogImage: defaultImage,
    ogImageAlt: `${BRAND_TITLE} — Editorial Blog`,
    twitterCard: 'summary_large_image',
    structuredData,
    rootHtml: renderBlogIndexHtml(publishedEntries, baseUrl),
    status: 200,
    cacheControl: 'public, max-age=300, s-maxage=1800',
  });
}

import type { WorkerEnv, WorkerSitemapBlogEntry } from './types';
import {
  fetchPublishedBlogEntries,
  fetchPublishedCollectionSlugs,
} from './firestore';
import {
  BRAND_TITLE,
  DEFAULT_SITE_DESCRIPTION,
  OWNER_NAME,
  escapeXml,
  toRfc2822Date,
} from './utils';

const FALLBACK_PROJECT_SLUGS = [
  'the-manish-experience-v1',
  'ecoware-venture-study',
  'community-social-impact-initiative',
];

const FALLBACK_JOURNAL_SLUGS = [
  'designing-a-quiet-digital-home',
  'mountain-trails-and-summit-log',
  'botanical-architectural-sketch-study',
  'v1-platform-launch-note',
  'field-notes-and-quiet-moments',
  'behind-the-scenes-journal-curation',
];

const FALLBACK_HIKING_SLUGS = ['mountain-summit-log-template'];

const MAX_RSS_ITEMS = 20;

export function handleRobotsTxt(baseUrl: string): Response {
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function handleSitemapXml(env: WorkerEnv, baseUrl: string): Promise<Response> {
  const [blogEntriesRes, projectSlugsRes, journalSlugsRes, hikingSlugsRes] = await Promise.all([
    fetchPublishedBlogEntries(env),
    fetchPublishedCollectionSlugs(env, 'projects'),
    fetchPublishedCollectionSlugs(env, 'journal'),
    fetchPublishedCollectionSlugs(env, 'hiking'),
  ]);

  const blogEntries: WorkerSitemapBlogEntry[] = blogEntriesRes ?? [];
  const projectSlugs =
    projectSlugsRes && projectSlugsRes.length > 0 ? projectSlugsRes : FALLBACK_PROJECT_SLUGS;
  const journalSlugs =
    journalSlugsRes && journalSlugsRes.length > 0 ? journalSlugsRes : FALLBACK_JOURNAL_SLUGS;
  const hikingSlugs =
    hikingSlugsRes && hikingSlugsRes.length > 0 ? hikingSlugsRes : FALLBACK_HIKING_SLUGS;

  const latestBlogLastmod = blogEntries[0]?.lastmod;

  const urls: Array<{ loc: string; priority: string; lastmod?: string; changefreq?: string }> = [
    { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'weekly', lastmod: latestBlogLastmod },
    { loc: `${baseUrl}/blog`, priority: '0.95', changefreq: 'daily', lastmod: latestBlogLastmod },
    { loc: `${baseUrl}/work`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${baseUrl}/journal`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${baseUrl}/hiking`, priority: '0.9', changefreq: 'monthly' },
    { loc: `${baseUrl}/about`, priority: '0.8', changefreq: 'monthly' },
    { loc: `${baseUrl}/contact`, priority: '0.8', changefreq: 'monthly' },
    ...blogEntries.map((entry) => ({
      loc: `${baseUrl}/blog/${encodeURIComponent(entry.slug)}`,
      priority: '0.85',
      lastmod: entry.lastmod,
      changefreq: 'weekly',
    })),
    ...projectSlugs.map((slug) => ({
      loc: `${baseUrl}/work/${encodeURIComponent(slug)}`,
      priority: '0.8',
    })),
    ...journalSlugs.map((slug) => ({
      loc: `${baseUrl}/journal/${encodeURIComponent(slug)}`,
      priority: '0.7',
    })),
    ...hikingSlugs.map((slug) => ({
      loc: `${baseUrl}/hiking/${encodeURIComponent(slug)}`,
      priority: '0.7',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((entry) => {
    const lines = ['  <url>', `    <loc>${escapeXml(entry.loc)}</loc>`];
    if (entry.lastmod) lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    if (entry.changefreq) lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
    lines.push(`    <priority>${entry.priority}</priority>`, '  </url>');
    return lines.join('\n');
  })
  .join('\n')}
</urlset>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=1800',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function handleRssXml(env: WorkerEnv, baseUrl: string): Promise<Response> {
  const blogEntries = (await fetchPublishedBlogEntries(env)) ?? [];
  const latestPosts = blogEntries.slice(0, MAX_RSS_ITEMS);

  const itemsXml = latestPosts
    .map((entry) => {
      const link = `${baseUrl}/blog/${encodeURIComponent(entry.slug)}`;
      const pubDate = toRfc2822Date(entry.publishedDate || entry.lastmod);
      const description = entry.description || DEFAULT_SITE_DESCRIPTION;

      const lines = [
        '    <item>',
        `      <title>${escapeXml(entry.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <description>${escapeXml(description)}</description>`,
      ];
      if (entry.category) {
        lines.push(`      <category>${escapeXml(entry.category)}</category>`);
      }
      lines.push('    </item>');
      return lines.join('\n');
    })
    .join('\n');

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${OWNER_NAME} — ${BRAND_TITLE} Blog`)}</title>
    <link>${escapeXml(`${baseUrl}/blog`)}</link>
    <description>${escapeXml(DEFAULT_SITE_DESCRIPTION)}</description>
    <language>en-us</language>
    <atom:link href="${escapeXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;

  return new Response(rssXml, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=1800',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function handleLlmsTxt(env: WorkerEnv, baseUrl: string): Promise<Response> {
  const blogEntries = (await fetchPublishedBlogEntries(env)) ?? [];

  const lines: string[] = [
    `# ${BRAND_TITLE} (${OWNER_NAME})`,
    '',
    `> ${DEFAULT_SITE_DESCRIPTION}`,
    '',
    '## Core Sections',
    `- [Home](${baseUrl}/): Overview of work, blog essays, journal notes, and mountain logs.`,
    `- [Blog](${baseUrl}/blog): Long-form articles, deep dives, and editorial writing.`,
    `- [Work & Case Studies](${baseUrl}/work): Software engineering projects, products, and initiatives.`,
    `- [Journal](${baseUrl}/journal): Personal essays, reflections, and creative notes.`,
    `- [Hiking & Mountain Log](${baseUrl}/hiking): Trail logs, elevation notes, and summit stories.`,
    `- [About](${baseUrl}/about): Background, education, and craft philosophy.`,
    `- [RSS Feed](${baseUrl}/rss.xml): Latest 20 published blog articles in RSS 2.0 format.`,
    `- [XML Sitemap](${baseUrl}/sitemap.xml): Complete machine-readable site index.`,
    '',
    '## Published Blog Articles',
  ];

  if (blogEntries.length === 0) {
    lines.push('- No published articles available yet.');
  } else {
    for (const entry of blogEntries) {
      const url = `${baseUrl}/blog/${encodeURIComponent(entry.slug)}`;
      const summary = (entry.description || 'Article on The Manish Experience.')
        .replace(/\s+/g, ' ')
        .trim();
      const dateSuffix = entry.publishedDate ? ` (${entry.publishedDate})` : '';
      lines.push(`- [${entry.title}](${url})${dateSuffix}: ${summary}`);
    }
  }

  lines.push('');

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=1800',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

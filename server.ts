import express from 'express';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const DEFAULT_PROJECT_SLUGS = [
  'the-manish-experience-v1',
  'ecoware-venture-study',
  'community-social-impact-initiative',
];

const DEFAULT_JOURNAL_SLUGS = [
  'designing-a-quiet-digital-home',
  'mountain-trails-and-summit-log',
  'botanical-architectural-sketch-study',
  'v1-platform-launch-note',
  'field-notes-and-quiet-moments',
  'behind-the-scenes-journal-curation',
];

const DEFAULT_HIKING_SLUGS = ['mountain-summit-log-template'];

const DEFAULT_BLOG_ENTRIES: Array<{ slug: string; lastmod?: string }> = [
  { slug: 'building-an-seo-ready-personal-blog-architecture', lastmod: '2026-12-06' },
  { slug: 'designing-calm-digital-products-for-real-people', lastmod: '2026-12-02' },
];

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const OWNER_EMAIL = 'manishkumarkashyap14@gmail.com';

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
  firestoreDatabaseId?: string;
}

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseConfig: FirebaseAppletConfig = {};
try {
  if (fs.existsSync(firebaseConfigPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
  }
} catch {
  firebaseConfig = {};
}
const firebaseApiKey = typeof firebaseConfig.apiKey === 'string' ? firebaseConfig.apiKey : '';

const VALID_ENQUIRY_TYPES = new Set([
  'Professional Opportunity',
  'Project Collaboration',
  'Business Enquiry',
  'Community Initiative',
  'General Conversation',
]);

// Proxy-aware in-memory rate limiter with periodic pruning & size cap
const rateLimitWindowMs = 15 * 60 * 1000;
const maxRequestsPerWindow = 8;
const MAX_TRACKED_IPS = 5000;
const ipRequests = new Map<string, number[]>();

function pruneRateLimitMap(now: number) {
  for (const [ip, timestamps] of ipRequests.entries()) {
    const active = timestamps.filter((ts) => now - ts < rateLimitWindowMs);
    if (active.length === 0) {
      ipRequests.delete(ip);
    } else {
      ipRequests.set(ip, active);
    }
  }
  if (ipRequests.size > MAX_TRACKED_IPS) {
    const excess = ipRequests.size - MAX_TRACKED_IPS;
    let removed = 0;
    for (const key of ipRequests.keys()) {
      ipRequests.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

setInterval(() => pruneRateLimitMap(Date.now()), 5 * 60 * 1000).unref();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (ipRequests.size > MAX_TRACKED_IPS) {
    pruneRateLimitMap(now);
  }
  const history = (ipRequests.get(ip) || []).filter((ts) => now - ts < rateLimitWindowMs);
  if (history.length >= maxRequestsPerWindow) {
    ipRequests.set(ip, history);
    return true;
  }
  history.push(now);
  ipRequests.set(ip, history);
  return false;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

// Verify binary file signature (magic bytes) for PNG, JPEG, and WebP
function isValidImageSignature(buffer: Buffer, mime: string): boolean {
  if (buffer.length < 12) return false;
  if (mime === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function assertInsideDir(targetPath: string, baseDir: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Invalid file path outside allowed directory.');
  }
  return resolvedTarget;
}

async function verifyAdminRequest(req: express.Request): Promise<{ ok: boolean; error?: string }> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { ok: false, error: 'Missing Authorization Bearer token.' };
  }
  if (!firebaseApiKey) {
    return { ok: false, error: 'Firebase API key is not configured on the server.' };
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
      }
    );
    if (!lookupRes.ok) {
      return { ok: false, error: 'Invalid or expired authentication token.' };
    }
    const data = await lookupRes.json();
    const user = Array.isArray(data.users) ? data.users[0] : null;
    if (!user || user.email !== OWNER_EMAIL || user.emailVerified !== true) {
      return { ok: false, error: 'Forbidden: verified owner account required.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to verify authentication token.' };
  }
}

function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function sanitizeSlug(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 80) || 'asset';
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface SitemapBlogEntry {
  slug: string;
  lastmod?: string;
}

// Cached published slugs for dynamic sitemap.xml (30-second TTL + instant invalidation on CMS writes)
let sitemapSlugCache: {
  expiresAt: number;
  projectSlugs: string[];
  journalSlugs: string[];
  hikingSlugs: string[];
  blogEntries: SitemapBlogEntry[];
} | null = null;

async function fetchPublishedSlugsFromFirestore(
  collectionName: 'projects' | 'journal' | 'hiking'
): Promise<string[] | null> {
  if (!firebaseConfig.projectId || !firebaseConfig.firestoreDatabaseId || !firebaseApiKey) {
    return null;
  }
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents:runQuery?key=${encodeURIComponent(firebaseApiKey)}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: collectionName }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          select: { fields: [{ fieldPath: 'slug' }] },
        },
      }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      document?: { name?: string; fields?: { slug?: { stringValue?: string } } };
    }>;
    const slugs: string[] = [];
    for (const row of rows) {
      const slug =
        row.document?.fields?.slug?.stringValue ||
        row.document?.name?.split('/').pop() ||
        '';
      if (/^[a-zA-Z0-9_-]{2,128}$/.test(slug)) {
        slugs.push(slug);
      }
    }
    return slugs;
  } catch {
    return null;
  }
}

async function fetchPublishedBlogEntriesFromFirestore(): Promise<SitemapBlogEntry[] | null> {
  if (!firebaseConfig.projectId || !firebaseConfig.firestoreDatabaseId || !firebaseApiKey) {
    return null;
  }
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents:runQuery?key=${encodeURIComponent(firebaseApiKey)}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'blogPosts' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          select: {
            fields: [
              { fieldPath: 'slug' },
              { fieldPath: 'updatedDate' },
              { fieldPath: 'publishedDate' },
            ],
          },
        },
      }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      document?: {
        name?: string;
        updateTime?: string;
        fields?: {
          slug?: { stringValue?: string };
          updatedDate?: { stringValue?: string };
          publishedDate?: { stringValue?: string };
        };
      };
    }>;
    const entries: SitemapBlogEntry[] = [];
    for (const row of rows) {
      const slug =
        row.document?.fields?.slug?.stringValue ||
        row.document?.name?.split('/').pop() ||
        '';
      if (!/^[a-zA-Z0-9_-]{2,128}$/.test(slug)) continue;
      const rawDate =
        row.document?.fields?.updatedDate?.stringValue ||
        row.document?.fields?.publishedDate?.stringValue ||
        row.document?.updateTime?.slice(0, 10) ||
        undefined;
      const lastmod = rawDate && /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : undefined;
      entries.push({ slug, lastmod });
    }
    return entries;
  } catch {
    return null;
  }
}

async function getSitemapSlugs(): Promise<{
  projectSlugs: string[];
  journalSlugs: string[];
  hikingSlugs: string[];
  blogEntries: SitemapBlogEntry[];
}> {
  const now = Date.now();
  if (sitemapSlugCache && sitemapSlugCache.expiresAt > now) {
    return {
      projectSlugs: sitemapSlugCache.projectSlugs,
      journalSlugs: sitemapSlugCache.journalSlugs,
      hikingSlugs: sitemapSlugCache.hikingSlugs,
      blogEntries: sitemapSlugCache.blogEntries,
    };
  }

  const [fsProjects, fsJournal, fsHiking, fsBlog] = await Promise.all([
    fetchPublishedSlugsFromFirestore('projects'),
    fetchPublishedSlugsFromFirestore('journal'),
    fetchPublishedSlugsFromFirestore('hiking'),
    fetchPublishedBlogEntriesFromFirestore(),
  ]);

  const projectSlugs =
    fsProjects && fsProjects.length > 0 ? fsProjects : DEFAULT_PROJECT_SLUGS;
  const journalSlugs =
    fsJournal && fsJournal.length > 0 ? fsJournal : DEFAULT_JOURNAL_SLUGS;
  const hikingSlugs =
    fsHiking && fsHiking.length > 0 ? fsHiking : DEFAULT_HIKING_SLUGS;
  // If Firestore returned a valid list (even empty after admin deletes all), honor live DB; fallback only on network/config failure
  const blogEntries =
    fsBlog !== null ? (fsBlog.length > 0 ? fsBlog : DEFAULT_BLOG_ENTRIES) : DEFAULT_BLOG_ENTRIES;

  sitemapSlugCache = {
    expiresAt: now + 30 * 1000,
    projectSlugs,
    journalSlugs,
    hikingSlugs,
    blogEntries,
  };
  return { projectSlugs, journalSlugs, hikingSlugs, blogEntries };
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers (omits X-Frame-Options to remain compatible with preview iframes)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });

  app.use(compression());
  app.use(express.json({ limit: '10mb' }));

  const publicUploadsDir = path.resolve(__dirname, 'public/uploads');
  const publicResumeDir = path.resolve(__dirname, 'public/resume');
  ensureDir(publicUploadsDir);
  ensureDir(publicResumeDir);

  // Serve uploaded assets with appropriate cache lifetimes
  app.use(
    '/uploads',
    express.static(publicUploadsDir, {
      maxAge: '1d',
      etag: true,
    })
  );
  app.use(
    '/resume',
    express.static(publicResumeDir, {
      maxAge: '1h',
      etag: true,
    })
  );

  // Dynamic robots.txt with absolute Sitemap URL and explicit blog crawl access
  app.get('/robots.txt', (req, res) => {
    const configuredAppUrl = process.env.APP_URL?.trim().replace(/\/$/, '');
    const proto = req.protocol || 'https';
    const host = req.get('host') || `localhost:${PORT}`;
    const baseUrl = configuredAppUrl || `${proto}://${host}`;

    const robotsBody = [
      'User-agent: *',
      'Allow: /',
      'Allow: /blog',
      'Allow: /work',
      'Allow: /journal',
      'Allow: /hiking',
      'Disallow: /admin',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n');

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(robotsBody);
  });

  // Invalidate sitemap cache immediately when Admin publishes, updates, or deletes content
  app.post('/api/sitemap/invalidate', async (req, res) => {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.ok) {
      res.status(401).json({ ok: false, error: authCheck.error });
      return;
    }
    sitemapSlugCache = null;
    res.json({ ok: true });
  });

  // Dynamic XML Sitemap with absolute URLs, lastmod timestamps, and live published slugs
  app.get('/sitemap.xml', async (req, res) => {
    const configuredAppUrl = process.env.APP_URL?.trim().replace(/\/$/, '');
    const proto = req.protocol || 'https';
    const host = req.get('host') || `localhost:${PORT}`;
    const baseUrl = configuredAppUrl || `${proto}://${host}`;

    const { projectSlugs, journalSlugs, hikingSlugs, blogEntries } = await getSitemapSlugs();

    const urls: Array<{ loc: string; priority: string; lastmod?: string; changefreq?: string }> = [
      { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'weekly' },
      { loc: `${baseUrl}/blog`, priority: '0.95', changefreq: 'daily' },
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
    const lines = [`  <url>`, `    <loc>${escapeXml(entry.loc)}</loc>`];
    if (entry.lastmod) lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    if (entry.changefreq) lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
    lines.push(`    <priority>${entry.priority}</priority>`, `  </url>`);
    return lines.join('\n');
  })
  .join('\n')}
</urlset>
`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=30');
    res.send(xml);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'the-manish-experience' });
  });

  app.get('/api/resume-status', (_req, res) => {
    const resumePath = path.join(publicResumeDir, 'Manish-Kumar-Kashyap-Resume.pdf');
    const distResumePath = path.resolve(__dirname, 'dist/resume/Manish-Kumar-Kashyap-Resume.pdf');
    const available = fs.existsSync(resumePath) || fs.existsSync(distResumePath);
    let sizeBytes: number | null = null;
    if (fs.existsSync(resumePath)) {
      sizeBytes = fs.statSync(resumePath).size;
    }
    res.setHeader('Cache-Control', 'no-cache');
    res.json({
      available,
      downloadUrl: available ? '/resume/Manish-Kumar-Kashyap-Resume.pdf' : null,
      expectedPath: '/public/resume/Manish-Kumar-Kashyap-Resume.pdf',
      sizeBytes,
    });
  });

  app.get('/api/contact/status', (_req, res) => {
    const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
    res.json({
      configured: true,
      webhookConfigured: Boolean(webhookUrl),
      inboxPersistence: 'firestore',
      directEmail: OWNER_EMAIL,
    });
  });

  app.post('/api/contact', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'Too many requests from this address. Please wait a few minutes or email directly.',
      });
      return;
    }

    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const enquiryType = typeof body.enquiryType === 'string' ? body.enquiryType.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const honeypot = typeof body.companyWebsite === 'string' ? body.companyWebsite.trim() : '';
    const formLoadedAt = typeof body.formLoadedAt === 'number' ? body.formLoadedAt : 0;

    if (honeypot.length > 0) {
      res.status(400).json({ ok: false, error: 'Submission rejected by spam protection.' });
      return;
    }

    if (formLoadedAt > 0 && Date.now() - formLoadedAt < 1200) {
      res.status(400).json({
        ok: false,
        error: 'Please take a moment to review your message before submitting.',
      });
      return;
    }

    if (name.length < 2 || name.length > 120) {
      res.status(400).json({
        ok: false,
        error: 'Please provide your name (between 2 and 120 characters).',
      });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }

    if (!VALID_ENQUIRY_TYPES.has(enquiryType)) {
      res.status(400).json({ ok: false, error: 'Please select a valid enquiry type.' });
      return;
    }

    if (message.length < 10 || message.length > 4000) {
      res.status(400).json({
        ok: false,
        error: 'Please write a message between 10 and 4000 characters.',
      });
      return;
    }

    const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
    let webhookDelivered = false;
    if (webhookUrl) {
      try {
        const forwardRes = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name,
            email,
            enquiryType,
            message,
            source: 'The Manish Experience (V1)',
            submittedAt: new Date().toISOString(),
          }),
        });
        webhookDelivered = forwardRes.ok;
      } catch {
        webhookDelivered = false;
      }
    }

    res.json({
      ok: true,
      validated: true,
      webhookConfigured: Boolean(webhookUrl),
      webhookDelivered,
      message: 'Enquiry validated.',
    });
  });

  // Admin: Upload authentic Résumé PDF
  app.post('/api/admin/resume', async (req, res) => {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.ok) {
      res.status(401).json({ ok: false, error: authCheck.error });
      return;
    }

    const base64Pdf = typeof req.body?.base64Pdf === 'string' ? req.body.base64Pdf : '';
    const cleaned = base64Pdf.replace(/^data:application\/pdf;base64,/, '').trim();
    if (!cleaned) {
      res.status(400).json({ ok: false, error: 'Missing PDF data.' });
      return;
    }

    const buffer = Buffer.from(cleaned, 'base64');
    if (buffer.length > 6 * 1024 * 1024) {
      res.status(400).json({ ok: false, error: 'PDF must be 6 MB or smaller.' });
      return;
    }
    if (!buffer.subarray(0, 5).toString('ascii').startsWith('%PDF-')) {
      res.status(400).json({ ok: false, error: 'Uploaded file is not a valid PDF document.' });
      return;
    }

    const targetPath = assertInsideDir(
      path.join(publicResumeDir, 'Manish-Kumar-Kashyap-Resume.pdf'),
      publicResumeDir
    );
    fs.writeFileSync(targetPath, buffer);

    const distResumeDir = path.resolve(__dirname, 'dist/resume');
    if (fs.existsSync(path.resolve(__dirname, 'dist'))) {
      ensureDir(distResumeDir);
      const distTarget = assertInsideDir(
        path.join(distResumeDir, 'Manish-Kumar-Kashyap-Resume.pdf'),
        distResumeDir
      );
      fs.writeFileSync(distTarget, buffer);
    }

    res.json({
      ok: true,
      downloadUrl: '/resume/Manish-Kumar-Kashyap-Resume.pdf',
      sizeBytes: buffer.length,
    });
  });

  app.delete('/api/admin/resume', async (req, res) => {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.ok) {
      res.status(401).json({ ok: false, error: authCheck.error });
      return;
    }

    const targetPath = assertInsideDir(
      path.join(publicResumeDir, 'Manish-Kumar-Kashyap-Resume.pdf'),
      publicResumeDir
    );
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
    const distResumeDir = path.resolve(__dirname, 'dist/resume');
    const distPath = path.join(distResumeDir, 'Manish-Kumar-Kashyap-Resume.pdf');
    if (fs.existsSync(distPath)) {
      fs.unlinkSync(assertInsideDir(distPath, distResumeDir));
    }
    res.json({ ok: true });
  });

  // Admin: Upload authentic portrait or project/journal image with magic-byte validation
  app.post('/api/admin/media', async (req, res) => {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.ok) {
      res.status(401).json({ ok: false, error: authCheck.error });
      return;
    }

    const rawName = typeof req.body?.name === 'string' ? req.body.name : 'upload';
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ ok: false, error: 'Only PNG, JPEG, or WebP images are supported.' });
      return;
    }

    const mime = match[1];
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ ok: false, error: 'Image must be 5 MB or smaller.' });
      return;
    }
    if (!isValidImageSignature(buffer, mime)) {
      res.status(400).json({
        ok: false,
        error: 'Uploaded file signature does not match a valid PNG, JPEG, or WebP image.',
      });
      return;
    }

    const safeName = `${sanitizeSlug(rawName)}-${Date.now()}.${ext}`;
    const targetPath = assertInsideDir(path.join(publicUploadsDir, safeName), publicUploadsDir);
    fs.writeFileSync(targetPath, buffer);

    res.json({ ok: true, imageUrl: `/uploads/${safeName}` });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

createServer();

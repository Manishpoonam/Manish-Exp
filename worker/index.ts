import type { WorkerEnv, WorkerExecutionContext } from './types';
import { handleBlogIndexRoute, handleBlogPostRoute } from './blogSsr';
import {
  handleLlmsTxt,
  handleRobotsTxt,
  handleRssXml,
  handleSitemapXml,
} from './feeds';
import { handleMediaProxy } from './media';
import { resolveSiteBaseUrl } from './utils';

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    _ctx: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname === '/' ? '/' : url.pathname.replace(/\/+$/, '');
    const baseUrl = resolveSiteBaseUrl(env.SITE_BASE_URL, request.url);

    if (request.method === 'GET' || request.method === 'HEAD') {
      // 0. Search engine ownership verification files (direct 200 OK)
      if (pathname === '/googled25940d03b915b41.html') {
        return new Response('google-site-verification: googled25940d03b915b41.html', {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      if (pathname === '/BingSiteAuth.xml') {
        return new Response(
          '<?xml version="1.0"?>\n<users>\n\t<user>ADD48BC5FB814547060BD04D0DF035E2</user>\n</users>',
          {
            status: 200,
            headers: {
              'Content-Type': 'application/xml; charset=utf-8',
              'Cache-Control': 'public, max-age=3600',
              'X-Content-Type-Options': 'nosniff',
            },
          }
        );
      }

      // 1. Discovery & feed endpoints
      if (pathname === '/robots.txt') {
        return handleRobotsTxt(baseUrl);
      }

      if (pathname === '/sitemap.xml') {
        return handleSitemapXml(env, baseUrl);
      }

      if (pathname === '/rss.xml') {
        return handleRssXml(env, baseUrl);
      }

      if (pathname === '/llms.txt') {
        return handleLlmsTxt(env, baseUrl);
      }

      // 2. Uploaded cover/inline media proxy (/api/media/:id)
      if (pathname.startsWith('/api/media/')) {
        const mediaId = pathname.slice('/api/media/'.length);
        if (mediaId && !mediaId.includes('/')) {
          return handleMediaProxy(request, env, mediaId);
        }
        return new Response('Invalid media path', { status: 400 });
      }

      // 3. Blog index & article edge SSR (/blog and /blog/:slug)
      if (pathname === '/blog') {
        return handleBlogIndexRoute(request, env, baseUrl);
      }

      if (pathname.startsWith('/blog/')) {
        const rawSlug = pathname.slice('/blog/'.length);
        return handleBlogPostRoute(request, env, baseUrl, rawSlug);
      }
    }

    // 4. Fallback: pass everything else straight through to the existing static SPA assets
    return env.ASSETS.fetch(request);
  },
};

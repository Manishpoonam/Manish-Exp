import type { WorkerEnv } from './types';
import { fetchMediaAssetById } from './firestore';
import { isValidDocId } from './utils';

/**
 * Serves uploaded Firestore `mediaAssets/{id}` images over HTTPS with verified MIME types,
 * ETag conditional caching, and immutable CDN cache headers so OG/Twitter previews and
 * crawlers load real cover images cleanly.
 */
export async function handleMediaProxy(
  request: Request,
  env: WorkerEnv,
  rawId: string
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: { Allow: 'GET, HEAD' },
    });
  }

  let decodedId = '';
  try {
    decodedId = decodeURIComponent(rawId);
  } catch {
    return new Response('Invalid media identifier', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  if (!isValidDocId(decodedId)) {
    return new Response('Invalid media identifier', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const media = await fetchMediaAssetById(env, decodedId);
  if (!media) {
    return new Response('Media not found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
      },
    });
  }

  const ifNoneMatch = request.headers.get('If-None-Match');
  const commonHeaders: Record<string, string> = {
    'Content-Type': media.contentType,
    ETag: media.etag,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  };

  if (ifNoneMatch && ifNoneMatch === media.etag) {
    return new Response(null, {
      status: 304,
      headers: commonHeaders,
    });
  }

  return new Response(request.method === 'HEAD' ? null : media.bytes, {
    status: 200,
    headers: {
      ...commonHeaders,
      'Content-Length': String(media.bytes.byteLength),
    },
  });
}

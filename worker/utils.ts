/**
 * Shared escaping, URL validation, base URL resolution, and binary image helpers
 * for the Cloudflare Worker edge runtime.
 */

export const OWNER_NAME = 'Manish Kumar Kashyap';
export const BRAND_TITLE = 'The Manish Experience';
export const DEFAULT_SITE_DESCRIPTION =
  'A digital home for everything Manish Kumar Kashyap creates, experiences, learns, contributes, and chooses to share.';
export const DEFAULT_OG_IMAGE_PATH = '/src/assets/images/og_social_card_1796923290505.jpg';

const DOC_ID_REGEX = /^[a-zA-Z0-9_-]{2,128}$/;

export function isValidDocId(id: string): boolean {
  return DOC_ID_REGEX.test(id);
}

/**
 * Resolves the canonical site base URL from SITE_BASE_URL env var (preferred)
 * or falls back to the incoming request origin. Always strips trailing slashes.
 */
export function resolveSiteBaseUrl(envBaseUrl: string | undefined, requestUrl: string): string {
  const configured = (envBaseUrl || '').trim().replace(/\/+$/, '');
  if (configured && isSafeHttpUrl(configured)) {
    return configured;
  }
  try {
    return new URL(requestUrl).origin.replace(/\/+$/, '');
  } catch {
    return 'https://manish-exp.vedara.workers.dev';
  }
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeHttpOrRelativeUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  return isSafeHttpUrl(trimmed);
}

export function resolvePublicImageUrl(rawUrl: string | undefined, baseUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`;
  }
  const fsMediaMatch = /^firestore-media:\/\/([a-zA-Z0-9_-]{2,128})$/.exec(trimmed);
  if (fsMediaMatch) {
    return `${baseUrl}/api/media/${encodeURIComponent(fsMediaMatch[1])}`;
  }
  if (isSafeHttpUrl(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return `${baseUrl}${trimmed}`;
  }
  return `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeHtmlAttr(value: string): string {
  return escapeHtml(value);
}

/**
 * Serializes JSON-LD safely for embedding inside <script type="application/ld+json">.
 * Escapes `<`, `>`, `&`, and line/paragraph separators to prevent script-tag breakout.
 */
export function safeJsonLdStringify(payload: unknown): string {
  return JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Decodes a base64 string into a Uint8Array using pure Web APIs (Workers-native).
 */
export function decodeBase64ToBytes(base64: string): Uint8Array<ArrayBuffer> | null {
  try {
    const binary = atob(base64);
    const len = binary.length;
    const buffer = new ArrayBuffer(len);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < len; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Verifies binary image magic bytes for PNG, JPEG, and WebP before serving.
 */
export function isValidImageSignature(
  bytes: Uint8Array,
  contentType: 'image/webp' | 'image/jpeg' | 'image/png'
): boolean {
  if (bytes.length < 12) return false;

  if (contentType === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (contentType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (contentType === 'image/webp') {
    return (
      bytes[0] === 0x52 && // R
      bytes[1] === 0x49 && // I
      bytes[2] === 0x46 && // F
      bytes[3] === 0x46 && // F
      bytes[8] === 0x57 && // W
      bytes[9] === 0x45 && // E
      bytes[10] === 0x42 && // B
      bytes[11] === 0x50 // P
    );
  }

  return false;
}

export function normalizeIsoDate(raw: string | undefined): string | undefined {
  const trimmed = (raw || '').trim();
  if (!trimmed) return undefined;
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  return undefined;
}

export function toRfc2822Date(isoDate: string | undefined): string {
  if (isoDate && /^\d{4}-\d{2}-\d{2}/.test(isoDate)) {
    const parsed = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toUTCString();
    }
  }
  return new Date().toUTCString();
}

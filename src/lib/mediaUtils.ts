export const FIRESTORE_MEDIA_PREFIX = 'firestore-media://';
const FIRESTORE_MEDIA_RE = /^firestore-media:\/\/[a-zA-Z0-9_-]{2,128}$/;

export function isFirestoreMediaRef(url: string | undefined | null): boolean {
  if (!url) return false;
  return FIRESTORE_MEDIA_RE.test(url.trim());
}

export function extractFirestoreMediaId(url: string): string | null {
  const trimmed = url.trim();
  if (!FIRESTORE_MEDIA_RE.test(trimmed)) return null;
  return trimmed.slice(FIRESTORE_MEDIA_PREFIX.length);
}

export function isSafeHttpOrRelativeUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (FIRESTORE_MEDIA_RE.test(trimmed)) {
    return true;
  }
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeExternalHttpUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeActionUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  if (trimmed.toLowerCase().startsWith('mailto:')) {
    const address = trimmed.slice(7).split('?')[0].trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address);
  }
  return isSafeExternalHttpUrl(trimmed);
}

export interface ParsedDemoVideo {
  platform: string;
  embedType: 'youtube' | 'vimeo' | 'external';
  embedUrl?: string;
  thumbnailUrl?: string;
  videoId?: string;
  externalUrl: string;
  mayRequireLogin: boolean;
}

export function detectPlatformLabel(url: string): { platform: string; mayRequireLogin: boolean } {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
    if (host.includes('youtube.com') || host === 'youtu.be') {
      return { platform: 'YouTube', mayRequireLogin: false };
    }
    if (host.includes('vimeo.com')) {
      return { platform: 'Vimeo', mayRequireLogin: false };
    }
    if (host.includes('linkedin.com') || host === 'lnkd.in') {
      return { platform: 'LinkedIn', mayRequireLogin: true };
    }
    if (host.includes('instagram.com') || host === 'instagr.am') {
      return { platform: 'Instagram', mayRequireLogin: true };
    }
    if (host.includes('drive.google.com') || host.includes('docs.google.com')) {
      return { platform: 'Google Drive', mayRequireLogin: false };
    }
    if (host.includes('loom.com')) {
      return { platform: 'Loom', mayRequireLogin: false };
    }
    if (host === 'x.com' || host.includes('twitter.com')) {
      return { platform: 'X', mayRequireLogin: true };
    }
    if (host.includes('github.com')) {
      return { platform: 'GitHub', mayRequireLogin: false };
    }
    return { platform: host, mayRequireLogin: false };
  } catch {
    return { platform: 'External Link', mayRequireLogin: false };
  }
}

export function parseDemoVideoUrl(rawUrl: string | undefined | null): ParsedDemoVideo | null {
  if (!rawUrl || !isSafeExternalHttpUrl(rawUrl)) return null;
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  const pathParts = parsed.pathname.split('/').filter(Boolean);

  // YouTube detection (watch?v=, youtu.be/, shorts/, embed/, live/)
  if (
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    let videoId = '';
    if (host === 'youtu.be' && pathParts[0]) {
      videoId = pathParts[0];
    } else if (parsed.searchParams.get('v')) {
      videoId = parsed.searchParams.get('v') || '';
    } else if (
      (pathParts[0] === 'embed' || pathParts[0] === 'shorts' || pathParts[0] === 'live') &&
      pathParts[1]
    ) {
      videoId = pathParts[1];
    }

    if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        platform: 'YouTube',
        embedType: 'youtube',
        videoId,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`,
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        externalUrl: trimmed,
        mayRequireLogin: false,
      };
    }
  }

  // Vimeo detection (vimeo.com/123456789, player.vimeo.com/video/123456789, channels/.../123456789)
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const numericSegment = [...pathParts].reverse().find((seg) => /^\d{5,15}$/.test(seg));
    if (numericSegment) {
      return {
        platform: 'Vimeo',
        embedType: 'vimeo',
        videoId: numericSegment,
        embedUrl: `https://player.vimeo.com/video/${numericSegment}?autoplay=1`,
        externalUrl: trimmed,
        mayRequireLogin: false,
      };
    }
  }

  // Any other platform (LinkedIn, Instagram, Google Drive, Loom, etc.) -> clean external preview card
  const { platform, mayRequireLogin } = detectPlatformLabel(trimmed);
  return {
    platform,
    embedType: 'external',
    externalUrl: trimmed,
    mayRequireLogin,
  };
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function loadImageFromObjectUrl(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          'Could not read this photo format on your phone browser. Please choose a JPG, PNG, or WebP photo (or take a standard camera photo).'
        )
      );
    };
    img.src = objectUrl;
  });
}

function encodeCanvas(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.max(1, Math.round((height * maxDimension) / width));
      width = maxDimension;
    } else {
      width = Math.max(1, Math.round((width * maxDimension) / height));
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  // White matte prevents black artifacts if converting transparent PNG to JPEG fallback
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let dataUrl = canvas.toDataURL('image/webp', quality);
  if (!dataUrl.startsWith('data:image/webp;base64,')) {
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return dataUrl;
}

/**
 * Mobile-safe image compressor:
 * - Accepts any phone gallery or camera image (even when mobile browsers omit file.type)
 * - Uses URL.createObjectURL so 12–48MP phone camera photos don't exhaust mobile RAM
 * - Progressively compresses to crisp WebP/JPEG guaranteed under maxDataUrlChars
 */
export async function compressImageForUpload(
  file: File,
  maxDimension = 1280,
  initialQuality = 0.84,
  maxDataUrlChars = 280000
): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Please select an image file (photo from gallery or camera).');
  }

  const img = await loadImageFromObjectUrl(file);

  const steps: Array<{ dim: number; q: number }> = [
    { dim: maxDimension, q: initialQuality },
    { dim: Math.min(maxDimension, 1100), q: 0.74 },
    { dim: Math.min(maxDimension, 960), q: 0.65 },
    { dim: Math.min(maxDimension, 800), q: 0.56 },
    { dim: 680, q: 0.48 },
  ];

  let result = '';
  for (const step of steps) {
    result = encodeCanvas(img, step.dim, step.q);
    if (result.length <= maxDataUrlChars) {
      return result;
    }
  }

  if (result.length > 315000) {
    throw new Error('Photo is still too large after compression. Please crop it slightly or use an HTTPS image link.');
  }

  return result;
}

export interface CropSourceRect {
  sx: number;
  sy: number;
  sWidth: number;
  sHeight: number;
}

export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeKB: number;
  format: 'WebP' | 'JPEG';
}

function drawCroppedHighQuality(
  img: HTMLImageElement,
  crop: CropSourceRect,
  outW: number,
  outH: number
): HTMLCanvasElement {
  // Progressive two-step downscale when shrinking > 2x preserves edge sharpness and detail
  const needsStepDown = crop.sWidth > outW * 2.1 || crop.sHeight > outH * 2.1;

  if (needsStepDown) {
    const midW = Math.max(outW, Math.round(outW * 1.8));
    const midH = Math.max(outH, Math.round(outH * 1.8));
    const midCanvas = document.createElement('canvas');
    midCanvas.width = midW;
    midCanvas.height = midH;
    const midCtx = midCanvas.getContext('2d');
    if (midCtx) {
      midCtx.imageSmoothingEnabled = true;
      midCtx.imageSmoothingQuality = 'high';
      midCtx.fillStyle = '#FFFFFF';
      midCtx.fillRect(0, 0, midW, midH);
      midCtx.drawImage(img, crop.sx, crop.sy, crop.sWidth, crop.sHeight, 0, 0, midW, midH);

      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = outW;
      finalCanvas.height = outH;
      const finalCtx = finalCanvas.getContext('2d');
      if (finalCtx) {
        finalCtx.imageSmoothingEnabled = true;
        finalCtx.imageSmoothingQuality = 'high';
        finalCtx.fillStyle = '#FFFFFF';
        finalCtx.fillRect(0, 0, outW, outH);
        finalCtx.drawImage(midCanvas, 0, 0, midW, midH, 0, 0, outW, outH);
        return finalCanvas;
      }
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, crop.sx, crop.sy, crop.sWidth, crop.sHeight, 0, 0, outW, outH);
  return canvas;
}

/**
 * Crops the user-selected region with high-quality smoothing and compresses to WebP/JPEG,
 * prioritizing visual sharpness while staying compact for fast loads and cloud storage.
 */
export function cropAndCompressImage(
  img: HTMLImageElement,
  crop: CropSourceRect,
  targetMaxDim = 1360,
  maxDataUrlChars = 275000
): CompressedImageResult {
  const safeW = Math.max(1, crop.sWidth);
  const safeH = Math.max(1, crop.sHeight);
  const aspect = safeW / safeH;

  const computeDims = (maxDim: number) => {
    const capped = Math.min(maxDim, Math.max(safeW, safeH));
    if (aspect >= 1) {
      return { w: Math.max(1, Math.round(capped)), h: Math.max(1, Math.round(capped / aspect)) };
    }
    return { w: Math.max(1, Math.round(capped * aspect)), h: Math.max(1, Math.round(capped)) };
  };

  // Start high-quality (0.90) and only step down gently if needed to stay compact
  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: targetMaxDim, quality: 0.9 },
    { maxDim: targetMaxDim, quality: 0.84 },
    { maxDim: Math.min(targetMaxDim, 1200), quality: 0.8 },
    { maxDim: Math.min(targetMaxDim, 1080), quality: 0.75 },
    { maxDim: Math.min(targetMaxDim, 960), quality: 0.68 },
    { maxDim: 820, quality: 0.6 },
  ];

  let lastDataUrl = '';
  let lastW = 1;
  let lastH = 1;
  let lastFormat: 'WebP' | 'JPEG' = 'WebP';

  for (const attempt of attempts) {
    const { w, h } = computeDims(attempt.maxDim);
    const canvas = drawCroppedHighQuality(img, crop, w, h);
    let dataUrl = canvas.toDataURL('image/webp', attempt.quality);
    let format: 'WebP' | 'JPEG' = 'WebP';
    if (!dataUrl.startsWith('data:image/webp;base64,')) {
      dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
      format = 'JPEG';
    }

    lastDataUrl = dataUrl;
    lastW = w;
    lastH = h;
    lastFormat = format;

    if (dataUrl.length <= maxDataUrlChars) {
      break;
    }
  }

  if (lastDataUrl.length > 315000) {
    throw new Error('Cropped image is still too large. Try zooming slightly or using a smaller photo.');
  }

  const approxBytes = Math.round((lastDataUrl.length * 3) / 4);
  return {
    dataUrl: lastDataUrl,
    width: lastW,
    height: lastH,
    sizeKB: Math.max(1, Math.round(approxBytes / 1024)),
    format: lastFormat,
  };
}


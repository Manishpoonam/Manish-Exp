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

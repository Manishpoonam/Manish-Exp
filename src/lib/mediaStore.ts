import { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  extractFirestoreMediaId,
  FIRESTORE_MEDIA_PREFIX,
  isFirestoreMediaRef,
} from './mediaUtils';

const resolvedMediaCache = new Map<string, string>();
const inFlightRequests = new Map<string, Promise<string | null>>();

function sanitizeAssetName(raw: string): string {
  return (
    raw
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'photo'
  );
}

/**
 * Persists a compressed WebP/JPEG data URL in Firestore /mediaAssets/{id}
 * so photos uploaded from mobile or desktop work everywhere (including Cloudflare Workers)
 * without bloating main collection documents.
 */
export async function saveMediaAssetToFirestore(
  assetName: string,
  dataUrl: string
): Promise<string> {
  const match = dataUrl.match(/^data:(image\/(?:webp|jpeg|png));base64,[A-Za-z0-9+/=]+$/);
  if (!match) {
    throw new Error('Compressed photo format is invalid. Please try another image.');
  }
  if (dataUrl.length > 320000) {
    throw new Error('Photo exceeds maximum compressed upload size (240 KB).');
  }

  const contentType = match[1] as 'image/webp' | 'image/jpeg' | 'image/png';
  const id = `${sanitizeAssetName(assetName)}-${Date.now().toString(36)}`;
  const refUrl = `${FIRESTORE_MEDIA_PREFIX}${id}`;

  try {
    await setDoc(doc(db, 'mediaAssets', id), {
      id,
      dataUrl,
      contentType,
      updatedAt: serverTimestamp(),
    });
    resolvedMediaCache.set(refUrl, dataUrl);
    return refUrl;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `mediaAssets/${id}`);
  }
}

export async function resolveMediaUrl(rawUrl: string): Promise<string | null> {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (!isFirestoreMediaRef(trimmed)) return trimmed;

  const cached = resolvedMediaCache.get(trimmed);
  if (cached) return cached;

  const existingPromise = inFlightRequests.get(trimmed);
  if (existingPromise) return existingPromise;

  const id = extractFirestoreMediaId(trimmed);
  if (!id) return null;

  const req = getDoc(doc(db, 'mediaAssets', id))
    .then((snap) => {
      if (!snap.exists()) return null;
      const data = snap.data();
      const url = typeof data.dataUrl === 'string' ? data.dataUrl : null;
      if (url) {
        resolvedMediaCache.set(trimmed, url);
      }
      return url;
    })
    .catch(() => null)
    .finally(() => {
      inFlightRequests.delete(trimmed);
    });

  inFlightRequests.set(trimmed, req);
  return req;
}

export function useResolvedMediaUrl(rawUrl: string | undefined | null): string | undefined {
  const trimmed = (rawUrl || '').trim();
  const isRef = isFirestoreMediaRef(trimmed);

  const [resolved, setResolved] = useState<string | undefined>(() => {
    if (!trimmed) return undefined;
    if (!isRef) return trimmed;
    return resolvedMediaCache.get(trimmed);
  });

  useEffect(() => {
    if (!trimmed) {
      setResolved(undefined);
      return;
    }
    if (!isRef) {
      setResolved(trimmed);
      return;
    }
    const cached = resolvedMediaCache.get(trimmed);
    if (cached) {
      setResolved(cached);
      return;
    }

    let cancelled = false;
    resolveMediaUrl(trimmed).then((url) => {
      if (!cancelled) {
        setResolved(url || undefined);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [trimmed, isRef]);

  return resolved;
}

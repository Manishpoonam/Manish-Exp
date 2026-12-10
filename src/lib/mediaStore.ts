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
 * Converts a firestore-media://<id> reference into a browser- & CDN-cacheable HTTP URL.
 * Falls back to direct Firestore reads only if the caller explicitly requests data URL resolution.
 */
export function toPublicMediaHttpUrl(rawUrl: string | undefined | null): string | undefined {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return undefined;
  const id = extractFirestoreMediaId(trimmed);
  if (id) {
    return `/api/media/${encodeURIComponent(id)}`;
  }
  return trimmed;
}

/**
 * Persists a compressed WebP/JPEG data URL in Firestore /mediaAssets/{id}
 * so uploaded photos work across stateless deploys and can be served via
 * the HTTP-cached /api/media/:id endpoint.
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
    // Cache the freshly uploaded data URL in memory for instant admin preview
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

  const id = extractFirestoreMediaId(trimmed);
  if (!id) return null;

  // Prefer the HTTP-cached /api/media/:id delivery endpoint
  const httpUrl = `/api/media/${encodeURIComponent(id)}`;
  resolvedMediaCache.set(trimmed, httpUrl);
  return httpUrl;
}

export async function fetchMediaDataUrlFromFirestore(rawUrl: string): Promise<string | null> {
  const trimmed = rawUrl.trim();
  const id = extractFirestoreMediaId(trimmed);
  if (!id) return null;

  const existingPromise = inFlightRequests.get(trimmed);
  if (existingPromise) return existingPromise;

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
    return resolvedMediaCache.get(trimmed) || toPublicMediaHttpUrl(trimmed);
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
    const nextUrl = resolvedMediaCache.get(trimmed) || toPublicMediaHttpUrl(trimmed);
    setResolved(nextUrl);
  }, [trimmed, isRef]);

  return resolved;
}

import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Image as ImageIcon, Sparkles } from 'lucide-react';
import { fetchMediaDataUrlFromFirestore } from '../../lib/mediaStore';
import { isFirestoreMediaRef } from '../../lib/mediaUtils';

interface BlogImageInspectorProps {
  imageUrl: string;
  naturalWidth: number | null;
  naturalHeight: number | null;
}

interface AssetTelemetry {
  sizeKB: number | null;
  format: string | null;
  source: 'uploaded' | 'external';
}

const MAX_RECOMMENDED_KB = 200;
const MIN_OG_WIDTH = 1200;
const MIN_OG_HEIGHT = 630;

export function BlogImageInspector({
  imageUrl,
  naturalWidth,
  naturalHeight,
}: BlogImageInspectorProps) {
  const [telemetry, setTelemetry] = useState<AssetTelemetry | null>(null);

  useEffect(() => {
    const trimmed = (imageUrl || '').trim();
    if (!trimmed) {
      setTelemetry(null);
      return;
    }

    let cancelled = false;

    if (isFirestoreMediaRef(trimmed)) {
      void fetchMediaDataUrlFromFirestore(trimmed).then((dataUrl) => {
        if (cancelled) return;
        if (!dataUrl) {
          setTelemetry({ sizeKB: null, format: 'WebP', source: 'uploaded' });
          return;
        }
        const commaIdx = dataUrl.indexOf(',');
        const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
        const approxBytes = Math.round((base64Len * 3) / 4);
        const sizeKB = Math.max(1, Math.round(approxBytes / 1024));
        const format = dataUrl.startsWith('data:image/webp')
          ? 'WebP'
          : dataUrl.startsWith('data:image/png')
            ? 'PNG'
            : 'JPEG';
        setTelemetry({ sizeKB, format, source: 'uploaded' });
      });
    } else if (trimmed.startsWith('data:image/')) {
      const commaIdx = trimmed.indexOf(',');
      const base64Len = commaIdx >= 0 ? trimmed.length - commaIdx - 1 : trimmed.length;
      const sizeKB = Math.max(1, Math.round(((base64Len * 3) / 4) / 1024));
      const format = trimmed.startsWith('data:image/webp')
        ? 'WebP'
        : trimmed.startsWith('data:image/png')
          ? 'PNG'
          : 'JPEG';
      setTelemetry({ sizeKB, format, source: 'uploaded' });
    } else {
      const extMatch = /\.([a-z0-9]{3,4})(?:[?#]|$)/i.exec(trimmed);
      const ext = extMatch ? extMatch[1].toUpperCase() : null;
      setTelemetry({
        sizeKB: null,
        format: ext && ['WEBP', 'JPG', 'JPEG', 'PNG', 'AVIF'].includes(ext) ? ext : 'External URL',
        source: 'external',
      });
    }

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  if (!imageUrl.trim()) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[11px] text-[var(--ink-secondary)]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          Auto WebP Optimization Ready
        </span>
        <span>
          Uploads are cropped and converted to WebP client-side. Ideal social cover size: 1200×630 px (&le; 200 KB).
        </span>
      </div>
    );
  }

  const hasDims = Boolean(naturalWidth && naturalHeight && naturalWidth > 0 && naturalHeight > 0);
  const aspectRatio = hasDims ? (naturalWidth as number) / (naturalHeight as number) : null;
  const isOverWeight = telemetry?.sizeKB != null && telemetry.sizeKB > MAX_RECOMMENDED_KB;
  const isOgResolutionReady =
    hasDims && (naturalWidth as number) >= MIN_OG_WIDTH && (naturalHeight as number) >= MIN_OG_HEIGHT;
  const isOgAspectBalanced = aspectRatio !== null && aspectRatio >= 1.55 && aspectRatio <= 2.15;
  const isOgIdeal = isOgResolutionReady && isOgAspectBalanced;

  return (
    <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--ink)]">
          <ImageIcon className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          {hasDims ? (
            <span className="tabular-nums">
              {naturalWidth} × {naturalHeight} px
              {aspectRatio ? ` (${aspectRatio.toFixed(2)}:1)` : ''}
            </span>
          ) : (
            <span>Inspecting dimensions...</span>
          )}
        </span>

        {telemetry?.format && (
          <>
            <span aria-hidden="true" className="text-[var(--ink-muted)]">
              ·
            </span>
            <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
              {telemetry.format}
              {telemetry.source === 'uploaded' && telemetry.format === 'WebP'
                ? ' (auto-converted)'
                : ''}
            </span>
          </>
        )}

        {telemetry?.sizeKB != null && (
          <>
            <span aria-hidden="true" className="text-[var(--ink-muted)]">
              ·
            </span>
            <span
              className={`inline-flex items-center gap-1 font-mono text-[11px] font-medium tabular-nums ${
                isOverWeight ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {isOverWeight ? (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {telemetry.sizeKB} KB {isOverWeight ? '(> 200 KB)' : '(Fast)'}
              </span>
            </span>
          </>
        )}

        {hasDims && (
          <>
            <span aria-hidden="true" className="text-[var(--ink-muted)]">
              ·
            </span>
            <span
              className={`inline-flex items-center gap-1 font-mono text-[11px] font-medium ${
                isOgIdeal
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {isOgIdeal ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isOgIdeal ? 'OG 1200×630 Ready' : 'OG Advisory'}</span>
            </span>
          </>
        )}
      </div>

      {/* Actionable warnings when applicable */}
      {(isOverWeight || (hasDims && !isOgIdeal)) && (
        <ul className="space-y-1 border-t border-[var(--border)] pt-2 text-[11px] text-[var(--ink-secondary)]">
          {isOverWeight && (
            <li className="flex items-start gap-1.5">
              <AlertTriangle
                className="mt-0.5 h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <span>
                Image weight is <strong>{telemetry?.sizeKB} KB</strong> (above the 200 KB performance target). Re-uploading with a tighter crop reduces payload size automatically.
              </span>
            </li>
          )}
          {hasDims && !isOgIdeal && (
            <li className="flex items-start gap-1.5">
              <AlertTriangle
                className="mt-0.5 h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <span>
                {!isOgResolutionReady
                  ? `Dimensions (${naturalWidth}×${naturalHeight} px) are below the 1200×630 px OpenGraph recommendation — LinkedIn/X previews may display a smaller thumbnail.`
                  : `Aspect ratio (${aspectRatio?.toFixed(2)}:1) differs from the ~1.91:1 OpenGraph standard (1200×630 px); edges may crop on social share cards.`}
              </span>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Crop, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import {
  cropAndCompressImage,
  type CompressedImageResult,
} from '../../lib/mediaUtils';
import type { CropAspectPreset } from './adminTypes';

interface AspectOption {
  id: CropAspectPreset;
  label: string;
  hint: string;
  ratio: number; // width / height
}

const ASPECT_OPTIONS: AspectOption[] = [
  { id: 'cover', label: '16:10', hint: 'Page Cover', ratio: 16 / 10 },
  { id: 'trail', label: '3:2', hint: 'Mountain / Photo', ratio: 3 / 2 },
  { id: 'gallery', label: '4:3', hint: 'Collage Tile', ratio: 4 / 3 },
  { id: 'portrait', label: '4:5', hint: 'Portrait', ratio: 4 / 5 },
  { id: 'book', label: '5:7', hint: 'Book Cover', ratio: 5 / 7 },
  { id: 'square', label: '1:1', hint: 'Square Icon', ratio: 1 },
];

interface ImageCropModalProps {
  file: File;
  defaultPreset?: CropAspectPreset;
  title?: string;
  onCancel: () => void;
  onConfirm: (result: CompressedImageResult) => Promise<void> | void;
}

export function ImageCropModal({
  file,
  defaultPreset = 'cover',
  title = 'Frame & Compress Photo',
  onCancel,
  onConfirm,
}: ImageCropModalProps) {
  const [preset, setPreset] = useState<CropAspectPreset>(defaultPreset);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [processing, setProcessing] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 320, h: 200 });

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const activeOption = ASPECT_OPTIONS.find((o) => o.id === preset) || ASPECT_OPTIONS[0];
  const aspect = activeOption.ratio;

  // Create & revoke object URL safely
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    setImgSize(null);
    setLoadError(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Measure crop frame stage whenever aspect or window resizes
  useEffect(() => {
    const measure = () => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [preset, imgSize]);

  // Compute rendered image dimensions that completely cover the crop stage at zoom = 1
  const getDisplayedDims = useCallback(
    (z: number) => {
      if (!imgSize || stageSize.w <= 0 || stageSize.h <= 0) {
        return { w: stageSize.w, h: stageSize.h };
      }
      const baseScale = Math.max(stageSize.w / imgSize.w, stageSize.h / imgSize.h);
      return {
        w: imgSize.w * baseScale * z,
        h: imgSize.h * baseScale * z,
      };
    },
    [imgSize, stageSize]
  );

  // Clamp pan offset so the photo always fills the entire crop frame with zero empty borders
  const clampOffset = useCallback(
    (nextX: number, nextY: number, z: number) => {
      const dims = getDisplayedDims(z);
      const maxX = Math.max(0, (dims.w - stageSize.w) / 2);
      const maxY = Math.max(0, (dims.h - stageSize.h) / 2);
      return {
        x: Math.max(-maxX, Math.min(maxX, nextX)),
        y: Math.max(-maxY, Math.min(maxY, nextY)),
      };
    },
    [getDisplayedDims, stageSize]
  );

  // Re-clamp offset whenever zoom, preset, or stage dimensions change
  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom));
  }, [zoom, preset, stageSize, clampOffset]);

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processing) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel, processing]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!imgSize || processing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.originX + dx, dragRef.current.originY + dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

  const handleApplyCrop = async () => {
    const imgEl = imgRef.current;
    if (!imgEl || !imgSize || stageSize.w <= 0 || stageSize.h <= 0) return;

    setProcessing(true);
    try {
      const dims = getDisplayedDims(zoom);
      // Top-left of the image relative to the crop stage
      const imgLeft = (stageSize.w - dims.w) / 2 + offset.x;
      const imgTop = (stageSize.h - dims.h) / 2 + offset.y;

      const scaleToNaturalX = imgSize.w / dims.w;
      const scaleToNaturalY = imgSize.h / dims.h;

      const sx = Math.max(0, Math.min(imgSize.w - 1, -imgLeft * scaleToNaturalX));
      const sy = Math.max(0, Math.min(imgSize.h - 1, -imgTop * scaleToNaturalY));
      const sWidth = Math.max(1, Math.min(imgSize.w - sx, stageSize.w * scaleToNaturalX));
      const sHeight = Math.max(1, Math.min(imgSize.h - sy, stageSize.h * scaleToNaturalY));

      const targetMaxDim = preset === 'book' ? 900 : preset === 'square' ? 1000 : 1360;
      const compressed = cropAndCompressImage(
        imgEl,
        { sx, sy, sWidth, sHeight },
        targetMaxDim,
        275000
      );

      await onConfirm(compressed);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to crop and compress image.');
      setProcessing(false);
    }
  };

  const dims = getDisplayedDims(zoom);
  const stageMaxWidth = aspect < 1 ? 'max-w-[300px]' : aspect === 1 ? 'max-w-[340px]' : 'max-w-[520px]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-xs"
    >
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Crop className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink)]">{title}</h3>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Drag photo to position · Zoom to frame · Compressed cleanly to WebP
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={processing}
            onClick={onCancel}
            aria-label="Cancel crop"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Aspect Ratio Presets */}
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Frame Ratio
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ASPECT_OPTIONS.map((opt) => {
                const active = opt.id === preset;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={processing}
                    onClick={() => {
                      setPreset(opt.id);
                      setZoom(1);
                      setOffset({ x: 0, y: 0 });
                    }}
                    className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span className="font-mono text-[11px]">{opt.label}</span>
                    <span className="text-[11px] opacity-80">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Crop Stage */}
          {loadError ? (
            <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--bg)] p-6 text-center text-sm text-[var(--warning)]">
              {loadError}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-black/90 p-4 sm:p-5">
              <div
                ref={stageRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{ aspectRatio: `${aspect}` }}
                className={`relative w-full ${stageMaxWidth} max-h-[44vh] cursor-grab active:cursor-grabbing overflow-hidden rounded-lg border-2 border-white/85 bg-black shadow-lg touch-none select-none`}
              >
                {objectUrl && (
                  <img
                    ref={imgRef}
                    src={objectUrl}
                    alt="Crop preview"
                    draggable={false}
                    onLoad={(e) => {
                      const el = e.currentTarget;
                      setImgSize({ w: el.naturalWidth, h: el.naturalHeight });
                    }}
                    onError={() =>
                      setLoadError(
                        'Could not decode this photo format on your browser. Try a JPG, PNG, or WebP photo.'
                      )
                    }
                    style={{
                      width: `${dims.w}px`,
                      height: `${dims.h}px`,
                      transform: `translate3d(${(stageSize.w - dims.w) / 2 + offset.x}px, ${
                        (stageSize.h - dims.h) / 2 + offset.y
                      }px, 0)`,
                    }}
                    className="pointer-events-none absolute top-0 left-0 max-w-none select-none will-change-transform"
                  />
                )}

                {/* Subtle Rule-of-Thirds Guides */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
                >
                  <div className="border-r border-b border-white/25" />
                  <div className="border-r border-b border-white/25" />
                  <div className="border-b border-white/25" />
                  <div className="border-r border-b border-white/25" />
                  <div className="border-r border-b border-white/25" />
                  <div className="border-b border-white/25" />
                  <div className="border-r border-white/25" />
                  <div className="border-r border-white/25" />
                  <div />
                </div>
              </div>

              <p className="mt-2.5 text-[11px] text-white/70">
                Drag with finger or mouse to choose the exact visible part
              </p>
            </div>
          )}

          {/* Zoom Controls */}
          {!loadError && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
              <button
                type="button"
                disabled={processing || zoom <= 1}
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>

              <input
                type="range"
                min={1}
                max={3}
                step={0.02}
                value={zoom}
                disabled={processing}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                aria-label="Zoom level"
                className="h-1.5 flex-1 cursor-pointer accent-[var(--accent)]"
              />

              <button
                type="button"
                disabled={processing || zoom >= 3}
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
                aria-label="Zoom in"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>

              <span className="w-11 text-right font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                {zoom.toFixed(1)}×
              </span>

              <button
                type="button"
                disabled={processing}
                onClick={() => {
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--bg)] px-5 py-3.5">
          <p className="text-[11px] text-[var(--ink-muted)]">
            Smart WebP compression · High sharpness, minimal cloud storage
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={processing}
              onClick={onCancel}
              className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={processing || !imgSize || Boolean(loadError)}
              onClick={handleApplyCrop}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{processing ? 'Compressing & Saving…' : 'Crop & Save Photo'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

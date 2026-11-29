import React from 'react';
import { Trash2, Upload } from 'lucide-react';
import { ResolvedImg } from '../ResolvedImg';
import type { CropAspectPreset } from './adminTypes';

export interface GalleryItemMeta {
  alt: string;
  caption: string;
}

interface ExtraGalleryEditorProps {
  busy: boolean;
  images: string[];
  meta?: GalleryItemMeta[];
  assetPrefix: string;
  onChange: (nextImages: string[]) => void;
  onChangeMeta?: (nextMeta: GalleryItemMeta[]) => void;
  onUploadImage: (
    file: File,
    assetName: string,
    defaultPreset?: CropAspectPreset
  ) => Promise<string | null>;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

export function ExtraGalleryEditor({
  busy,
  images,
  meta = [],
  assetPrefix,
  onChange,
  onChangeMeta,
  onUploadImage,
}: ExtraGalleryEditorProps) {
  const slots: [string, string] = [images[0] || '', images[1] || ''];
  const metaSlots: [GalleryItemMeta, GalleryItemMeta] = [
    { alt: meta[0]?.alt || '', caption: meta[0]?.caption || '' },
    { alt: meta[1]?.alt || '', caption: meta[1]?.caption || '' },
  ];

  const emitSynced = (nextUrls: [string, string], nextMeta: [GalleryItemMeta, GalleryItemMeta]) => {
    const compactedUrls: string[] = [];
    const compactedMeta: GalleryItemMeta[] = [];

    ([0, 1] as const).forEach((i) => {
      const cleaned = nextUrls[i].trim();
      if (cleaned) {
        compactedUrls.push(cleaned);
        compactedMeta.push({
          alt: nextMeta[i].alt,
          caption: nextMeta[i].caption,
        });
      }
    });

    onChange(compactedUrls.slice(0, 2));
    if (onChangeMeta) {
      onChangeMeta(compactedMeta.slice(0, 2));
    }
  };

  const updateSlot = (index: 0 | 1, value: string) => {
    const nextUrls: [string, string] = [...slots];
    const nextMeta: [GalleryItemMeta, GalleryItemMeta] = [
      { ...metaSlots[0] },
      { ...metaSlots[1] },
    ];
    nextUrls[index] = value;
    if (!value.trim()) {
      nextMeta[index] = { alt: '', caption: '' };
    }
    emitSynced(nextUrls, nextMeta);
  };

  const updateSlotMeta = (index: 0 | 1, field: 'alt' | 'caption', value: string) => {
    if (!onChangeMeta) return;
    const nextMeta: [GalleryItemMeta, GalleryItemMeta] = [
      { ...metaSlots[0] },
      { ...metaSlots[1] },
    ];
    nextMeta[index] = { ...nextMeta[index], [field]: value };
    // Preserve alignment with currently filled URLs
    const compactedMeta: GalleryItemMeta[] = [];
    ([0, 1] as const).forEach((i) => {
      if (slots[i].trim() || i === index) {
        compactedMeta.push(nextMeta[i]);
      }
    });
    onChangeMeta(compactedMeta.slice(0, 2));
  };

  const handleSlotUpload = async (
    index: 0 | 1,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;
    try {
      const url = await onUploadImage(file, `${assetPrefix}-extra-${index + 1}`, 'gallery');
      if (url) {
        updateSlot(index, url);
      }
    } finally {
      inputEl.value = '';
    }
  };

  return (
    <div className="border-t border-[var(--border)] pt-4 space-y-3">
      <div>
        <p className="text-xs font-medium text-[var(--ink)]">
          Additional Collage Photos (Optional — up to 2 extra images)
        </p>
        <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
          Add 1 or 2 extra screenshots or photos to display a clean editorial collage with
          fullscreen lightbox on the detail page.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {([0, 1] as const).map((idx) => {
          const val = slots[idx];
          const itemMeta = metaSlots[idx];
          return (
            <div
              key={idx}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Extra Photo {idx + 1}
                </span>
                {val && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => updateSlot(idx, '')}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--warning)] hover:underline"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              {val && (
                <ResolvedImg
                  src={val}
                  alt={itemMeta.alt || `Extra collage photo ${idx + 1}`}
                  className="h-28 w-full rounded-md border border-[var(--border)] object-cover"
                />
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={val}
                  onChange={(e) => updateSlot(idx, e.target.value)}
                  placeholder="https://... or upload"
                  className="w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <label className="inline-flex min-h-9 shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={busy}
                    onChange={(e) => handleSlotUpload(idx, e)}
                    className="sr-only"
                  />
                </label>
              </div>

              {onChangeMeta && val && (
                <div className="space-y-2 border-t border-[var(--border)] pt-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                      Alt text (accessibility)
                    </label>
                    <input
                      type="text"
                      maxLength={220}
                      value={itemMeta.alt}
                      onChange={(e) => updateSlotMeta(idx, 'alt', e.target.value)}
                      placeholder="e.g. Mobile checkout screen showing order summary"
                      className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                      Screenshot caption
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={itemMeta.caption}
                      onChange={(e) => updateSlotMeta(idx, 'caption', e.target.value)}
                      placeholder="e.g. Streamlined 2-step flow designed for low-bandwidth phones"
                      className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

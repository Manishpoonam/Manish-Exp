import React from 'react';
import { Trash2, Upload } from 'lucide-react';
import { ResolvedImg } from '../ResolvedImg';
import type { CropAspectPreset } from './adminTypes';

interface ExtraGalleryEditorProps {
  busy: boolean;
  images: string[];
  assetPrefix: string;
  onChange: (nextImages: string[]) => void;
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
  assetPrefix,
  onChange,
  onUploadImage,
  onNotify,
}: ExtraGalleryEditorProps) {
  const slots: [string, string] = [images[0] || '', images[1] || ''];

  const updateSlot = (index: 0 | 1, value: string) => {
    const next = [...slots];
    next[index] = value;
    onChange(next.map((u) => u.trim()).filter(Boolean).slice(0, 2));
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
          Add 1 or 2 extra photos to automatically display a clean editorial collage with fullscreen
          lightbox on the detail page.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {([0, 1] as const).map((idx) => {
          const val = slots[idx];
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
                  alt={`Extra collage photo ${idx + 1}`}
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
            </div>
          );
        })}
      </div>
    </div>
  );
}

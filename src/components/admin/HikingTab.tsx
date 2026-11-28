import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mountain, PenSquare, Plus, Upload } from 'lucide-react';
import type { LiveHikingEntry } from '../../context/SiteDataContext';
import {
  HIKING_ACHIEVEMENT_STATUSES,
  HIKING_DIFFICULTIES,
  type HikingAchievementStatus,
  type HikingDifficulty,
} from '../../content/hiking';
import {
  createEmptyHikingEntry,
  INPUT_CLASS,
  LABEL_CLASS,
  type CropAspectPreset,
} from './adminTypes';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';
import { ExtraGalleryEditor } from './ExtraGalleryEditor';
import { ResolvedImg } from '../ResolvedImg';

interface HikingTabProps {
  busy: boolean;
  hikingEntries: LiveHikingEntry[];
  onUpsertHike: (entry: LiveHikingEntry) => Promise<void>;
  onDeleteHike: (slug: string) => Promise<void>;
  onUploadImage: (
    file: File,
    assetName: string,
    defaultPreset?: CropAspectPreset
  ) => Promise<string | null>;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

export function HikingTab({
  busy,
  hikingEntries,
  onUpsertHike,
  onDeleteHike,
  onUploadImage,
  onNotify,
}: HikingTabProps) {
  const [editing, setEditing] = useState<LiveHikingEntry | null>(null);
  const [saving, setSaving] = useState(false);

  const publishedCount = hikingEntries.filter((h) => h.visibilityStatus === 'published').length;
  const achievedCount = hikingEntries.filter(
    (h) => h.achievementStatus === 'Summited' || h.achievementStatus === 'Completed'
  ).length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.slug.trim() || !editing.mountainName.trim() || !editing.title.trim()) {
      onNotify('err', 'URL slug, mountain name, and blog entry title are required.');
      return;
    }
    if (!editing.region.trim() || editing.region.trim().length < 2) {
      onNotify('err', 'Please enter the mountain region or location.');
      return;
    }
    if (editing.experienceSummary.trim().length < 10) {
      onNotify('err', 'Please write a brief experience summary (at least 10 characters).');
      return;
    }

    setSaving(true);
    try {
      await onUpsertHike({
        ...editing,
        blogBody: editing.blogBody.map((p) => p.trim()).filter(Boolean),
        highlights: editing.highlights.map((h) => h.trim()).filter(Boolean),
        galleryImages: (editing.galleryImages || []).map((u) => u.trim()).filter(Boolean).slice(0, 2),
      });
      onNotify('ok', `Saved mountain hike "${editing.mountainName}".`);
      setEditing(null);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to save mountain hike.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file || !editing) return;
    try {
      const url = await onUploadImage(file, `hiking-${editing.slug || 'summit'}`, 'trail');
      if (url) {
        setEditing((prev) => (prev ? { ...prev, imageUrl: url } : null));
      }
    } finally {
      inputEl.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            Firestore Collection · /hiking
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
            Hiking &amp; Mountain Achievements
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Manage mountain achievements, experience summaries, climb blog stories, summit photos,
            and social media memories links.
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(createEmptyHikingEntry())}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            Log New Mountain Hike
          </button>
        )}
      </div>

      {/* Quick Stats */}
      {!editing && (
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              Logged Mountains
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
              {hikingEntries.length}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              Summited / Done
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--accent)]">
              {achievedCount}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              Published Live
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
              {publishedCount}
            </p>
          </div>
        </div>
      )}

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-2">
              <Mountain className="h-5 w-5 text-[var(--accent)]" />
              <h3 className="text-lg font-semibold text-[var(--ink)]">
                {editing.mountainName ? `Edit: ${editing.mountainName}` : 'New Mountain Hike Log'}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || saving}
                className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Climb'}
              </button>
            </div>
          </div>

          {/* Section 1: Mountain Identity & Achievement */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={LABEL_CLASS}>URL Slug *</label>
              <input
                type="text"
                required
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="e.g. triund-ridge-trek"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Mountain / Peak Name *</label>
              <input
                type="text"
                required
                value={editing.mountainName}
                onChange={(e) => setEditing({ ...editing, mountainName: e.target.value })}
                placeholder="e.g. Triund Ridge"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Region / Range *</label>
              <input
                type="text"
                required
                value={editing.region}
                onChange={(e) => setEditing({ ...editing, region: e.target.value })}
                placeholder="e.g. Dhauladhar, Himachal Pradesh"
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className={LABEL_CLASS}>Blog Entry Title *</label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="e.g. Above the Snowline: Sunrise Lessons from Triund Ridge"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Achievement Status</label>
              <select
                value={editing.achievementStatus}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    achievementStatus: e.target.value as HikingAchievementStatus,
                  })
                }
                className={INPUT_CLASS}
              >
                {HIKING_ACHIEVEMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>Date Hiked *</label>
              <input
                type="text"
                required
                value={editing.dateHiked}
                onChange={(e) => setEditing({ ...editing, dateHiked: e.target.value })}
                placeholder="e.g. 14 Oct 2026"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Difficulty</label>
              <select
                value={editing.difficulty}
                onChange={(e) =>
                  setEditing({ ...editing, difficulty: e.target.value as HikingDifficulty })
                }
                className={INPUT_CLASS}
              >
                {HIKING_DIFFICULTIES.map((diff) => (
                  <option key={diff} value={diff}>
                    {diff}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>Summit Elevation / Altitude</label>
              <input
                type="text"
                value={editing.elevation}
                onChange={(e) => setEditing({ ...editing, elevation: e.target.value })}
                placeholder="e.g. 2,850 m / 9,350 ft"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Trail Distance</label>
              <input
                type="text"
                value={editing.distance}
                onChange={(e) => setEditing({ ...editing, distance: e.target.value })}
                placeholder="e.g. 9 km round trip"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Duration</label>
              <input
                type="text"
                value={editing.duration}
                onChange={(e) => setEditing({ ...editing, duration: e.target.value })}
                placeholder="e.g. 1 day · 5 hrs"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Public Visibility</label>
              <select
                value={editing.visibilityStatus}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    visibilityStatus: e.target.value as 'published' | 'hidden',
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="published">Published (Public on /hiking)</option>
                <option value="hidden">Hidden (Admin Only)</option>
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>Status Badge</label>
              <select
                value={editing.editorialBadge}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    editorialBadge: e.target.value as 'published' | 'draft',
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="published">Confirmed Climb</option>
                <option value="draft">Draft / Template</option>
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>Sort Order (lower shows first)</label>
              <input
                type="number"
                value={editing.sortOrder}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) || 0 })}
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex items-end pb-2 sm:col-span-2 lg:col-span-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Feature as lead climb at the top of the Hiking page
              </label>
            </div>
          </div>

          {/* Section 2: Summit Photo & Social Media Memories */}
          <div className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4">
            <div>
              <p className="text-xs font-semibold text-[var(--ink)]">
                Summit Photo &amp; Social Media Memories
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Upload your climb photo (automatically compressed) or paste a durable HTTPS URL, and
                link your Instagram reel, post, or YouTube trek vlog for more memories.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Summit / Mountain Photo URL (or Upload)</label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={editing.imageUrl || ''}
                    onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                    placeholder="https://... or /uploads/..."
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <label className="inline-flex min-h-10 shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={busy}
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Photo Caption</label>
                <input
                  type="text"
                  value={editing.photoCaption}
                  onChange={(e) => setEditing({ ...editing, photoCaption: e.target.value })}
                  placeholder="e.g. Ridge view at golden hour"
                  className={INPUT_CLASS}
                />
              </div>

              {(editing.imageUrl || editing.defaultImageUrl) && (
                <div className="sm:col-span-3">
                  <ResolvedImg
                    src={editing.imageUrl || editing.defaultImageUrl}
                    alt={editing.mountainName || 'Mountain preview'}
                    className="h-36 w-full max-w-xs rounded-lg border border-[var(--border)] object-cover"
                  />
                </div>
              )}

              <div className="sm:col-span-3">
                <ExtraGalleryEditor
                  busy={busy}
                  images={editing.galleryImages || []}
                  assetPrefix={`hiking-${editing.slug || 'climb'}`}
                  onChange={(nextImages) => setEditing({ ...editing, galleryImages: nextImages })}
                  onUploadImage={onUploadImage}
                  onNotify={onNotify}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>
                  Social Media Memories URL (Instagram / YouTube / Photo Album)
                </label>
                <input
                  type="url"
                  value={editing.socialMemoriesUrl || ''}
                  onChange={(e) => setEditing({ ...editing, socialMemoriesUrl: e.target.value })}
                  placeholder="https://www.instagram.com/p/... or https://www.youtube.com/watch?v=..."
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Memories Button Label</label>
                <input
                  type="text"
                  value={editing.socialMemoriesLabel || ''}
                  onChange={(e) => setEditing({ ...editing, socialMemoriesLabel: e.target.value })}
                  placeholder="e.g. See more memories on Instagram"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Experience Summary, Highlights & Full Blog Story */}
          <div>
            <label className={LABEL_CLASS}>Brief Experience Summary *</label>
            <textarea
              rows={3}
              required
              value={editing.experienceSummary}
              onChange={(e) => setEditing({ ...editing, experienceSummary: e.target.value })}
              placeholder="A concise overview of the trail, weather, summit moment, and what stood out."
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>
              Key Achievements &amp; Trail Highlights (one bullet per line)
            </label>
            <textarea
              rows={4}
              value={editing.highlights.join('\n')}
              onChange={(e) => setEditing({ ...editing, highlights: e.target.value.split('\n') })}
              placeholder={
                'Reached summit ridge before sunrise\nNavigated steep rocky switchbacks\nCaptured ridge panorama and trail memories'
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>
              Full Mountain Blog Entry (separate paragraphs with a blank line)
            </label>
            <textarea
              rows={8}
              value={editing.blogBody.join('\n\n')}
              onChange={(e) =>
                setEditing({ ...editing, blogBody: e.target.value.split(/\n\s*\n/) })
              }
              placeholder="Write the full story of the climb—preparation, the toughest stretch, summit feeling, and takeaways..."
              className={INPUT_CLASS}
            />
          </div>
        </form>
      ) : (
        <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {hikingEntries.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-[var(--ink)]">No mountain hikes logged yet.</p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Click &ldquo;Log New Mountain Hike&rdquo; to record your first summit achievement
                and blog story.
              </p>
            </div>
          ) : (
            hikingEntries.map((hike) => (
              <div
                key={hike.slug}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  {(hike.imageUrl || hike.defaultImageUrl) && (
                    <ResolvedImg
                      src={hike.imageUrl || hike.defaultImageUrl}
                      alt={hike.mountainName}
                      className="hidden h-16 w-24 shrink-0 rounded-lg border border-[var(--border)] object-cover sm:block"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                      <span className="text-[var(--accent)]">{hike.achievementStatus}</span>
                      <span className="text-[var(--ink-muted)]">·</span>
                      <span className="text-[var(--ink-muted)]">{hike.difficulty}</span>
                      {hike.elevation && (
                        <>
                          <span className="text-[var(--ink-muted)]">·</span>
                          <span className="tabular-nums text-[var(--ink-muted)]">
                            {hike.elevation}
                          </span>
                        </>
                      )}
                      <span className="text-[var(--ink-muted)]">·</span>
                      <span
                        className={
                          hike.visibilityStatus === 'published'
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--warning)]'
                        }
                      >
                        {hike.visibilityStatus}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[var(--ink)]">
                      {hike.mountainName} — {hike.title}
                    </h3>
                    <p className="mt-1 line-clamp-1 text-xs text-[var(--ink-secondary)]">
                      {hike.region} · {hike.experienceSummary}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(hike)}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <PenSquare className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <Link
                    to={`/hiking/${hike.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  >
                    <span>View</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                  <ConfirmDeleteButton
                    label={`Delete ${hike.mountainName}`}
                    onConfirm={async () => {
                      try {
                        await onDeleteHike(hike.slug);
                        onNotify('ok', `Deleted hike "${hike.mountainName}".`);
                      } catch (err) {
                        onNotify('err', err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

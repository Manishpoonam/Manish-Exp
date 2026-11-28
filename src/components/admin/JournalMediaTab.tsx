import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Mountain, PenSquare, Plus, Upload } from 'lucide-react';
import type {
  LiveBookEntry,
  LiveExternalMedia,
  LiveJournalEntry,
  LiveProject,
} from '../../context/SiteDataContext';
import type { JournalEntrySubtype, JournalFormatGroup } from '../../content/journal';
import type { BookReadingStatus } from '../../content/books';
import {
  createEmptyBookEntry,
  createEmptyExternalMedia,
  createEmptyJournalEntry,
  createEmptyMountainHikeEntry,
  INPUT_CLASS,
  LABEL_CLASS,
  type CropAspectPreset,
} from './adminTypes';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';
import { ExtraGalleryEditor } from './ExtraGalleryEditor';
import { ResolvedImg } from '../ResolvedImg';

interface JournalMediaTabProps {
  busy: boolean;
  journalEntries: LiveJournalEntry[];
  books: LiveBookEntry[];
  externalMedia: LiveExternalMedia[];
  projects: LiveProject[];
  onUpsertJournal: (entry: LiveJournalEntry) => Promise<void>;
  onDeleteJournal: (slug: string) => Promise<void>;
  onUpsertBook: (book: LiveBookEntry) => Promise<void>;
  onDeleteBook: (id: string) => Promise<void>;
  onUpsertMedia: (media: LiveExternalMedia) => Promise<void>;
  onDeleteMedia: (id: string) => Promise<void>;
  onUploadImage: (
    file: File,
    assetName: string,
    defaultPreset?: CropAspectPreset
  ) => Promise<string | null>;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

const FORMAT_GROUPS: JournalFormatGroup[] = [
  'Stories & Writing',
  'Creative Work',
  'Notes & Updates',
];

const SUBTYPES: JournalEntrySubtype[] = [
  'Personal Life Story',
  'Mountain Hike',
  'Article',
  'Drawing',
  'Photography',
  'Notes & Reflections',
  'Product Update',
  'Behind the Scenes',
  'Life Story',
  'Note',
];

export function JournalMediaTab({
  busy,
  journalEntries,
  books,
  externalMedia,
  projects,
  onUpsertJournal,
  onDeleteJournal,
  onUpsertBook,
  onDeleteBook,
  onUpsertMedia,
  onDeleteMedia,
  onUploadImage,
  onNotify,
}: JournalMediaTabProps) {
  const [editingEntry, setEditingEntry] = useState<LiveJournalEntry | null>(null);
  const [editingBook, setEditingBook] = useState<LiveBookEntry | null>(null);
  const [editingMedia, setEditingMedia] = useState<LiveExternalMedia | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    if (!editingEntry.slug.trim() || !editingEntry.title.trim()) {
      onNotify('err', 'Entry slug and title are required.');
      return;
    }
    setSaving(true);
    try {
      await onUpsertJournal({
        ...editingEntry,
        body: editingEntry.body.map((p) => p.trim()).filter(Boolean),
        tags: editingEntry.tags.map((t) => t.trim()).filter(Boolean),
        galleryImages: (editingEntry.galleryImages || [])
          .map((u) => u.trim())
          .filter(Boolean)
          .slice(0, 2),
      });
      onNotify('ok', `Saved journal entry "${editingEntry.title}".`);
      setEditingEntry(null);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to save journal entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMedia) return;
    if (!editingMedia.id.trim() || !editingMedia.title.trim()) {
      onNotify('err', 'Media ID and title are required.');
      return;
    }
    setSaving(true);
    try {
      await onUpsertMedia(editingMedia);
      onNotify('ok', `Saved memory "${editingMedia.title}".`);
      setEditingMedia(null);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to save memory.');
    } finally {
      setSaving(false);
    }
  };

  const handleEntryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file || !editingEntry) return;
    try {
      const preset: CropAspectPreset =
        editingEntry.subtype === 'Mountain Hike'
          ? 'trail'
          : editingEntry.formatGroup === 'Creative Work'
            ? 'gallery'
            : 'cover';
      const url = await onUploadImage(file, `journal-${editingEntry.slug || 'visual'}`, preset);
      if (url) {
        setEditingEntry((prev) =>
          prev
            ? {
                ...prev,
                imageUrl: url,
                visual: {
                  kind: prev.formatGroup === 'Creative Work' ? 'sketch-study' : 'editorial-frame',
                  caption: prev.visual?.caption || '',
                  isPlaceholder: false,
                  tone: prev.visual?.tone || 'sage',
                },
              }
            : null
        );
      }
    } finally {
      inputEl.value = '';
    }
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    if (!editingBook.id.trim() || !editingBook.title.trim() || !editingBook.author.trim()) {
      onNotify('err', 'Book ID, title, and author are required.');
      return;
    }
    if (editingBook.reflections.trim().length < 5) {
      onNotify('err', 'Please add brief personal reflections (at least 5 characters).');
      return;
    }
    setSaving(true);
    try {
      await onUpsertBook(editingBook);
      onNotify('ok', `Saved book "${editingBook.title}".`);
      setEditingBook(null);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to save book.');
    } finally {
      setSaving(false);
    }
  };

  const handleBookCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file || !editingBook) return;
    try {
      const url = await onUploadImage(file, `book-${editingBook.id || 'cover'}`, 'book');
      if (url) {
        setEditingBook((prev) => (prev ? { ...prev, coverImageUrl: url } : null));
      }
    } finally {
      inputEl.value = '';
    }
  };

  return (
    <div className="space-y-10">
      {/* Part 1: Life Journal Entries */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Curated Life Journal
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
              Stories, Mountain Hikes, Drawings &amp; Updates
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Public editorial entries and mountain hike logs. Personal private diaries remain
              strictly outside this public database.
            </p>
          </div>
          {!editingEntry && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingEntry(createEmptyMountainHikeEntry())}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                <Mountain className="h-4 w-4 text-[var(--accent)]" />
                Log Mountain Hike
              </button>
              <button
                type="button"
                onClick={() => setEditingEntry(createEmptyJournalEntry())}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                <Plus className="h-4 w-4" />
                New Journal Entry
              </button>
            </div>
          )}
        </div>

        {editingEntry ? (
          <form
            onSubmit={handleSaveEntry}
            className="space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <h3 className="text-lg font-semibold text-[var(--ink)]">
                {editingEntry.title ? `Edit: ${editingEntry.title}` : 'New Life Journal Entry'}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || saving}
                  className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Entry'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>URL Slug *</label>
                <input
                  type="text"
                  required
                  value={editingEntry.slug}
                  onChange={(e) => setEditingEntry({ ...editingEntry, slug: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Entry Title *</label>
                <input
                  type="text"
                  required
                  value={editingEntry.title}
                  onChange={(e) => setEditingEntry({ ...editingEntry, title: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Content Lane (Subtype)</label>
                <select
                  value={editingEntry.subtype}
                  onChange={(e) => {
                    const nextSubtype = e.target.value as JournalEntrySubtype;
                    const nextGroup: JournalFormatGroup =
                      nextSubtype === 'Drawing' || nextSubtype === 'Photography'
                        ? 'Creative Work'
                        : nextSubtype === 'Product Update' ||
                            nextSubtype === 'Notes & Reflections' ||
                            nextSubtype === 'Note' ||
                            nextSubtype === 'Behind the Scenes'
                          ? 'Notes & Updates'
                          : 'Stories & Writing';
                    setEditingEntry({
                      ...editingEntry,
                      subtype: nextSubtype,
                      formatGroup: nextGroup,
                    });
                  }}
                  className={INPUT_CLASS}
                >
                  {SUBTYPES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Format Group</label>
                <select
                  value={editingEntry.formatGroup}
                  onChange={(e) =>
                    setEditingEntry({
                      ...editingEntry,
                      formatGroup: e.target.value as JournalFormatGroup,
                    })
                  }
                  className={INPUT_CLASS}
                >
                  {FORMAT_GROUPS.map((fg) => (
                    <option key={fg} value={fg}>
                      {fg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Visibility</label>
                <select
                  value={editingEntry.visibilityStatus}
                  onChange={(e) =>
                    setEditingEntry({
                      ...editingEntry,
                      visibilityStatus: e.target.value as 'published' | 'hidden',
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="published">Published (Public)</option>
                  <option value="hidden">Hidden (Admin Only)</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Publication Date</label>
                <input
                  type="text"
                  value={editingEntry.date}
                  onChange={(e) => setEditingEntry({ ...editingEntry, date: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Read Time or Medium</label>
                <input
                  type="text"
                  value={editingEntry.readTimeOrMedium}
                  onChange={(e) =>
                    setEditingEntry({ ...editingEntry, readTimeOrMedium: e.target.value })
                  }
                  className={INPUT_CLASS}
                  placeholder="e.g. 4 min read or Ink on paper"
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Editorial Status Badge</label>
                <select
                  value={editingEntry.status}
                  onChange={(e) =>
                    setEditingEntry({
                      ...editingEntry,
                      status: e.target.value as 'published' | 'draft',
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Linked Project (optional)</label>
                <select
                  value={editingEntry.relatedProjectSlug || ''}
                  onChange={(e) =>
                    setEditingEntry({ ...editingEntry, relatedProjectSlug: e.target.value })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="">None</option>
                  {projects.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-end gap-5 pb-2 sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={editingEntry.featured}
                    onChange={(e) =>
                      setEditingEntry({ ...editingEntry, featured: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Featured on Journal Page
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={editingEntry.featuredOnHome}
                    onChange={(e) =>
                      setEditingEntry({ ...editingEntry, featuredOnHome: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Show in &ldquo;Latest from Manish&rdquo; on Home
                </label>
              </div>
            </div>

            {/* Cover / Summit Photo Visual */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>
                    {editingEntry.subtype === 'Mountain Hike'
                      ? 'Mountain / Summit Photo URL (or Upload)'
                      : 'Image / Drawing URL (or Upload)'}
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      value={editingEntry.imageUrl || ''}
                      onChange={(e) =>
                        setEditingEntry({ ...editingEntry, imageUrl: e.target.value })
                      }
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
                        onChange={handleEntryImageUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Visual Tone</label>
                  <select
                    value={editingEntry.visual?.tone || 'sage'}
                    onChange={(e) =>
                      setEditingEntry({
                        ...editingEntry,
                        visual: {
                          kind:
                            editingEntry.formatGroup === 'Creative Work'
                              ? 'sketch-study'
                              : 'editorial-frame',
                          caption: editingEntry.visual?.caption || '',
                          isPlaceholder: !editingEntry.imageUrl,
                          tone: e.target.value as 'ivory' | 'sage' | 'terracotta' | 'forest',
                        },
                      })
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="sage">Sage</option>
                    <option value="ivory">Ivory</option>
                    <option value="terracotta">Terracotta</option>
                    <option value="forest">Forest</option>
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className={LABEL_CLASS}>Photo / Visual Caption</label>
                  <input
                    type="text"
                    value={editingEntry.visual?.caption || ''}
                    onChange={(e) =>
                      setEditingEntry({
                        ...editingEntry,
                        visual: {
                          kind:
                            editingEntry.formatGroup === 'Creative Work'
                              ? 'sketch-study'
                              : 'editorial-frame',
                          caption: e.target.value,
                          isPlaceholder: !editingEntry.imageUrl,
                          tone: editingEntry.visual?.tone || 'sage',
                        },
                      })
                    }
                    placeholder="e.g. Early morning ridge view near the summit"
                    className={INPUT_CLASS}
                  />
                </div>
                {editingEntry.imageUrl && (
                  <div className="sm:col-span-3">
                    <ResolvedImg
                      src={editingEntry.imageUrl}
                      alt={editingEntry.title || 'Uploaded preview'}
                      className="h-36 w-full max-w-xs rounded-lg border border-[var(--border)] object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="mt-4">
                <ExtraGalleryEditor
                  busy={busy}
                  images={editingEntry.galleryImages || []}
                  assetPrefix={`journal-${editingEntry.slug || 'entry'}`}
                  onChange={(nextImages) =>
                    setEditingEntry({ ...editingEntry, galleryImages: nextImages })
                  }
                  onUploadImage={onUploadImage}
                  onNotify={onNotify}
                />
              </div>
            </div>

            {/* Mountain Hike Details & Social Media Memories Link */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[var(--ink)]">
                  {editingEntry.subtype === 'Mountain Hike'
                    ? 'Mountain Details & Social Media Memories'
                    : 'Optional Social Media Memories Link (Instagram / YouTube / Album)'}
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {editingEntry.subtype === 'Mountain Hike'
                    ? 'Record mountain details and link an Instagram reel, photo post, or YouTube trek vlog so readers can see more memories.'
                    : 'Link a related Instagram post, reel, or YouTube video so visitors can explore more memories.'}
                </p>
              </div>

              {editingEntry.subtype === 'Mountain Hike' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className={LABEL_CLASS}>Mountain / Location</label>
                    <input
                      type="text"
                      value={editingEntry.hikeLocation || ''}
                      onChange={(e) =>
                        setEditingEntry({ ...editingEntry, hikeLocation: e.target.value })
                      }
                      placeholder="e.g. Triund Ridge, Himachal Pradesh"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Summit Elevation / Altitude</label>
                    <input
                      type="text"
                      value={editingEntry.hikeElevation || ''}
                      onChange={(e) =>
                        setEditingEntry({ ...editingEntry, hikeElevation: e.target.value })
                      }
                      placeholder="e.g. 2,850 m / 9,350 ft"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Trail Difficulty / Distance</label>
                    <input
                      type="text"
                      value={editingEntry.hikeDifficulty || ''}
                      onChange={(e) =>
                        setEditingEntry({ ...editingEntry, hikeDifficulty: e.target.value })
                      }
                      placeholder="e.g. Moderate · 9 km · 4 hrs"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>
                    Social Media Memories URL (Instagram / YouTube / Photo Album)
                  </label>
                  <input
                    type="url"
                    value={editingEntry.socialMemoriesUrl || ''}
                    onChange={(e) =>
                      setEditingEntry({ ...editingEntry, socialMemoriesUrl: e.target.value })
                    }
                    placeholder="https://www.instagram.com/p/... or https://www.youtube.com/watch?v=..."
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Link Title / Label</label>
                  <input
                    type="text"
                    value={editingEntry.socialMemoriesLabel || ''}
                    onChange={(e) =>
                      setEditingEntry({ ...editingEntry, socialMemoriesLabel: e.target.value })
                    }
                    placeholder="e.g. See more memories on Instagram"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Excerpt / Summary</label>
              <textarea
                rows={2}
                value={editingEntry.excerpt}
                onChange={(e) => setEditingEntry({ ...editingEntry, excerpt: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Body Paragraphs (separate paragraphs with a blank line)
              </label>
              <textarea
                rows={7}
                value={editingEntry.body.join('\n\n')}
                onChange={(e) =>
                  setEditingEntry({
                    ...editingEntry,
                    body: e.target.value.split(/\n\s*\n/),
                  })
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Tags (comma-separated)</label>
              <input
                type="text"
                value={editingEntry.tags.join(', ')}
                onChange={(e) =>
                  setEditingEntry({ ...editingEntry, tags: e.target.value.split(',') })
                }
                className={INPUT_CLASS}
              />
            </div>
          </form>
        ) : (
          <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            {journalEntries.map((entry) => (
              <div
                key={entry.slug}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                    <span className="text-[var(--ink-muted)]">{entry.subtype}</span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span
                      className={
                        entry.visibilityStatus === 'published'
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--warning)]'
                      }
                    >
                      {entry.visibilityStatus}
                    </span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-muted)]">{entry.date}</span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-[var(--ink)]">{entry.title}</h3>
                  <p className="mt-1 line-clamp-1 text-xs text-[var(--ink-secondary)]">
                    {entry.excerpt}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingEntry(entry)}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <PenSquare className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <Link
                    to={`/journal/${entry.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  >
                    <span>View</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                  <ConfirmDeleteButton
                    label={`Delete ${entry.title}`}
                    onConfirm={async () => {
                      try {
                        await onDeleteJournal(entry.slug);
                        onNotify('ok', `Deleted entry "${entry.title}".`);
                      } catch (err) {
                        onNotify('err', err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Part 2: Books & Reading Shelf (Firestore /books) */}
      <section className="space-y-5 border-t border-[var(--border)] pt-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Firestore Collection · /books
            </p>
            <h3 className="mt-1 text-xl font-semibold tracking-tight text-[var(--ink)]">
              Books &amp; Personal Reflections
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Displayed inside the Books section on your Journal page—track what you are reading or
              have finished alongside your reflections.
            </p>
          </div>
          {!editingBook && (
            <button
              type="button"
              onClick={() => setEditingBook(createEmptyBookEntry())}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Add Book
            </button>
          )}
        </div>

        {editingBook ? (
          <form
            onSubmit={handleSaveBook}
            className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <h4 className="text-base font-semibold text-[var(--ink)]">
                {editingBook.title ? `Edit: ${editingBook.title}` : 'Add Book to Reading Shelf'}
              </h4>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBook(null)}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || saving}
                  className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Book'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Document ID *</label>
                <input
                  type="text"
                  required
                  value={editingBook.id}
                  onChange={(e) => setEditingBook({ ...editingBook, id: e.target.value })}
                  placeholder="e.g. atomic-habits"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Book Title *</label>
                <input
                  type="text"
                  required
                  value={editingBook.title}
                  onChange={(e) => setEditingBook({ ...editingBook, title: e.target.value })}
                  placeholder="e.g. The Almanac of Naval Ravikant"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Author *</label>
                <input
                  type="text"
                  required
                  value={editingBook.author}
                  onChange={(e) => setEditingBook({ ...editingBook, author: e.target.value })}
                  placeholder="e.g. Eric Jorgenson"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Reading Status *</label>
                <select
                  value={editingBook.readingStatus}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      readingStatus: e.target.value as BookReadingStatus,
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="reading">Reading (Currently Reading)</option>
                  <option value="finished">Finished</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Visibility</label>
                <select
                  value={editingBook.visibility}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      visibility: e.target.value as 'public' | 'hidden',
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="public">Public (Shown in Journal)</option>
                  <option value="hidden">Hidden (Admin Only)</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Date / Period (optional)</label>
                <input
                  type="text"
                  value={editingBook.dateLabel || ''}
                  onChange={(e) => setEditingBook({ ...editingBook, dateLabel: e.target.value })}
                  placeholder="e.g. Nov 2026"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Sort Order (lower shows first)</label>
                <input
                  type="number"
                  value={editingBook.sortOrder}
                  onChange={(e) =>
                    setEditingBook({ ...editingBook, sortOrder: Number(e.target.value) || 0 })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Cover Image URL (optional)</label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={editingBook.coverImageUrl || ''}
                    onChange={(e) =>
                      setEditingBook({ ...editingBook, coverImageUrl: e.target.value })
                    }
                    placeholder="https://... or upload"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <label className="inline-flex min-h-10 shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]">
                    <Upload className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      disabled={busy}
                      onChange={handleBookCoverUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Personal Reflections *</label>
              <textarea
                rows={4}
                required
                value={editingBook.reflections}
                onChange={(e) => setEditingBook({ ...editingBook, reflections: e.target.value })}
                placeholder="Write your honest takeaways, favourite ideas, or what changed in how you think..."
                className={INPUT_CLASS}
              />
            </div>
          </form>
        ) : (
          <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            {books.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--ink-secondary)]">
                No books added yet. Click &ldquo;Add Book&rdquo; to start your reading shelf.
              </div>
            ) : (
              books.map((book) => (
                <div
                  key={book.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                      <span
                        className={
                          book.readingStatus === 'reading'
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--ink)]'
                        }
                      >
                        {book.readingStatus === 'reading' ? 'Reading' : 'Finished'}
                      </span>
                      <span className="text-[var(--ink-muted)]">·</span>
                      <span className="text-[var(--ink-muted)]">{book.visibility}</span>
                      {book.dateLabel && (
                        <>
                          <span className="text-[var(--ink-muted)]">·</span>
                          <span className="text-[var(--ink-muted)]">{book.dateLabel}</span>
                        </>
                      )}
                    </div>
                    <h4 className="mt-1 text-sm font-semibold text-[var(--ink)]">
                      {book.title}{' '}
                      <span className="font-normal text-[var(--ink-secondary)]">
                        by {book.author}
                      </span>
                    </h4>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[var(--ink-secondary)]">
                      {book.reflections}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingBook(book)}
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                    >
                      <PenSquare className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <ConfirmDeleteButton
                      label={`Delete ${book.title}`}
                      onConfirm={async () => {
                        try {
                          await onDeleteBook(book.id);
                          onNotify('ok', `Deleted book "${book.title}".`);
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
      </section>

      {/* Part 3: Instagram & YouTube Memories */}
      <section className="space-y-5 border-t border-[var(--border)] pt-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              External Highlights
            </p>
            <h3 className="mt-1 text-xl font-semibold tracking-tight text-[var(--ink)]">
              Instagram &amp; YouTube Memories
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Click-to-load curated videos and posts without slowing down initial page loads.
            </p>
          </div>
          {!editingMedia && (
            <button
              type="button"
              onClick={() => setEditingMedia(createEmptyExternalMedia())}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Memory
            </button>
          )}
        </div>

        {editingMedia ? (
          <form
            onSubmit={handleSaveMedia}
            className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <h4 className="text-base font-semibold text-[var(--ink)]">
                {editingMedia.title ? `Edit: ${editingMedia.title}` : 'New Instagram / YouTube Memory'}
              </h4>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMedia(null)}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || saving}
                  className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Memory'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Document ID *</label>
                <input
                  type="text"
                  required
                  value={editingMedia.id}
                  onChange={(e) => setEditingMedia({ ...editingMedia, id: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Platform</label>
                <select
                  value={editingMedia.platform}
                  onChange={(e) =>
                    setEditingMedia({
                      ...editingMedia,
                      platform: e.target.value as 'Instagram' | 'YouTube',
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="YouTube">YouTube</option>
                  <option value="Instagram">Instagram</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Visibility</label>
                <select
                  value={editingMedia.visibility}
                  onChange={(e) =>
                    setEditingMedia({
                      ...editingMedia,
                      visibility: e.target.value as 'public' | 'hidden',
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="public">Public</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Title *</label>
                <input
                  type="text"
                  required
                  value={editingMedia.title}
                  onChange={(e) => setEditingMedia({ ...editingMedia, title: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Date</label>
                <input
                  type="text"
                  value={editingMedia.date}
                  onChange={(e) => setEditingMedia({ ...editingMedia, date: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Platform URL</label>
                <input
                  type="url"
                  value={editingMedia.platformUrl}
                  onChange={(e) =>
                    setEditingMedia({ ...editingMedia, platformUrl: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>YouTube Video ID (optional)</label>
                <input
                  type="text"
                  value={editingMedia.youtubeEmbedId || ''}
                  onChange={(e) =>
                    setEditingMedia({ ...editingMedia, youtubeEmbedId: e.target.value })
                  }
                  className={INPUT_CLASS}
                  placeholder="e.g. dQw4w9WgXcQ"
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Description</label>
              <textarea
                rows={2}
                value={editingMedia.description}
                onChange={(e) =>
                  setEditingMedia({ ...editingMedia, description: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <input
                type="checkbox"
                checked={editingMedia.isPlaceholder}
                onChange={(e) =>
                  setEditingMedia({ ...editingMedia, isPlaceholder: e.target.checked })
                }
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Mark as placeholder slot (awaiting real link)
            </label>
          </form>
        ) : (
          <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            {externalMedia.map((media) => (
              <div
                key={media.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                    <span className="text-[var(--accent)]">{media.platform}</span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-muted)]">{media.visibility}</span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-muted)]">{media.date}</span>
                  </div>
                  <h4 className="mt-1 text-sm font-semibold text-[var(--ink)]">{media.title}</h4>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{media.description}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMedia(media)}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <PenSquare className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <ConfirmDeleteButton
                    label={`Delete ${media.title}`}
                    onConfirm={async () => {
                      try {
                        await onDeleteMedia(media.id);
                        onNotify('ok', `Deleted "${media.title}".`);
                      } catch (err) {
                        onNotify('err', err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

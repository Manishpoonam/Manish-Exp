import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Award,
  FileText,
  Megaphone,
  PenSquare,
  Plus,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import type { LiveProject } from '../../context/SiteDataContext';
import {
  PROJECT_DOCUMENT_TYPES,
  type ProjectCategory,
  type ProjectDocumentLink,
  type ProjectDocumentType,
} from '../../content/projects';
import {
  createEmptyProject,
  INPUT_CLASS,
  LABEL_CLASS,
  type CropAspectPreset,
} from './adminTypes';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';
import { ExtraGalleryEditor } from './ExtraGalleryEditor';
import { ResolvedImg } from '../ResolvedImg';
import {
  isSafeActionUrl,
  isSafeExternalHttpUrl,
  parseDemoVideoUrl,
} from '../../lib/mediaUtils';

interface WorkProjectsTabProps {
  busy: boolean;
  projects: LiveProject[];
  onUpsertProject: (project: LiveProject) => Promise<void>;
  onDeleteProject: (slug: string) => Promise<void>;
  onUploadImage: (
    file: File,
    assetName: string,
    defaultPreset?: CropAspectPreset
  ) => Promise<string | null>;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

const PROJECT_CATEGORY_OPTIONS: ProjectCategory[] = [
  'Digital Projects',
  'Products & Ventures',
  'Community & Social Impact',
  'Experiments & Collaborations',
];

export function WorkProjectsTab({
  busy,
  projects,
  onUpsertProject,
  onDeleteProject,
  onUploadImage,
  onNotify,
}: WorkProjectsTabProps) {
  const [editing, setEditing] = useState<LiveProject | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const normalizedSlug = editing.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (normalizedSlug.length < 2) {
      onNotify('err', 'URL slug must be at least 2 letters or numbers (e.g. narisuraksha-directory).');
      return;
    }
    if (editing.title.trim().length < 2) {
      onNotify('err', 'Project title must be at least 2 characters.');
      return;
    }
    if (editing.demoVideoUrl?.trim() && !isSafeExternalHttpUrl(editing.demoVideoUrl)) {
      onNotify('err', 'Demo video link must be a valid https:// URL.');
      return;
    }
    if (
      editing.demoVideoSecondaryUrl?.trim() &&
      !isSafeExternalHttpUrl(editing.demoVideoSecondaryUrl)
    ) {
      onNotify('err', 'Secondary demo reference link must be a valid https:// URL.');
      return;
    }
    if (editing.achievementUrl?.trim() && !isSafeExternalHttpUrl(editing.achievementUrl)) {
      onNotify('err', 'Achievement link must be a valid https:// URL.');
      return;
    }
    if (
      editing.achievementImageUrl?.trim() &&
      !isSafeExternalHttpUrl(editing.achievementImageUrl)
    ) {
      onNotify('err', 'Achievement image must be a valid external https:// image link.');
      return;
    }
    if (editing.ctaUrl?.trim() && !isSafeActionUrl(editing.ctaUrl)) {
      onNotify('err', 'Call-to-action URL must start with / (e.g. /contact), mailto:, or https://.');
      return;
    }

    const rawDocs = editing.documents || [];
    for (const d of rawDocs) {
      const hasAny = Boolean(d.title.trim() || d.url.trim() || d.caption.trim());
      if (hasAny && (!d.title.trim() || !isSafeExternalHttpUrl(d.url))) {
        onNotify(
          'err',
          'Each PDF document needs both a title and a valid https:// Drive or PDF link.'
        );
        return;
      }
    }

    const cleanedDocs: ProjectDocumentLink[] = rawDocs
      .map((d) => ({
        title: d.title.trim().slice(0, 140),
        caption: d.caption.trim().slice(0, 300),
        type: d.type,
        url: d.url.trim().slice(0, 500),
      }))
      .filter((d) => d.title && d.url)
      .slice(0, 4);

    setSaving(true);
    try {
      await onUpsertProject({
        ...editing,
        myRole: editing.myRole.map((s) => s.trim()).filter(Boolean),
        implementation: {
          ...editing.implementation,
          stack: editing.implementation.stack.map((s) => s.trim()).filter(Boolean),
          decisions: editing.implementation.decisions.map((s) => s.trim()).filter(Boolean),
        },
        outcome: {
          ...editing.outcome,
          deliverables: editing.outcome.deliverables.map((s) => s.trim()).filter(Boolean),
        },
        relatedJournalSlugs: editing.relatedJournalSlugs.map((s) => s.trim()).filter(Boolean),
        visualAlt: (editing.visualAlt || '').trim(),
        galleryImages: (editing.galleryImages || []).map((u) => u.trim()).filter(Boolean).slice(0, 2),
        galleryMeta: (editing.galleryMeta || []).slice(0, 2).map((m) => ({
          alt: (m?.alt || '').trim(),
          caption: (m?.caption || '').trim(),
        })),
        demoVideoUrl: (editing.demoVideoUrl || '').trim(),
        demoVideoSecondaryUrl: (editing.demoVideoSecondaryUrl || '').trim(),
        achievementLabel: (editing.achievementLabel || '').trim(),
        achievementUrl: (editing.achievementUrl || '').trim(),
        achievementImageUrl: (editing.achievementImageUrl || '').trim(),
        documents: cleanedDocs,
        ctaLabel: (editing.ctaLabel || '').trim(),
        ctaUrl: (editing.ctaUrl || '').trim(),
      });
      onNotify('ok', `Saved project "${editing.title}".`);
      setEditing(null);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file || !editing) return;
    try {
      const url = await onUploadImage(file, `project-${editing.slug || 'cover'}`, 'cover');
      if (url) {
        setEditing((prev) =>
          prev
            ? {
                ...prev,
                imageUrl: url,
                visual: { ...prev.visual, isPlaceholder: false },
              }
            : null
        );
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
            Work &amp; Case Studies
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
            Portfolio Projects
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Manage all projects shown on <code className="font-mono text-xs">/work</code> and
            featured previews on the homepage.
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(createEmptyProject())}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            New Case Study
          </button>
        )}
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <h3 className="text-lg font-semibold text-[var(--ink)]">
              {editing.title ? `Edit: ${editing.title}` : 'New Project Case Study'}
            </h3>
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
                {saving ? 'Saving...' : 'Save Case Study'}
              </button>
            </div>
          </div>

          {/* Basic Metadata */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={LABEL_CLASS}>URL Slug *</label>
              <input
                type="text"
                required
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className={INPUT_CLASS}
                placeholder="e.g. ecoware-venture-study"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Project Title *</label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Category</label>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value as ProjectCategory })
                }
                className={INPUT_CLASS}
              >
                {PROJECT_CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Visibility</label>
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
                <option value="published">Published (Public)</option>
                <option value="hidden">Hidden (Admin Only)</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Status Note</label>
              <input
                type="text"
                value={editing.statusNote}
                onChange={(e) => setEditing({ ...editing, statusNote: e.target.value })}
                className={INPUT_CLASS}
                placeholder="e.g. Active V1 Release"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>My Role</label>
              <input
                type="text"
                value={editing.role}
                onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Period / Date</label>
              <input
                type="text"
                value={editing.period}
                onChange={(e) => setEditing({ ...editing, period: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Feature on Homepage Selected Work
              </label>
            </div>
          </div>

          {/* Visual & Cover Image */}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Cover Visual &amp; Preview Frame
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Cover Image URL (or Upload)</label>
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
                      onChange={handleCoverUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Editorial Tone</label>
                <select
                  value={editing.visual.tone}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      visual: {
                        ...editing.visual,
                        tone: e.target.value as 'forest' | 'terracotta' | 'sage' | 'charcoal',
                      },
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="forest">Forest</option>
                  <option value="sage">Sage</option>
                  <option value="terracotta">Terracotta</option>
                  <option value="charcoal">Charcoal</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Preview Label</label>
                <input
                  type="text"
                  value={editing.visual.aspectLabel}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      visual: { ...editing.visual, aspectLabel: e.target.value },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Cover Screenshot Caption</label>
                <input
                  type="text"
                  maxLength={300}
                  value={editing.visual.caption}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      visual: { ...editing.visual, caption: e.target.value },
                    })
                  }
                  placeholder="Short editorial caption shown below the cover visual"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Cover Alt Text (accessibility)</label>
                <input
                  type="text"
                  maxLength={220}
                  value={editing.visualAlt || ''}
                  onChange={(e) => setEditing({ ...editing, visualAlt: e.target.value })}
                  placeholder="Describe what is visible in the cover screenshot for screen readers"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="flex items-end pb-2 sm:col-span-2 lg:col-span-4">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={editing.visual.isPlaceholder}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        visual: { ...editing.visual, isPlaceholder: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Mark visual as placeholder
                </label>
              </div>
              {editing.imageUrl && (
                <div className="sm:col-span-2 lg:col-span-4">
                  <ResolvedImg
                    src={editing.imageUrl}
                    alt={editing.visualAlt || editing.title || 'Project cover preview'}
                    className="h-36 w-full max-w-xs rounded-lg border border-[var(--border)] object-cover"
                  />
                </div>
              )}
            </div>

            <ExtraGalleryEditor
              busy={busy}
              images={editing.galleryImages || []}
              meta={editing.galleryMeta || []}
              assetPrefix={`project-${editing.slug || 'work'}`}
              onChange={(nextImages) => setEditing({ ...editing, galleryImages: nextImages })}
              onChangeMeta={(nextMeta) => setEditing({ ...editing, galleryMeta: nextMeta })}
              onUploadImage={onUploadImage}
              onNotify={onNotify}
            />
          </div>

          {/* Case Study Narrative */}
          <div className="space-y-4">
            <div>
              <label className={LABEL_CLASS}>Short Description (shown on cards)</label>
              <textarea
                rows={2}
                value={editing.shortDescription}
                onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Overview &amp; Context</label>
                <textarea
                  rows={3}
                  value={editing.overview}
                  onChange={(e) => setEditing({ ...editing, overview: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Problem Statement</label>
                <textarea
                  rows={3}
                  value={editing.problem}
                  onChange={(e) => setEditing({ ...editing, problem: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>My Role &amp; Contributions (one per line)</label>
              <textarea
                rows={3}
                value={editing.myRole.join('\n')}
                onChange={(e) =>
                  setEditing({ ...editing, myRole: e.target.value.split('\n') })
                }
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Tech Stack / Tools (comma-separated)</label>
                <input
                  type="text"
                  value={editing.implementation.stack.join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      implementation: {
                        ...editing.implementation,
                        stack: e.target.value.split(','),
                      },
                    })
                  }
                  className={INPUT_CLASS}
                  placeholder="React 19, TypeScript, Tailwind CSS, Express"
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Related Journal Slugs (comma-separated)</label>
                <input
                  type="text"
                  value={editing.relatedJournalSlugs.join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      relatedJournalSlugs: e.target.value.split(','),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Approach &amp; Implementation Summary</label>
              <textarea
                rows={3}
                value={editing.implementation.summary}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    implementation: { ...editing.implementation, summary: e.target.value },
                  })
                }
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Key Technical Decisions (one per line)</label>
                <textarea
                  rows={3}
                  value={editing.implementation.decisions.join('\n')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      implementation: {
                        ...editing.implementation,
                        decisions: e.target.value.split('\n'),
                      },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Challenges &amp; Solutions</label>
                <textarea
                  rows={3}
                  value={editing.implementation.challenges}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      implementation: { ...editing.implementation, challenges: e.target.value },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Final Outcome Summary</label>
                <textarea
                  rows={3}
                  value={editing.outcome.summary}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      outcome: { ...editing.outcome, summary: e.target.value },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Deliverables (one per line)</label>
                <textarea
                  rows={3}
                  value={editing.outcome.deliverables.join('\n')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      outcome: { ...editing.outcome, deliverables: e.target.value.split('\n') },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Verified Metrics Note (honest only)</label>
                <input
                  type="text"
                  value={editing.outcome.verifiedMetricsNote}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      outcome: { ...editing.outcome, verifiedMetricsNote: e.target.value },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Lessons Learned</label>
                <input
                  type="text"
                  value={editing.learning}
                  onChange={(e) => setEditing({ ...editing, learning: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Live Demo URL (optional)</label>
                <input
                  type="url"
                  value={editing.liveUrl || ''}
                  onChange={(e) => setEditing({ ...editing, liveUrl: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>GitHub Repository URL (optional)</label>
                <input
                  type="url"
                  value={editing.githubUrl || ''}
                  onChange={(e) => setEditing({ ...editing, githubUrl: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* 1. Demo Video Link (Auto-detects Platform) */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 space-y-4">
              <div className="flex items-start gap-2.5">
                <Video className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                    Demo Video Link (Optional)
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                    Paste one link and the site handles the platform automatically: YouTube &amp;
                    Vimeo render a click-to-load embed; LinkedIn, Instagram, or Drive show a clean
                    preview card that opens in a new tab. Tip: upload to YouTube as{' '}
                    <strong className="font-medium text-[var(--ink)]">Unlisted</strong> so
                    recruiters and NGOs never hit a login wall.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>Primary Demo Video URL</label>
                  <input
                    type="url"
                    maxLength={500}
                    value={editing.demoVideoUrl || ''}
                    onChange={(e) => setEditing({ ...editing, demoVideoUrl: e.target.value })}
                    placeholder="https://youtu.be/... or https://vimeo.com/... or LinkedIn URL"
                    className={INPUT_CLASS}
                  />
                  {(() => {
                    const detected = parseDemoVideoUrl(editing.demoVideoUrl);
                    if (!detected) return null;
                    return (
                      <p className="mt-1.5 font-mono text-[11px] text-[var(--accent)]">
                        Detected: {detected.platform} ·{' '}
                        {detected.embedType === 'external'
                          ? `External card ("Watch demo on ${detected.platform}")`
                          : 'Click-to-load video embed'}
                        {detected.mayRequireLogin
                          ? ' — consider an Unlisted YouTube link so unsigned visitors see it'
                          : ''}
                      </p>
                    );
                  })()}
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Optional Secondary Reference Post (e.g. LinkedIn / Instagram)
                  </label>
                  <input
                    type="url"
                    maxLength={500}
                    value={editing.demoVideoSecondaryUrl || ''}
                    onChange={(e) =>
                      setEditing({ ...editing, demoVideoSecondaryUrl: e.target.value })
                    }
                    placeholder="https://www.linkedin.com/posts/..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>

            {/* 2. One Custom Achievement / Milestone Link */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 space-y-4">
              <div className="flex items-start gap-2.5">
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                    Custom Achievement / Milestone Link (Optional)
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                    Highlight one meaningful milestone—e.g. &ldquo;Featured by XYZ NGO&rdquo;,
                    &ldquo;Certificate&rdquo;, or a published article. Stays hidden when left blank.
                    External HTTPS links only.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className={LABEL_CLASS}>Achievement Label</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={editing.achievementLabel || ''}
                    onChange={(e) => setEditing({ ...editing, achievementLabel: e.target.value })}
                    placeholder="e.g. Featured by XYZ NGO or Certificate"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Achievement / Proof URL</label>
                  <input
                    type="url"
                    maxLength={500}
                    value={editing.achievementUrl || ''}
                    onChange={(e) => setEditing({ ...editing, achievementUrl: e.target.value })}
                    placeholder="https://..."
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Optional Image Link (HTTPS URL only — no file upload)
                  </label>
                  <input
                    type="url"
                    maxLength={1000}
                    value={editing.achievementImageUrl || ''}
                    onChange={(e) =>
                      setEditing({ ...editing, achievementImageUrl: e.target.value })
                    }
                    placeholder="https://.../certificate-or-badge.jpg"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {isSafeExternalHttpUrl(editing.achievementImageUrl) && (
                <div>
                  <img
                    src={editing.achievementImageUrl}
                    alt={editing.achievementLabel || 'Achievement preview'}
                    referrerPolicy="no-referrer"
                    className="h-24 w-auto max-w-xs rounded-lg border border-[var(--border)] object-cover"
                  />
                </div>
              )}
            </div>

            {/* 3. PDFs from Drive (up to 4 documents) */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                      PDFs &amp; Documents from Drive (Optional — up to 4)
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                      Link presentations, reports, documentation, or design decks hosted on Google
                      Drive. Each renders as a reliable PDF card that opens in a new tab.
                    </p>
                  </div>
                </div>
                {(editing.documents || []).length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        documents: [
                          ...(editing.documents || []),
                          {
                            title: '',
                            caption: '',
                            type: 'Presentation',
                            url: '',
                          },
                        ],
                      })
                    }
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add PDF Document</span>
                  </button>
                )}
              </div>

              {(editing.documents || []).length > 0 && (
                <div className="space-y-3">
                  {(editing.documents || []).map((docItem, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                          Document {idx + 1} of 4
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              documents: (editing.documents || []).filter((_, i) => i !== idx),
                            })
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--warning)] hover:underline"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Remove</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label className={LABEL_CLASS}>Document Title *</label>
                          <input
                            type="text"
                            maxLength={140}
                            value={docItem.title}
                            onChange={(e) => {
                              const next = [...(editing.documents || [])];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setEditing({ ...editing, documents: next });
                            }}
                            placeholder="e.g. Architecture Overview & Pitch Deck"
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLASS}>Document Type</label>
                          <select
                            value={docItem.type}
                            onChange={(e) => {
                              const next = [...(editing.documents || [])];
                              next[idx] = {
                                ...next[idx],
                                type: e.target.value as ProjectDocumentType,
                              };
                              setEditing({ ...editing, documents: next });
                            }}
                            className={INPUT_CLASS}
                          >
                            {PROJECT_DOCUMENT_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <label className={LABEL_CLASS}>Short Caption</label>
                          <input
                            type="text"
                            maxLength={300}
                            value={docItem.caption}
                            onChange={(e) => {
                              const next = [...(editing.documents || [])];
                              next[idx] = { ...next[idx], caption: e.target.value };
                              setEditing({ ...editing, documents: next });
                            }}
                            placeholder="e.g. 12-slide summary of system design, field findings, and roadmap"
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className={LABEL_CLASS}>Google Drive / PDF Link *</label>
                          <input
                            type="url"
                            maxLength={500}
                            value={docItem.url}
                            onChange={(e) => {
                              const next = [...(editing.documents || [])];
                              next[idx] = { ...next[idx], url: e.target.value };
                              setEditing({ ...editing, documents: next });
                            }}
                            placeholder="https://drive.google.com/file/d/.../view"
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 4. Call-to-Action Button */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                      Project Call-to-Action Button (Optional)
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                      Invite NGOs, partners, recruiters, or collaborators to take the next step—e.g.
                      &ldquo;Partner with this product&rdquo; linking to{' '}
                      <code className="font-mono text-[11px]">/contact</code> or your email.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      ctaLabel: editing.ctaLabel?.trim() || 'Partner with this product',
                      ctaUrl: '/contact',
                    })
                  }
                  className="inline-flex min-h-8 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  Use /contact
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>Button Label</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={editing.ctaLabel || ''}
                    onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                    placeholder="e.g. Partner with this product"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Destination URL (/contact, mailto:, or https://)</label>
                  <input
                    type="text"
                    maxLength={400}
                    value={editing.ctaUrl || ''}
                    onChange={(e) => setEditing({ ...editing, ctaUrl: e.target.value })}
                    placeholder="/contact or mailto:you@example.com or https://..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || saving}
              className="rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Case Study'}
            </button>
          </div>
        </form>
      ) : (
        <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {projects.map((p) => (
            <div
              key={p.slug}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                    {p.category}
                  </span>
                  <span className="text-[var(--ink-muted)]">·</span>
                  <span
                    className={`font-mono text-[11px] uppercase tracking-wider ${
                      p.visibilityStatus === 'published'
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--warning)]'
                    }`}
                  >
                    {p.visibilityStatus}
                  </span>
                  {p.featured && (
                    <>
                      <span className="text-[var(--ink-muted)]">·</span>
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink)]">
                        Featured
                      </span>
                    </>
                  )}
                </div>
                <h3 className="mt-1 text-base font-semibold text-[var(--ink)]">{p.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-secondary)]">
                  {p.shortDescription}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(p)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  <PenSquare className="h-3.5 w-3.5" />
                  Edit
                </button>
                <Link
                  to={`/work/${p.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  <span>View</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
                <ConfirmDeleteButton
                  label={`Delete ${p.title}`}
                  onConfirm={async () => {
                    try {
                      await onDeleteProject(p.slug);
                      onNotify('ok', `Deleted project "${p.title}".`);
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
    </div>
  );
}

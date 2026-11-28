import React, { useState } from 'react';
import { PenSquare, Plus, Trash2 } from 'lucide-react';
import type {
  LiveJournalEntry,
  LiveMilestone,
  LiveProject,
  LiveSiteSettings,
} from '../../context/SiteDataContext';
import { createEmptyMilestone, INPUT_CLASS, LABEL_CLASS } from './adminTypes';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';

interface AboutTimelineTabProps {
  busy: boolean;
  settingsDraft: LiveSiteSettings;
  setSettingsDraft: React.Dispatch<React.SetStateAction<LiveSiteSettings>>;
  milestones: LiveMilestone[];
  projects: LiveProject[];
  journalEntries: LiveJournalEntry[];
  onSaveSettings: (next: LiveSiteSettings, successMsg: string) => Promise<void>;
  onUpsertMilestone: (milestone: LiveMilestone) => Promise<void>;
  onDeleteMilestone: (id: string) => Promise<void>;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

export function AboutTimelineTab({
  busy,
  settingsDraft,
  setSettingsDraft,
  milestones,
  projects,
  journalEntries,
  onSaveSettings,
  onUpsertMilestone,
  onDeleteMilestone,
  onNotify,
}: AboutTimelineTabProps) {
  const [editingMilestone, setEditingMilestone] = useState<LiveMilestone | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSaveAbout = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings(settingsDraft, 'About page content saved to Firestore.');
  };

  const handleSaveMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMilestone) return;
    if (!editingMilestone.id.trim() || !editingMilestone.title.trim()) {
      onNotify('err', 'Milestone ID and title are required.');
      return;
    }
    setSaving(true);
    try {
      await onUpsertMilestone(editingMilestone);
      onNotify('ok', `Saved milestone "${editingMilestone.title}".`);
      setEditingMilestone(null);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to save milestone.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Part 1: About Page Narrative */}
      <form onSubmit={handleSaveAbout} className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              About Page Content
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
              Story, Interests, Education &amp; Approach
            </h2>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {busy ? 'Saving...' : 'Save About Content'}
          </button>
        </div>

        <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div>
            <label htmlFor="about-story-body" className={LABEL_CLASS}>
              Personal Story Paragraphs (separate paragraphs with a blank line)
            </label>
            <textarea
              id="about-story-body"
              rows={5}
              value={settingsDraft.aboutStoryBody.join('\n\n')}
              onChange={(e) =>
                setSettingsDraft((prev) => ({
                  ...prev,
                  aboutStoryBody: e.target.value.split(/\n\s*\n/),
                }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="about-story-note" className={LABEL_CLASS}>
              Optional Draft / Editorial Note
            </label>
            <input
              id="about-story-note"
              type="text"
              value={settingsDraft.aboutStoryNote}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, aboutStoryNote: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>

          {/* Interests / Capabilities */}
          <div className="space-y-3 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                Capabilities, Analytical &amp; Creative Interests (up to 8)
              </p>
              {settingsDraft.aboutInterests.length < 8 && (
                <button
                  type="button"
                  onClick={() =>
                    setSettingsDraft((prev) => ({
                      ...prev,
                      aboutInterests: [...prev.aboutInterests, { title: '', detail: '' }],
                    }))
                  }
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Interest
                </button>
              )}
            </div>

            {settingsDraft.aboutInterests.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 sm:grid-cols-[1fr_2fr_auto] sm:items-start"
              >
                <div>
                  <label className={LABEL_CLASS}>Title</label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...settingsDraft.aboutInterests];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setSettingsDraft((prev) => ({ ...prev, aboutInterests: next }));
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Description</label>
                  <input
                    type="text"
                    value={item.detail}
                    onChange={(e) => {
                      const next = [...settingsDraft.aboutInterests];
                      next[idx] = { ...next[idx], detail: e.target.value };
                      setSettingsDraft((prev) => ({ ...prev, aboutInterests: next }));
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = settingsDraft.aboutInterests.filter((_, i) => i !== idx);
                    setSettingsDraft((prev) => ({ ...prev, aboutInterests: next }));
                  }}
                  className="mt-5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--warning)] hover:bg-[var(--surface-subtle)]"
                  aria-label="Remove interest"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
            <div>
              <label htmlFor="about-edu-title" className={LABEL_CLASS}>
                Education Title
              </label>
              <input
                id="about-edu-title"
                type="text"
                value={settingsDraft.educationTitle}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, educationTitle: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="about-edu-detail" className={LABEL_CLASS}>
                Education Details
              </label>
              <input
                id="about-edu-detail"
                type="text"
                value={settingsDraft.educationDetail}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, educationDetail: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="about-approach-title" className={LABEL_CLASS}>
                Professional Philosophy Title
              </label>
              <input
                id="about-approach-title"
                type="text"
                value={settingsDraft.aboutApproachTitle}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, aboutApproachTitle: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="about-approach-body" className={LABEL_CLASS}>
                Professional Philosophy Statement
              </label>
              <textarea
                id="about-approach-body"
                rows={3}
                value={settingsDraft.aboutApproachBody}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, aboutApproachBody: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>
      </form>

      {/* Part 2: Journey Milestones */}
      <section className="space-y-5 border-t border-[var(--border)] pt-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Professional &amp; Personal Timeline
            </p>
            <h3 className="mt-1 text-xl font-semibold tracking-tight text-[var(--ink)]">
              Journey Milestones
            </h3>
          </div>
          {!editingMilestone && (
            <button
              type="button"
              onClick={() => setEditingMilestone(createEmptyMilestone())}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Milestone
            </button>
          )}
        </div>

        {editingMilestone ? (
          <form
            onSubmit={handleSaveMilestone}
            className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <h4 className="text-base font-semibold text-[var(--ink)]">
                {editingMilestone.title ? `Edit: ${editingMilestone.title}` : 'New Journey Milestone'}
              </h4>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMilestone(null)}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || saving}
                  className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Milestone'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Document ID *</label>
                <input
                  type="text"
                  required
                  value={editingMilestone.id}
                  onChange={(e) =>
                    setEditingMilestone({ ...editingMilestone, id: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Period / Date</label>
                <input
                  type="text"
                  value={editingMilestone.period}
                  onChange={(e) =>
                    setEditingMilestone({ ...editingMilestone, period: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Category</label>
                <input
                  type="text"
                  value={editingMilestone.category}
                  onChange={(e) =>
                    setEditingMilestone({ ...editingMilestone, category: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Milestone Title *</label>
                <input
                  type="text"
                  required
                  value={editingMilestone.title}
                  onChange={(e) =>
                    setEditingMilestone({ ...editingMilestone, title: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Sort Order (lower = first)</label>
                <input
                  type="number"
                  value={editingMilestone.sortOrder}
                  onChange={(e) =>
                    setEditingMilestone({
                      ...editingMilestone,
                      sortOrder: Number(e.target.value) || 0,
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Status</label>
                <select
                  value={editingMilestone.status}
                  onChange={(e) =>
                    setEditingMilestone({
                      ...editingMilestone,
                      status: e.target.value as 'confirmed' | 'draft',
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="confirmed">Confirmed</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Visibility</label>
                <select
                  value={editingMilestone.visibility}
                  onChange={(e) =>
                    setEditingMilestone({
                      ...editingMilestone,
                      visibility: e.target.value as 'public' | 'hidden',
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="public">Public</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={editingMilestone.featuredOnHome}
                    onChange={(e) =>
                      setEditingMilestone({
                        ...editingMilestone,
                        featuredOnHome: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Show on Homepage Timeline
                </label>
              </div>

              <div>
                <label className={LABEL_CLASS}>Related Link Type</label>
                <select
                  value={editingMilestone.relatedType || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEditingMilestone({
                      ...editingMilestone,
                      relatedType:
                        val === 'work' || val === 'journal' ? val : undefined,
                      relatedSlug: val ? editingMilestone.relatedSlug : '',
                    });
                  }}
                  className={INPUT_CLASS}
                >
                  <option value="">None</option>
                  <option value="work">Work Project</option>
                  <option value="journal">Journal Entry</option>
                </select>
              </div>

              {editingMilestone.relatedType && (
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>
                    Linked {editingMilestone.relatedType === 'work' ? 'Project' : 'Journal Entry'}
                  </label>
                  <select
                    value={editingMilestone.relatedSlug || ''}
                    onChange={(e) =>
                      setEditingMilestone({ ...editingMilestone, relatedSlug: e.target.value })
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="">Select an item...</option>
                    {editingMilestone.relatedType === 'work'
                      ? projects.map((p) => (
                          <option key={p.slug} value={p.slug}>
                            {p.title}
                          </option>
                        ))
                      : journalEntries.map((j) => (
                          <option key={j.slug} value={j.slug}>
                            {j.title}
                          </option>
                        ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Description</label>
              <textarea
                rows={3}
                value={editingMilestone.description}
                onChange={(e) =>
                  setEditingMilestone({ ...editingMilestone, description: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>
          </form>
        ) : (
          <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                    <span className="text-[var(--ink-muted)]">#{m.sortOrder}</span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--accent)]">{m.period}</span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-muted)]">{m.category}</span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-muted)]">{m.visibility}</span>
                  </div>
                  <h4 className="mt-1 text-sm font-semibold text-[var(--ink)]">{m.title}</h4>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{m.description}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMilestone(m)}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <PenSquare className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <ConfirmDeleteButton
                    label={`Delete ${m.title}`}
                    onConfirm={async () => {
                      try {
                        await onDeleteMilestone(m.id);
                        onNotify('ok', `Deleted milestone "${m.title}".`);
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

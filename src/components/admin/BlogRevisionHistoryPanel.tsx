import React, { useState } from 'react';
import { History, RotateCcw, Save, Trash2 } from 'lucide-react';
import type { LiveBlogPost } from '../../context/SiteDataContext';
import { estimateBlogWordCount } from '../../content/blog';

const REVISION_STORAGE_PREFIX = 'tme-admin-blog-revisions:';
const MAX_REVISIONS_PER_POST = 10;

export interface BlogRevisionSnapshot {
  id: string;
  savedAt: string;
  label: string;
  wordCount: number;
  title: string;
  post: LiveBlogPost;
}

function getRevisionStorageKey(slug: string | null): string {
  return `${REVISION_STORAGE_PREFIX}${slug || '__new__'}`;
}

export function readBlogRevisionSnapshots(slug: string | null): BlogRevisionSnapshot[] {
  try {
    const raw = localStorage.getItem(getRevisionStorageKey(slug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BlogRevisionSnapshot =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.savedAt === 'string' &&
        Boolean(item.post)
    );
  } catch {
    return [];
  }
}

export function saveBlogRevisionSnapshot(
  slug: string | null,
  post: LiveBlogPost,
  label: string
): BlogRevisionSnapshot[] {
  const existing = readBlogRevisionSnapshots(slug);
  const snapshot: BlogRevisionSnapshot = {
    id: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString(),
    label,
    wordCount: estimateBlogWordCount(post),
    title: (post.title || 'Untitled Article').trim(),
    post: JSON.parse(JSON.stringify(post)) as LiveBlogPost,
  };
  const next = [snapshot, ...existing].slice(0, MAX_REVISIONS_PER_POST);
  try {
    localStorage.setItem(getRevisionStorageKey(slug), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export function deleteBlogRevisionSnapshot(
  slug: string | null,
  snapshotId: string
): BlogRevisionSnapshot[] {
  const next = readBlogRevisionSnapshots(slug).filter((s) => s.id !== snapshotId);
  try {
    if (next.length === 0) {
      localStorage.removeItem(getRevisionStorageKey(slug));
    } else {
      localStorage.setItem(getRevisionStorageKey(slug), JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
  return next;
}

function formatSnapshotTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

interface BlogRevisionHistoryPanelProps {
  storageSlug: string | null;
  currentPost: LiveBlogPost;
  revisions: BlogRevisionSnapshot[];
  onRevisionsChange: (next: BlogRevisionSnapshot[]) => void;
  onRestoreSnapshot: (snapshot: BlogRevisionSnapshot) => void;
}

export function BlogRevisionHistoryPanel({
  storageSlug,
  currentPost,
  revisions,
  onRevisionsChange,
  onRestoreSnapshot,
}: BlogRevisionHistoryPanelProps) {
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);

  const handleManualSnapshot = () => {
    const next = saveBlogRevisionSnapshot(storageSlug, currentPost, 'Manual checkpoint');
    onRevisionsChange(next);
  };

  const handleDeleteSnapshot = (id: string) => {
    const next = deleteBlogRevisionSnapshot(storageSlug, id);
    onRevisionsChange(next);
    if (confirmRestoreId === id) setConfirmRestoreId(null);
  };

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold text-[var(--ink)]">
              Local Version History ({revisions.length} / {MAX_REVISIONS_PER_POST})
            </p>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Snapshots are saved automatically in this browser on each publish/save, or manually below.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleManualSnapshot}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
        >
          <Save className="h-3.5 w-3.5 text-[var(--accent)]" />
          Save Snapshot Now
        </button>
      </div>

      {revisions.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-xs text-[var(--ink-muted)]">
          No local snapshots yet for this article. Click &ldquo;Save Snapshot Now&rdquo; before making major edits so you can roll back anytime.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
          {revisions.map((snap) => (
            <li
              key={snap.id}
              className="flex flex-col justify-between gap-2.5 px-3.5 py-2.5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">{snap.label}</span>
                  <span aria-hidden="true" className="text-[var(--ink-muted)]">
                    ·
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
                    {formatSnapshotTimestamp(snap.savedAt)}
                  </span>
                  <span aria-hidden="true" className="text-[var(--ink-muted)]">
                    ·
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                    {snap.wordCount.toLocaleString()} words
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[var(--ink-muted)]">
                  {snap.title}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {confirmRestoreId === snap.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreSnapshot(snap);
                        setConfirmRestoreId(null);
                      }}
                      className="inline-flex min-h-7 items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--accent-hover)]"
                    >
                      Confirm Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRestoreId(null)}
                      className="inline-flex min-h-7 items-center rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] text-[var(--ink-secondary)]"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRestoreId(snap.id)}
                    className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <RotateCcw className="h-3 w-3 text-[var(--accent)]" />
                    Restore
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDeleteSnapshot(snap.id)}
                  aria-label={`Delete snapshot from ${formatSnapshotTimestamp(snap.savedAt)}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--warning)] hover:text-[var(--warning)]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { LiveSiteSettings } from '../../context/SiteDataContext';
import { isSafeHttpOrRelativeUrl } from '../../lib/mediaUtils';
import { ResolvedImg } from '../ResolvedImg';
import {
  FRONTEND_COVERAGE,
  INPUT_CLASS,
  LABEL_CLASS,
  type AdminTab,
} from './adminTypes';

interface OverviewAssetsTabProps {
  busy: boolean;
  publishedProjectCount: number;
  totalProjectCount: number;
  publishedBlogCount: number;
  totalBlogCount: number;
  publishedJournalCount: number;
  totalJournalCount: number;
  publishedHikingCount: number;
  totalHikingCount: number;
  publishedBookCount: number;
  totalBookCount: number;
  milestoneCount: number;
  externalMediaCount: number;
  unreadInboxCount: number;
  totalInboxCount: number;
  resumeStatus: {
    checked: boolean;
    available: boolean;
    downloadUrl: string | null;
    source: 'external' | 'local' | 'none';
    sizeBytes?: number | null;
  };
  settingsDraft: LiveSiteSettings;
  setSettingsDraft: React.Dispatch<React.SetStateAction<LiveSiteSettings>>;
  onSaveSettings: (next: LiveSiteSettings, successMsg: string) => Promise<void>;
  onResumeUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onRemoveResume: () => Promise<void>;
  onPortraitUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onNavigateTab: (tab: AdminTab) => void;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

export function OverviewAssetsTab({
  busy,
  publishedProjectCount,
  totalProjectCount,
  publishedBlogCount,
  totalBlogCount,
  publishedJournalCount,
  totalJournalCount,
  publishedHikingCount,
  totalHikingCount,
  publishedBookCount,
  totalBookCount,
  milestoneCount,
  externalMediaCount,
  unreadInboxCount,
  totalInboxCount,
  resumeStatus,
  settingsDraft,
  setSettingsDraft,
  onSaveSettings,
  onResumeUpload,
  onRemoveResume,
  onPortraitUpload,
  onNavigateTab,
  onNotify,
}: OverviewAssetsTabProps) {
  const handleSaveExternalResumeUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = (settingsDraft.resumeExternalUrl || '').trim();
    if (raw && !isSafeHttpOrRelativeUrl(raw)) {
      onNotify('err', 'Please enter a valid https:// PDF URL (or leave empty to clear).');
      return;
    }
    await onSaveSettings(
      { ...settingsDraft, resumeExternalUrl: raw },
      raw
        ? 'Durable cloud résumé URL saved and linked to public download buttons.'
        : 'External résumé URL cleared.'
    );
  };

  const handleSavePortraitUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = (settingsDraft.portraitImageUrl || '').trim();
    if (raw && !isSafeHttpOrRelativeUrl(raw)) {
      onNotify('err', 'Please enter a valid https:// or /uploads/ image URL.');
      return;
    }
    await onSaveSettings(
      { ...settingsDraft, portraitImageUrl: raw },
      raw ? 'Portrait image URL saved.' : 'Portrait reset to editorial frame.'
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
          Overview &amp; Live Assets
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
          Site Health &amp; Asset Controls
        </h2>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Monitor published records across all routes, manage your résumé PDF and portrait, and
          jump directly to any frontend editor.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => onNavigateTab('projects')}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--border-strong)]"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Work Projects
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {publishedProjectCount}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {totalProjectCount} total in CMS
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('blog')}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--border-strong)]"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Blog Articles
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {publishedBlogCount}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {totalBlogCount} total in SEO CMS
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('journal')}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--border-strong)]"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Journal Entries
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {publishedJournalCount}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {totalJournalCount} total entries
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('hiking')}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--border-strong)]"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Hiking Logs
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {publishedHikingCount}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {totalHikingCount} total climbs
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('journal')}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--border-strong)]"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Books Shelf
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {publishedBookCount}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {totalBookCount} in journal
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('about')}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--border-strong)]"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Milestones
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {milestoneCount}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">Journey timeline items</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('journal')}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--border-strong)]"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            IG / YT Memories
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {externalMediaCount}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">Curated highlights</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('inbox')}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--border-strong)]"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Unread Inbox
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--accent)]">
            {unreadInboxCount}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {totalInboxCount} total enquiries
          </p>
        </button>
      </div>

      {/* Résumé & Portrait Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Résumé PDF Manager */}
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
              <div>
                <h3 className="text-base font-semibold text-[var(--ink)]">
                  Authentic Résumé / CV PDF
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Link a durable cloud PDF URL (Google Drive, Dropbox, R2, or GitHub) so it
                  survives server restarts, or upload a local PDF directly.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[var(--ink)]">
                Status:{' '}
                {resumeStatus.source === 'external'
                  ? 'Active via Durable Cloud URL'
                  : resumeStatus.source === 'local'
                    ? `Active via Local PDF (${
                        resumeStatus.sizeBytes
                          ? `${Math.max(1, Math.round(resumeStatus.sizeBytes / 1024))} KB`
                          : 'uploaded'
                      })`
                    : 'Not Linked Yet (Shows Request Modal)'}
              </span>
              {resumeStatus.available && resumeStatus.downloadUrl && (
                <a
                  href={resumeStatus.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                >
                  Open PDF
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          {/* Durable Cloud URL Form */}
          <form onSubmit={handleSaveExternalResumeUrl} className="mt-4 space-y-3">
            <div>
              <label htmlFor="admin-resume-url" className={LABEL_CLASS}>
                Durable Cloud PDF URL (Recommended — Stored in Firestore)
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  id="admin-resume-url"
                  type="url"
                  value={settingsDraft.resumeExternalUrl || ''}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, resumeExternalUrl: e.target.value }))
                  }
                  placeholder="https://drive.google.com/file/d/.../view"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Save URL
                </button>
              </div>
            </div>
          </form>

          {/* Local PDF Upload */}
          <div className="mt-4 border-t border-[var(--border)] pt-4">
            <p className="text-xs font-medium text-[var(--ink-secondary)]">
              Or upload a local PDF file (max 6 MB)
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]">
                <Upload className="h-3.5 w-3.5" />
                <span>{busy ? 'Working...' : 'Upload Local PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={busy}
                  onChange={onResumeUpload}
                  className="sr-only"
                />
              </label>

              {resumeStatus.source === 'local' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onRemoveResume}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--warning)] transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove Local PDF
                </button>
              )}

              {settingsDraft.resumeExternalUrl && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const next = { ...settingsDraft, resumeExternalUrl: '' };
                    setSettingsDraft(next);
                    onSaveSettings(next, 'External résumé URL cleared.');
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-60"
                >
                  Clear Cloud URL
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Portrait Manager */}
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex items-start gap-3">
            <ImageIcon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
            <div>
              <h3 className="text-base font-semibold text-[var(--ink)]">
                Authentic Portrait Image
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Displayed on the Home hero and About page. Uploaded images are automatically resized
                and compressed to WebP/JPEG before upload.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg)]">
              {settingsDraft.portraitImageUrl ? (
                <ResolvedImg
                  src={settingsDraft.portraitImageUrl}
                  alt="Authentic portrait preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-2 text-center text-[10px] text-[var(--ink-muted)]">
                  Editorial Placeholder
                </div>
              )}
            </div>

            <div className="flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex min-h-10 cursor-pointer touch-manipulation select-none items-center gap-2 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{busy ? 'Uploading...' : 'Upload Portrait'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={busy}
                    onChange={onPortraitUpload}
                    className="sr-only"
                  />
                </label>

                {settingsDraft.portraitImageUrl && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      const next = { ...settingsDraft, portraitImageUrl: '' };
                      setSettingsDraft(next);
                      onSaveSettings(next, 'Portrait reset to editorial frame.');
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                  >
                    Reset
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">
                PNG, JPG, or WebP. Automatically optimized client-side before saving.
              </p>
            </div>
          </div>

          <form onSubmit={handleSavePortraitUrl} className="mt-4 border-t border-[var(--border)] pt-4">
            <label htmlFor="admin-portrait-url" className={LABEL_CLASS}>
              Or paste a durable HTTPS Portrait Image URL
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                id="admin-portrait-url"
                type="text"
                value={settingsDraft.portraitImageUrl || ''}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, portraitImageUrl: e.target.value }))
                }
                placeholder="https://... or /uploads/..."
                className={INPUT_CLASS.replace('mt-1.5 ', '')}
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-60"
              >
                Save URL
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Frontend Coverage Map */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h3 className="text-base font-semibold text-[var(--ink)]">
          Frontend Coverage Map
        </h3>
        <p className="mt-1 text-xs text-[var(--ink-secondary)]">
          Every public route is connected directly to your Firestore collections.
        </p>

        <div className="mt-4 divide-y divide-[var(--border)]">
          {FRONTEND_COVERAGE.map((row) => (
            <div
              key={row.route}
              className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-medium text-[var(--accent)]">
                    {row.route}
                  </span>
                  <span className="text-sm font-medium text-[var(--ink)]">{row.pageTitle}</span>
                </div>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">{row.sections}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab(row.tab)}
                  className="inline-flex min-h-8 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  Edit Section
                </button>
                <Link
                  to={row.route}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  <span>View</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

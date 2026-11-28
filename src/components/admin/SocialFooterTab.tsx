import React from 'react';
import type { LiveSiteSettings } from '../../context/SiteDataContext';
import { INPUT_CLASS, LABEL_CLASS } from './adminTypes';

interface SocialFooterTabProps {
  busy: boolean;
  settingsDraft: LiveSiteSettings;
  setSettingsDraft: React.Dispatch<React.SetStateAction<LiveSiteSettings>>;
  onSaveSettings: (next: LiveSiteSettings, successMsg: string) => Promise<void>;
}

export function SocialFooterTab({
  busy,
  settingsDraft,
  setSettingsDraft,
  onSaveSettings,
}: SocialFooterTabProps) {
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings(settingsDraft, 'Social profiles & footer settings saved.');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            Identity &amp; Presence
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
            Social Links &amp; Footer Copy
          </h2>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {busy ? 'Saving...' : 'Save Social & Footer'}
        </button>
      </div>

      {/* Professional & Creative Profiles */}
      <section className="space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h3 className="text-base font-semibold text-[var(--ink)]">Social Profiles</h3>

        {/* GitHub */}
        <div className="grid grid-cols-1 gap-4 border-b border-[var(--border)] pb-4 sm:grid-cols-2">
          <div>
            <label htmlFor="social-gh-handle" className={LABEL_CLASS}>
              GitHub Handle / Label
            </label>
            <input
              id="social-gh-handle"
              type="text"
              value={settingsDraft.githubHandle}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, githubHandle: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="social-gh-url" className={LABEL_CLASS}>
              GitHub URL
            </label>
            <input
              id="social-gh-url"
              type="url"
              value={settingsDraft.githubUrl}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, githubUrl: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)] sm:col-span-2">
            <input
              type="checkbox"
              checked={settingsDraft.githubVerified}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, githubVerified: e.target.checked }))
              }
              className="h-4 w-4 accent-[var(--accent)]"
            />
            GitHub link is verified and ready for public clicks
          </label>
        </div>

        {/* LinkedIn */}
        <div className="grid grid-cols-1 gap-4 border-b border-[var(--border)] pb-4 sm:grid-cols-2">
          <div>
            <label htmlFor="social-li-handle" className={LABEL_CLASS}>
              LinkedIn Handle / Label
            </label>
            <input
              id="social-li-handle"
              type="text"
              value={settingsDraft.linkedinHandle}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, linkedinHandle: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="social-li-url" className={LABEL_CLASS}>
              LinkedIn URL
            </label>
            <input
              id="social-li-url"
              type="url"
              value={settingsDraft.linkedinUrl}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, linkedinUrl: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)] sm:col-span-2">
            <input
              type="checkbox"
              checked={settingsDraft.linkedinVerified}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, linkedinVerified: e.target.checked }))
              }
              className="h-4 w-4 accent-[var(--accent)]"
            />
            LinkedIn link is verified and ready for public clicks
          </label>
        </div>

        {/* Instagram & YouTube */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="social-ig-handle" className={LABEL_CLASS}>
              Instagram Handle
            </label>
            <input
              id="social-ig-handle"
              type="text"
              value={settingsDraft.instagramHandle}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, instagramHandle: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="social-ig-url" className={LABEL_CLASS}>
              Instagram URL
            </label>
            <input
              id="social-ig-url"
              type="url"
              value={settingsDraft.instagramUrl}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, instagramUrl: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="social-yt-handle" className={LABEL_CLASS}>
              YouTube Channel Name
            </label>
            <input
              id="social-yt-handle"
              type="text"
              value={settingsDraft.youtubeHandle}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, youtubeHandle: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="social-yt-url" className={LABEL_CLASS}>
              YouTube URL
            </label>
            <input
              id="social-yt-url"
              type="url"
              value={settingsDraft.youtubeUrl}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, youtubeUrl: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </section>

      {/* Footer Copy */}
      <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div>
          <h3 className="text-base font-semibold text-[var(--ink)]">Footer Statement &amp; Privacy</h3>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Keep public copy grounded and human — avoid exposing private internal planning
            frameworks.
          </p>
        </div>

        <div>
          <label htmlFor="footer-philosophy" className={LABEL_CLASS}>
            Footer Philosophy / Closing Line
          </label>
          <textarea
            id="footer-philosophy"
            rows={2}
            value={settingsDraft.philosophy}
            onChange={(e) =>
              setSettingsDraft((prev) => ({ ...prev, philosophy: e.target.value }))
            }
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="footer-privacy" className={LABEL_CLASS}>
            Privacy Note
          </label>
          <textarea
            id="footer-privacy"
            rows={2}
            value={settingsDraft.privacyNote}
            onChange={(e) =>
              setSettingsDraft((prev) => ({ ...prev, privacyNote: e.target.value }))
            }
            className={INPUT_CLASS}
          />
        </div>
      </section>
    </form>
  );
}

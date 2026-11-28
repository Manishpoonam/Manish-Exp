import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { LiveSiteSettings } from '../../context/SiteDataContext';
import { INPUT_CLASS, LABEL_CLASS } from './adminTypes';

interface HomeHeroTabProps {
  busy: boolean;
  settingsDraft: LiveSiteSettings;
  setSettingsDraft: React.Dispatch<React.SetStateAction<LiveSiteSettings>>;
  onSaveSettings: (next: LiveSiteSettings, successMsg: string) => Promise<void>;
}

export function HomeHeroTab({
  busy,
  settingsDraft,
  setSettingsDraft,
  onSaveSettings,
}: HomeHeroTabProps) {
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings(settingsDraft, 'Home & Hero settings saved to Firestore.');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            Homepage Editorial Controls
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
            Home, Hero &amp; Currently Exploring
          </h2>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {busy ? 'Saving...' : 'Save Home Changes'}
        </button>
      </div>

      {/* Section 1: Hero & Identity */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <h3 className="text-base font-semibold text-[var(--ink)]">01 · Hero &amp; Identity</h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="home-owner-name" className={LABEL_CLASS}>
              Owner Full Name
            </label>
            <input
              id="home-owner-name"
              type="text"
              value={settingsDraft.ownerName}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, ownerName: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="home-brand-title" className={LABEL_CLASS}>
              Brand / Platform Title
            </label>
            <input
              id="home-brand-title"
              type="text"
              value={settingsDraft.brandTitle}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, brandTitle: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="home-hero-headline" className={LABEL_CLASS}>
            Hero Headline
          </label>
          <input
            id="home-hero-headline"
            type="text"
            value={settingsDraft.heroHeadline}
            onChange={(e) =>
              setSettingsDraft((prev) => ({ ...prev, heroHeadline: e.target.value }))
            }
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="home-hero-desc" className={LABEL_CLASS}>
            Hero Supporting Statement
          </label>
          <textarea
            id="home-hero-desc"
            rows={3}
            value={settingsDraft.heroSupportingDescription}
            onChange={(e) =>
              setSettingsDraft((prev) => ({
                ...prev,
                heroSupportingDescription: e.target.value,
              }))
            }
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="home-focus-role" className={LABEL_CLASS}>
              Professional Positioning / Role
            </label>
            <input
              id="home-focus-role"
              type="text"
              value={settingsDraft.professionalFocusRole}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, professionalFocusRole: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="home-focus-tech" className={LABEL_CLASS}>
              Core Focus / Tech Stack Line
            </label>
            <input
              id="home-focus-tech"
              type="text"
              value={settingsDraft.professionalFocusTech}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, professionalFocusTech: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="home-portrait-caption" className={LABEL_CLASS}>
            Portrait Caption
          </label>
          <input
            id="home-portrait-caption"
            type="text"
            value={settingsDraft.portraitCaption}
            onChange={(e) =>
              setSettingsDraft((prev) => ({ ...prev, portraitCaption: e.target.value }))
            }
            className={INPUT_CLASS}
          />
        </div>
      </section>

      {/* Section 2: Introduction */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <h3 className="text-base font-semibold text-[var(--ink)]">02 · Introduction</h3>
        <div>
          <label htmlFor="home-intro-heading" className={LABEL_CLASS}>
            Introduction Heading
          </label>
          <input
            id="home-intro-heading"
            type="text"
            value={settingsDraft.introHeading}
            onChange={(e) =>
              setSettingsDraft((prev) => ({ ...prev, introHeading: e.target.value }))
            }
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="home-intro-body" className={LABEL_CLASS}>
            Introduction Paragraphs (separate paragraphs with a blank line)
          </label>
          <textarea
            id="home-intro-body"
            rows={5}
            value={settingsDraft.introBody.join('\n\n')}
            onChange={(e) =>
              setSettingsDraft((prev) => ({
                ...prev,
                introBody: e.target.value.split(/\n\s*\n/),
              }))
            }
            className={INPUT_CLASS}
          />
        </div>
      </section>

      {/* Section 3: Currently Exploring */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              05 · Currently Exploring (Learning Dashboard)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Manage up to 6 active learning tracks, technologies, skills, or experiments. No
              fabricated progress percentages.
            </p>
          </div>
          {settingsDraft.currentlyExploringItems.length < 6 && (
            <button
              type="button"
              onClick={() =>
                setSettingsDraft((prev) => ({
                  ...prev,
                  currentlyExploringItems: [
                    ...prev.currentlyExploringItems,
                    { label: '', detail: '' },
                  ],
                }))
              }
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Track
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="home-exploring-title" className={LABEL_CLASS}>
              Section Title
            </label>
            <input
              id="home-exploring-title"
              type="text"
              value={settingsDraft.currentlyExploringTitle}
              onChange={(e) =>
                setSettingsDraft((prev) => ({
                  ...prev,
                  currentlyExploringTitle: e.target.value,
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="home-exploring-updated" className={LABEL_CLASS}>
              Latest Update Date / Label
            </label>
            <input
              id="home-exploring-updated"
              type="text"
              value={settingsDraft.currentlyExploringUpdated}
              onChange={(e) =>
                setSettingsDraft((prev) => ({
                  ...prev,
                  currentlyExploringUpdated: e.target.value,
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="space-y-3">
          {settingsDraft.currentlyExploringItems.map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 sm:grid-cols-[1fr_2fr_auto] sm:items-start"
            >
              <div>
                <label className={LABEL_CLASS}>Topic / Status Label</label>
                <input
                  type="text"
                  value={item.label}
                  placeholder="e.g. Systems & Architecture"
                  onChange={(e) => {
                    const next = [...settingsDraft.currentlyExploringItems];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setSettingsDraft((prev) => ({ ...prev, currentlyExploringItems: next }));
                  }}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Details &amp; Current Focus</label>
                <input
                  type="text"
                  value={item.detail}
                  placeholder="What you are studying or building right now..."
                  onChange={(e) => {
                    const next = [...settingsDraft.currentlyExploringItems];
                    next[idx] = { ...next[idx], detail: e.target.value };
                    setSettingsDraft((prev) => ({ ...prev, currentlyExploringItems: next }));
                  }}
                  className={INPUT_CLASS}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = settingsDraft.currentlyExploringItems.filter((_, i) => i !== idx);
                  setSettingsDraft((prev) => ({ ...prev, currentlyExploringItems: next }));
                }}
                className="mt-5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--warning)] hover:bg-[var(--surface-subtle)]"
                aria-label="Remove exploring item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Closing CTA */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <h3 className="text-base font-semibold text-[var(--ink)]">07 · Closing Contact CTA</h3>
        <div>
          <label htmlFor="home-cta-headline" className={LABEL_CLASS}>
            CTA Headline
          </label>
          <input
            id="home-cta-headline"
            type="text"
            value={settingsDraft.closingCtaHeadline}
            onChange={(e) =>
              setSettingsDraft((prev) => ({ ...prev, closingCtaHeadline: e.target.value }))
            }
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="home-cta-subcopy" className={LABEL_CLASS}>
            CTA Supporting Copy
          </label>
          <textarea
            id="home-cta-subcopy"
            rows={2}
            value={settingsDraft.closingCtaSubcopy}
            onChange={(e) =>
              setSettingsDraft((prev) => ({ ...prev, closingCtaSubcopy: e.target.value }))
            }
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="home-cta-btn" className={LABEL_CLASS}>
            Primary Button Label
          </label>
          <input
            id="home-cta-btn"
            type="text"
            value={settingsDraft.closingCtaButtonLabel}
            onChange={(e) =>
              setSettingsDraft((prev) => ({ ...prev, closingCtaButtonLabel: e.target.value }))
            }
            className={INPUT_CLASS}
          />
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {busy ? 'Saving...' : 'Save Home Changes'}
        </button>
      </div>
    </form>
  );
}

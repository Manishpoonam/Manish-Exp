import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import {
  useSiteData,
  type LiveSiteSettings,
} from '../context/SiteDataContext';
import { OWNER_ADMIN_EMAIL } from '../lib/firebase';
import { useResume } from '../components/ResumeContext';
import { fileToDataUrl } from '../lib/mediaUtils';
import { saveMediaAssetToFirestore } from '../lib/mediaStore';
import { NAV_TABS, type AdminTab, type CropAspectPreset } from '../components/admin/adminTypes';
import { ImageCropModal } from '../components/admin/ImageCropModal';
import { OverviewAssetsTab } from '../components/admin/OverviewAssetsTab';
import { InboxTab } from '../components/admin/InboxTab';
import { HomeHeroTab } from '../components/admin/HomeHeroTab';
import { WorkProjectsTab } from '../components/admin/WorkProjectsTab';
import { BlogTab } from '../components/admin/BlogTab';
import { JournalMediaTab } from '../components/admin/JournalMediaTab';
import { HikingTab } from '../components/admin/HikingTab';
import { AboutTimelineTab } from '../components/admin/AboutTimelineTab';
import { SocialFooterTab } from '../components/admin/SocialFooterTab';

export function AdminPage() {
  const {
    authReady,
    user,
    isAdmin,
    signInWithGoogle,
    signOutUser,
    getIdToken,
    siteSettings,
    projects,
    blogPosts,
    journalEntries,
    milestones,
    externalMedia,
    hikingEntries,
    books,
    contactMessages,
    hasFirestoreSettings,
    firestoreProjectCount,
    firestoreBlogCount,
    firestoreJournalCount,
    firestoreMilestoneCount,
    firestoreMediaCount,
    firestoreHikingCount,
    firestoreBookCount,
    seedDefaultsToFirestore,
    saveSiteSettings,
    upsertProject,
    deleteProject,
    upsertBlogPost,
    deleteBlogPost,
    upsertJournalEntry,
    deleteJournalEntry,
    upsertMilestone,
    deleteMilestone,
    upsertExternalMedia,
    deleteExternalMedia,
    upsertHikingEntry,
    deleteHikingEntry,
    upsertBook,
    deleteBook,
    updateContactStatus,
    deleteContactMessage,
  } = useSiteData();

  const { status: resumeStatus, refreshResumeStatus } = useResume();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [bannerNotice, setBannerNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [pendingCrop, setPendingCrop] = useState<{
    file: File;
    assetName: string;
    defaultPreset: CropAspectPreset;
    title: string;
    resolve: (url: string | null) => void;
  } | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<LiveSiteSettings>(siteSettings);
  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  const notify = useCallback((type: 'ok' | 'err', text: string) => {
    setBannerNotice({ type, text });
    setTimeout(() => {
      setBannerNotice((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  }, []);

  useEffect(() => {
    document.title = 'Admin Panel — The Manish Experience';
  }, []);

  const handleSaveSiteSettings = useCallback(
    async (nextSettings: LiveSiteSettings, successMessage: string) => {
      setBusy(true);
      try {
        await saveSiteSettings(nextSettings);
        notify('ok', successMessage);
      } catch (err) {
        notify('err', err instanceof Error ? err.message : 'Failed to save settings.');
      } finally {
        setBusy(false);
      }
    },
    [saveSiteSettings, notify]
  );

  const handleSeed = useCallback(async () => {
    setBusy(true);
    try {
      await seedDefaultsToFirestore();
      notify('ok', 'Starter content synced to Firestore.');
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to seed Firestore.');
    } finally {
      setBusy(false);
    }
  }, [seedDefaultsToFirestore, notify]);

  const handleResumeUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      setBusy(true);
      try {
        const token = await getIdToken();
        const base64Pdf = await fileToDataUrl(file);
        const res = await fetch('/api/admin/resume', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ filename: file.name, base64Pdf }),
        });
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error(
            'Local server uploads are unavailable on static hosting (Cloudflare Pages). Please paste a durable HTTPS PDF link (e.g., Google Drive) instead.'
          );
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Resume upload failed');
        await refreshResumeStatus();
        notify('ok', 'Authentic PDF résumé uploaded and linked to public download buttons.');
      } catch (err) {
        notify('err', err instanceof Error ? err.message : 'Upload failed.');
      } finally {
        setBusy(false);
      }
    },
    [getIdToken, refreshResumeStatus, notify]
  );

  const handleRemoveResume = useCallback(async () => {
    setBusy(true);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/admin/resume', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to remove résumé PDF');
      await refreshResumeStatus();
      notify('ok', 'Local résumé PDF removed.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Remove failed.');
    } finally {
      setBusy(false);
    }
  }, [getIdToken, refreshResumeStatus, notify]);

  const handleUploadImageAsset = useCallback(
    (
      file: File,
      assetName: string,
      defaultPreset: CropAspectPreset = 'cover'
    ): Promise<string | null> => {
      if (file.type && !file.type.startsWith('image/')) {
        notify('err', 'Please select a valid image file (JPG, PNG, or WebP).');
        return Promise.resolve(null);
      }

      const titleByPreset: Record<CropAspectPreset, string> = {
        cover: 'Frame Cover Photo',
        trail: 'Frame Mountain / Summit Photo',
        gallery: 'Frame Collage Photo',
        portrait: 'Frame Portrait Photo',
        book: 'Frame Book Cover',
        square: 'Frame Square Photo',
      };

      return new Promise((resolve) => {
        setPendingCrop({
          file,
          assetName,
          defaultPreset,
          title: titleByPreset[defaultPreset] || 'Frame & Compress Photo',
          resolve,
        });
      });
    },
    [notify]
  );

  const handlePortraitUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const inputEl = e.target;
      const file = inputEl.files?.[0];
      if (!file) return;
      try {
        const url = await handleUploadImageAsset(file, 'manish-portrait', 'portrait');
        if (url) {
          const next = { ...settingsDraft, portraitImageUrl: url };
          setSettingsDraft(next);
          await saveSiteSettings(next);
          notify('ok', 'Portrait cropped, compressed, and saved live to cloud.');
        }
      } finally {
        inputEl.value = '';
      }
    },
    [handleUploadImageAsset, settingsDraft, saveSiteSettings, notify]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[var(--bg)] p-8 text-[var(--ink)]">
        <div className="mx-auto max-w-md pt-20 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">Checking authentication status...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[var(--bg)] px-5 py-16 text-[var(--ink)]">
        <div className="mx-auto max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-secondary)]">
            The Manish Experience
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)]">
            Admin Console
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Sign in with the verified owner Google account (
            <code className="font-mono text-xs">{OWNER_ADMIN_EMAIL}</code>) to manage every page,
            case study, journal entry, milestone, upload, and contact enquiry.
          </p>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => signInWithGoogle().catch((e) => notify('err', e.message))}
              className="flex min-h-11 w-full items-center justify-center rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              Sign in with Google
            </button>
            <Link
              to="/"
              className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to Public Website</span>
            </Link>
          </div>
          {bannerNotice && (
            <p className="mt-4 text-xs text-[var(--warning)]">{bannerNotice.text}</p>
          )}
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[var(--bg)] px-5 py-16 text-[var(--ink)]">
        <div className="mx-auto max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--warning)]" />
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
                Admin Access Restricted
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Signed in as <strong className="text-[var(--ink)]">{user.email}</strong>. Only the
                verified owner account ({OWNER_ADMIN_EMAIL}) has permission to edit site content
                or view the contact inbox.
              </p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => signOutUser()}
              className="inline-flex min-h-10 items-center rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              Sign Out
            </button>
            <Link
              to="/"
              className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const needsSeed =
    !hasFirestoreSettings ||
    firestoreProjectCount === 0 ||
    firestoreBlogCount === 0 ||
    firestoreJournalCount === 0 ||
    firestoreMilestoneCount === 0 ||
    firestoreMediaCount === 0 ||
    firestoreHikingCount === 0 ||
    firestoreBookCount === 0;

  const unreadCount = contactMessages.filter((m) => m.status === 'new').length;
  const publishedProjectsCount = projects.filter((p) => p.visibilityStatus === 'published').length;
  const publishedBlogCount = blogPosts.filter((b) => b.status === 'published').length;
  const publishedJournalCount = journalEntries.filter(
    (j) => j.visibilityStatus === 'published'
  ).length;
  const publishedHikingCount = hikingEntries.filter(
    (h) => h.visibilityStatus === 'published'
  ).length;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Live Site</span>
            </Link>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-[var(--ink)]">
                Admin CMS
              </h1>
              <p className="hidden text-[11px] text-[var(--ink-muted)] sm:block">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOutUser()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Mobile / Tablet Horizontal Tab Bar */}
        <nav
          aria-label="Admin sections"
          className="flex gap-1.5 overflow-x-auto border-t border-[var(--border)] px-5 py-2 lg:hidden"
        >
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {tab.id === 'inbox' && unreadCount > 0 && (
                  <span className="ml-0.5 font-mono text-[10px] opacity-90">({unreadCount})</span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[240px_1fr]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block">
          <nav aria-label="Admin navigation" className="sticky top-24 space-y-1">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border-strong)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] border border-transparent'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </span>
                  {tab.id === 'inbox' && unreadCount > 0 && (
                    <span className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Panel Content */}
        <main className="min-w-0 space-y-6">
          {bannerNotice && (
            <div
              role="status"
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
                bannerNotice.type === 'ok'
                  ? 'border-[var(--accent)]/30 bg-[var(--surface)] text-[var(--ink)]'
                  : 'border-[var(--warning)]/40 bg-[var(--surface)] text-[var(--warning)]'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span>{bannerNotice.text}</span>
            </div>
          )}

          {needsSeed && (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Database className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-medium text-[var(--ink)]">
                    Sync Starter Content to Firestore
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    One or more Firestore collections are currently empty. Sync default starter
                    records once so you can edit them live.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleSeed}
                className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {busy ? 'Syncing...' : 'Sync Starter Data'}
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewAssetsTab
              busy={busy}
              publishedProjectCount={publishedProjectsCount}
              totalProjectCount={projects.length}
              publishedBlogCount={publishedBlogCount}
              totalBlogCount={blogPosts.length}
              publishedJournalCount={publishedJournalCount}
              totalJournalCount={journalEntries.length}
              publishedHikingCount={publishedHikingCount}
              totalHikingCount={hikingEntries.length}
              publishedBookCount={books.filter((b) => b.visibility === 'public').length}
              totalBookCount={books.length}
              milestoneCount={milestones.length}
              externalMediaCount={externalMedia.length}
              unreadInboxCount={unreadCount}
              totalInboxCount={contactMessages.length}
              resumeStatus={resumeStatus}
              settingsDraft={settingsDraft}
              setSettingsDraft={setSettingsDraft}
              onSaveSettings={handleSaveSiteSettings}
              onResumeUpload={handleResumeUpload}
              onRemoveResume={handleRemoveResume}
              onPortraitUpload={handlePortraitUpload}
              onNavigateTab={setActiveTab}
              onNotify={notify}
            />
          )}

          {activeTab === 'inbox' && (
            <InboxTab
              messages={contactMessages}
              onUpdateStatus={updateContactStatus}
              onDelete={deleteContactMessage}
              onNotify={notify}
            />
          )}

          {activeTab === 'home' && (
            <HomeHeroTab
              busy={busy}
              settingsDraft={settingsDraft}
              setSettingsDraft={setSettingsDraft}
              onSaveSettings={handleSaveSiteSettings}
            />
          )}

          {activeTab === 'projects' && (
            <WorkProjectsTab
              busy={busy}
              projects={projects}
              onUpsertProject={upsertProject}
              onDeleteProject={deleteProject}
              onUploadImage={handleUploadImageAsset}
              onNotify={notify}
            />
          )}

          {activeTab === 'blog' && (
            <BlogTab
              busy={busy}
              blogPosts={blogPosts}
              defaultAuthor={siteSettings.ownerName || 'Manish Kumar Kashyap'}
              authorPortraitUrl={siteSettings.portraitImageUrl}
              defaultAuthorBio={siteSettings.heroSupportingDescription}
              onUpsertBlogPost={upsertBlogPost}
              onDeleteBlogPost={deleteBlogPost}
              onUploadImage={handleUploadImageAsset}
              onNotify={notify}
            />
          )}

          {activeTab === 'journal' && (
            <JournalMediaTab
              busy={busy}
              journalEntries={journalEntries}
              books={books}
              externalMedia={externalMedia}
              projects={projects}
              onUpsertJournal={upsertJournalEntry}
              onDeleteJournal={deleteJournalEntry}
              onUpsertBook={upsertBook}
              onDeleteBook={deleteBook}
              onUpsertMedia={upsertExternalMedia}
              onDeleteMedia={deleteExternalMedia}
              onUploadImage={handleUploadImageAsset}
              onNotify={notify}
            />
          )}

          {activeTab === 'hiking' && (
            <HikingTab
              busy={busy}
              hikingEntries={hikingEntries}
              onUpsertHike={upsertHikingEntry}
              onDeleteHike={deleteHikingEntry}
              onUploadImage={handleUploadImageAsset}
              onNotify={notify}
            />
          )}

          {activeTab === 'about' && (
            <AboutTimelineTab
              busy={busy}
              settingsDraft={settingsDraft}
              setSettingsDraft={setSettingsDraft}
              milestones={milestones}
              projects={projects}
              journalEntries={journalEntries}
              onSaveSettings={handleSaveSiteSettings}
              onUpsertMilestone={upsertMilestone}
              onDeleteMilestone={deleteMilestone}
              onNotify={notify}
            />
          )}

          {activeTab === 'social' && (
            <SocialFooterTab
              busy={busy}
              settingsDraft={settingsDraft}
              setSettingsDraft={setSettingsDraft}
              onSaveSettings={handleSaveSiteSettings}
            />
          )}
        </main>
      </div>

      {pendingCrop && (
        <ImageCropModal
          file={pendingCrop.file}
          defaultPreset={pendingCrop.defaultPreset}
          title={pendingCrop.title}
          onCancel={() => {
            const current = pendingCrop;
            setPendingCrop(null);
            current.resolve(null);
          }}
          onConfirm={async (compressed) => {
            const current = pendingCrop;
            setBusy(true);
            try {
              const mediaRef = await saveMediaAssetToFirestore(
                current.assetName,
                compressed.dataUrl
              );
              setPendingCrop(null);
              notify(
                'ok',
                `Photo cropped & saved (${compressed.sizeKB} KB ${compressed.format}, ${compressed.width}×${compressed.height}) — remember to save your entry.`
              );
              current.resolve(mediaRef);
            } catch (err) {
              notify('err', err instanceof Error ? err.message : 'Image upload failed.');
              setPendingCrop(null);
              current.resolve(null);
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
    </div>
  );
}

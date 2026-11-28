import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { X, FileText, Mail, Check, Copy, ExternalLink, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RESUME_CONFIG, VERIFIED_EMAIL } from '../config/social';
import { useSiteData } from '../context/SiteDataContext';
import { isSafeHttpOrRelativeUrl } from '../lib/mediaUtils';

interface ResumeStatus {
  checked: boolean;
  available: boolean;
  downloadUrl: string | null;
  source: 'external' | 'local' | 'none';
  sizeBytes?: number | null;
}

interface ResumeContextValue {
  status: ResumeStatus;
  refreshResumeStatus: () => Promise<void>;
  triggerResumeAction: () => void;
}

const ResumeContext = createContext<ResumeContextValue | null>(null);

export function useResume(): ResumeContextValue {
  const ctx = useContext(ResumeContext);
  if (!ctx) {
    throw new Error('useResume must be used within ResumeProvider');
  }
  return ctx;
}

export function ResumeProvider({ children }: { children: React.ReactNode }) {
  const { siteSettings } = useSiteData();
  const [localStatus, setLocalStatus] = useState<{
    checked: boolean;
    available: boolean;
    downloadUrl: string | null;
    sizeBytes?: number | null;
  }>({
    checked: false,
    available: false,
    downloadUrl: null,
    sizeBytes: null,
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const externalResumeUrl = useMemo(() => {
    const raw = (siteSettings.resumeExternalUrl || '').trim();
    return raw && isSafeHttpOrRelativeUrl(raw) ? raw : null;
  }, [siteSettings.resumeExternalUrl]);

  const refreshResumeStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/resume-status');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        setLocalStatus({ checked: true, available: false, downloadUrl: null, sizeBytes: null });
        return;
      }
      const data = await res.json();
      setLocalStatus({
        checked: true,
        available: Boolean(data.available),
        downloadUrl: data.downloadUrl || null,
        sizeBytes: typeof data.sizeBytes === 'number' ? data.sizeBytes : null,
      });
    } catch {
      setLocalStatus({ checked: true, available: false, downloadUrl: null, sizeBytes: null });
    }
  }, []);

  useEffect(() => {
    if (externalResumeUrl) {
      setLocalStatus((prev) => (prev.checked ? prev : { checked: true, available: false, downloadUrl: null, sizeBytes: null }));
      return;
    }
    refreshResumeStatus();
  }, [externalResumeUrl, refreshResumeStatus]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen]);

  const status = useMemo<ResumeStatus>(() => {
    if (externalResumeUrl) {
      return {
        checked: true,
        available: true,
        downloadUrl: externalResumeUrl,
        source: 'external',
        sizeBytes: null,
      };
    }
    if (localStatus.available && localStatus.downloadUrl) {
      return {
        checked: localStatus.checked,
        available: true,
        downloadUrl: localStatus.downloadUrl,
        source: 'local',
        sizeBytes: localStatus.sizeBytes,
      };
    }
    return {
      checked: localStatus.checked,
      available: false,
      downloadUrl: null,
      source: 'none',
      sizeBytes: null,
    };
  }, [externalResumeUrl, localStatus]);

  const triggerResumeAction = useCallback(() => {
    if (status.available && status.downloadUrl) {
      const anchor = document.createElement('a');
      anchor.href = status.downloadUrl;
      if (status.source === 'external') {
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
      } else {
        anchor.download = RESUME_CONFIG.fileName;
      }
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      return;
    }
    setIsModalOpen(true);
  }, [status]);

  const handleCopyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(VERIFIED_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Fallback ignored
    }
  }, []);

  const contextValue = useMemo(
    () => ({ status, refreshResumeStatus, triggerResumeAction }),
    [status, refreshResumeStatus, triggerResumeAction]
  );

  return (
    <ResumeContext.Provider value={contextValue}>
      {children}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resume-modal-title"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-[var(--ink)] shadow-xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--ink-muted)]">
                  Hiring &amp; Credentials
                </p>
                <h2
                  id="resume-modal-title"
                  className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--ink)]"
                >
                  Curriculum Vitae / Résumé
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                aria-label="Close résumé dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4">
              <div className="flex items-start gap-3">
                <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div className="text-sm leading-relaxed text-[var(--ink)]">
                  <p className="font-medium">Authentic PDF Pending Upload</p>
                  <p className="mt-1 text-[var(--ink-secondary)]">
                    No placeholder or fabricated résumé PDF is generated on this site. Manish can
                    upload his verified PDF or link a cloud-hosted PDF directly from the{' '}
                    <Link
                      to="/admin"
                      onClick={() => setIsModalOpen(false)}
                      className="font-medium text-[var(--accent)] underline underline-offset-4"
                    >
                      Admin Panel
                    </Link>
                    , after which this button opens or downloads it immediately.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <p className="text-sm text-[var(--ink-secondary)]">
                Need the current résumé copy right now for an opportunity or review? Request it
                directly via verified email:
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={`mailto:${VERIFIED_EMAIL}?subject=R%C3%A9sum%C3%A9%20Request%20%E2%80%94%20The%20Manish%20Experience`}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
                >
                  <Mail className="h-4 w-4" />
                  Request via Email
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-4 w-4 text-[var(--accent)]" />
                      Email Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Email
                    </>
                  )}
                </button>
                <Link
                  to="/contact"
                  onClick={() => setIsModalOpen(false)}
                  className="inline-flex min-h-10 items-center gap-1.5 px-2 py-2 text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] whitespace-nowrap shrink-0"
                >
                  Open Contact Page
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </ResumeContext.Provider>
  );
}

export function ResumeActionLabel() {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Résumé</span>
    </span>
  );
}

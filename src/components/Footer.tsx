import { Link } from 'react-router-dom';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { PRIMARY_NAV } from '../config/navigation';
import { SITE_CONFIG } from '../config/site';
import { VERIFIED_EMAIL } from '../config/social';
import { useResume } from './ResumeContext';
import { useSiteData } from '../context/SiteDataContext';

export function Footer() {
  const { triggerResumeAction } = useResume();
  const { siteSettings } = useSiteData();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
      <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <p className="font-editorial text-xl font-medium tracking-[-0.02em] text-[var(--ink)]">
              {siteSettings.ownerName}
            </p>
            <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
              {siteSettings.brandTitle}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
              {siteSettings.philosophy}
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-medium text-[var(--ink-muted)]">Navigation</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {PRIMARY_NAV.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="inline-block py-0.5 text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2">
                <Link
                  to="/admin"
                  className="inline-block py-0.5 text-xs text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
                >
                  Admin Panel
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-medium text-[var(--ink-muted)]">Connect &amp; Credentials</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href={`mailto:${VERIFIED_EMAIL}`}
                  className="inline-flex items-center gap-1.5 py-0.5 text-[var(--ink)] transition-colors hover:text-[var(--accent)] break-all"
                >
                  <span>{VERIFIED_EMAIL}</span>
                </a>
              </li>
              {siteSettings.githubVerified && (
                <li>
                  <a
                    href={siteSettings.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 py-0.5 text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
                  >
                    <span>GitHub ({siteSettings.githubHandle})</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              )}
              {siteSettings.linkedinVerified && (
                <li>
                  <a
                    href={siteSettings.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 py-0.5 text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]"
                  >
                    <span>LinkedIn ({siteSettings.linkedinHandle})</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              )}
              <li className="pt-1.5">
                <button
                  type="button"
                  onClick={triggerResumeAction}
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                >
                  Download Résumé (PDF)
                </button>
              </li>
              <li>
                <a
                  href="/rss.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 py-0.5 text-xs font-mono text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
                >
                  <span>Blog RSS Feed (/rss.xml)</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-[var(--ink-secondary)]">
              © {SITE_CONFIG.copyrightYear} {siteSettings.ownerName}. All rights reserved.
            </p>
            <p className="max-w-xl leading-relaxed">{siteSettings.privacyNote}</p>
          </div>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex min-h-9 items-center gap-1.5 self-start rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] sm:self-auto whitespace-nowrap shrink-0"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}

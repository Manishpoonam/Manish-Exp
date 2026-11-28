import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { VERIFIED_EMAIL } from '../config/social';
import { ContactForm } from '../components/ContactForm';
import { ResumeActionLabel, useResume } from '../components/ResumeContext';
import { useSiteData } from '../context/SiteDataContext';

export function ContactPage() {
  const { triggerResumeAction } = useResume();
  const { siteSettings } = useSiteData();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(VERIFIED_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <MainLayout
      title={`Contact — ${siteSettings.ownerName}`}
      description="Reach out to Manish Kumar Kashyap for professional opportunities, collaborations, business enquiries, or community initiatives."
    >
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <p className="text-xs font-medium text-[var(--ink-muted)]">Contact</p>
          <h1 className="font-editorial mt-3 max-w-3xl text-4xl font-medium tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
            Let’s start a conversation.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
            Whether it is a professional opportunity, a product collaboration, a community
            initiative, or a thoughtful question—reach out directly below.
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <aside className="space-y-6 lg:col-span-5">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <p className="text-xs font-medium text-[var(--ink-muted)]">Direct Email</p>
                <a
                  href={`mailto:${VERIFIED_EMAIL}`}
                  className="mt-2.5 block text-lg font-semibold text-[var(--ink)] transition-colors hover:text-[var(--accent)] break-all"
                >
                  {VERIFIED_EMAIL}
                </a>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:${VERIFIED_EMAIL}`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Email Directly</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Address</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  Credentials &amp; Profiles
                </p>

                <div className="space-y-4 text-sm">
                  {siteSettings.linkedinVerified && (
                    <div className="border-b border-[var(--border)] pb-3.5">
                      <p className="font-medium text-[var(--ink)]">LinkedIn</p>
                      <a
                        href={siteSettings.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[var(--accent)] hover:text-[var(--accent-hover)]"
                      >
                        <span>{siteSettings.linkedinHandle}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  {siteSettings.githubVerified && (
                    <div className="border-b border-[var(--border)] pb-3.5">
                      <p className="font-medium text-[var(--ink)]">GitHub</p>
                      <a
                        href={siteSettings.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[var(--accent)] hover:text-[var(--accent-hover)]"
                      >
                        <span>{siteSettings.githubHandle}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  <div>
                    <p className="font-medium text-[var(--ink)]">Curriculum Vitae / Résumé</p>
                    <button
                      type="button"
                      onClick={triggerResumeAction}
                      className="mt-2.5 inline-flex min-h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                    >
                      <ResumeActionLabel />
                    </button>
                  </div>
                </div>
              </div>
            </aside>

            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}

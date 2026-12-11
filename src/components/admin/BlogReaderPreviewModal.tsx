import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  HelpCircle,
  Layers,
  List,
  ListChecks,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';
import type { LiveBlogPost } from '../../context/SiteDataContext';
import {
  BLOG_POST_STATUS_LABELS,
  estimateBlogWordCount,
  estimateReadingTimeMinutes,
  formatBlogDate,
  slugifyBlogText,
} from '../../content/blog';
import { isSafeExternalHttpUrl } from '../../lib/mediaUtils';
import { BlogCoverVisual } from '../BlogCoverVisual';
import { ResolvedImg } from '../ResolvedImg';
import { renderRichBodyBlocks } from '../blog/blogRichBody';

interface BlogReaderPreviewModalProps {
  open: boolean;
  post: LiveBlogPost;
  authorPortraitUrl?: string;
  defaultAuthorBio?: string;
  onClose: () => void;
}

/**
 * Live "Preview as reader" modal rendering the exact public article anatomy
 * from the active unsaved Admin form state, with a Desktop / Mobile (390px) toggle.
 */
export function BlogReaderPreviewModal({
  open,
  post,
  authorPortraitUrl,
  defaultAuthorBio,
  onClose,
}: BlogReaderPreviewModalProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const wordCount = useMemo(() => estimateBlogWordCount(post), [post]);
  const readMinutes = useMemo(() => estimateReadingTimeMinutes(post), [post]);

  const tocItems = useMemo(() => {
    const items: Array<{ id: string; label: string; level: 'h2' | 'h3' }> = [];
    (post.sections || []).forEach((sec, idx) => {
      if (!sec.heading?.trim()) return;
      const id = slugifyBlogText(sec.id || sec.heading) || `section-${idx + 1}`;
      items.push({
        id,
        label: sec.heading.trim(),
        level: sec.headingLevel === 'h3' ? 'h3' : 'h2',
      });
    });
    if (post.conclusion?.trim()) {
      items.push({
        id: 'preview-conclusion',
        label: post.conclusionHeading?.trim() || 'Key Takeaways & Conclusion',
        level: 'h2',
      });
    }
    return items;
  }, [post]);

  const validReferences = useMemo(
    () =>
      (post.references || []).filter(
        (ref) => ref.title?.trim() && isSafeExternalHttpUrl(ref.url)
      ),
    [post.references]
  );

  if (!open) return null;

  const isMobile = viewport === 'mobile';
  const showToc = post.showToc !== false && tocItems.length >= 2;
  const authorName = post.author?.trim() || 'Author';
  const previewTitle = post.title?.trim() || 'Untitled Blog Article';
  const previewSlug = slugifyBlogText(post.slug || post.title || 'draft-article');
  const cleanTakeaways = (post.keyTakeaways || []).map((t) => t.trim()).filter(Boolean);
  const validFaqs = (post.faqs || []).filter(
    (item) => item.question?.trim() && item.answer?.trim()
  );
  const statusBadgeText =
    post.status === 'scheduled' && post.scheduledAt?.trim()
      ? `Scheduled (${post.scheduledAt.replace('T', ' ')})`
      : `${BLOG_POST_STATUS_LABELS[post.status]} Preview`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Preview article as reader"
      className="fixed inset-0 z-50 flex flex-col bg-black/70 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Preview Control Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[var(--ink)]">Reader Preview</span>
            <span aria-hidden="true" className="text-[var(--ink-muted)]">
              ·
            </span>
            <span className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
              /blog/{previewSlug}
            </span>
            <span aria-hidden="true" className="text-[var(--ink-muted)]">
              ·
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
              {wordCount.toLocaleString()} words · {readMinutes} min read
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Desktop / Mobile Segmented Viewport Switcher */}
          <div
            role="group"
            aria-label="Preview viewport width"
            className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              aria-pressed={!isMobile}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                !isMobile
                  ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              aria-pressed={isMobile}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                isMobile
                  ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mobile (390px)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader preview"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>
      </div>

      {/* Scrollable Preview Canvas */}
      <div className="flex-1 overflow-y-auto px-3 py-6 sm:px-6 sm:py-8">
        <div
          className={`mx-auto rounded-2xl border border-[var(--border)] bg-[var(--bg)] shadow-2xl transition-[max-width] duration-200 ${
            isMobile ? 'max-w-[390px]' : 'max-w-[1140px]'
          }`}
        >
          <article className={isMobile ? 'px-5 py-8' : 'px-6 py-10 sm:px-10 sm:py-12 lg:px-12'}>
            {/* Breadcrumb */}
            <nav
              aria-label="Preview breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)]"
            >
              <span>Home</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Blog</span>
              {post.category?.trim() && (
                <>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-medium text-[var(--accent)]">{post.category.trim()}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px] font-medium text-[var(--warning)]">
                {statusBadgeText}
              </span>
            </nav>

            {/* Article Header */}
            <header className="mt-5 max-w-4xl border-b border-[var(--border)] pb-7">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
                <span className="font-medium text-[var(--accent)]">
                  {post.category?.trim() || 'Uncategorized'}
                </span>
                {post.publishedDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Published{' '}
                      <time dateTime={post.publishedDate} className="font-mono tabular-nums">
                        {formatBlogDate(post.publishedDate)}
                      </time>
                    </span>
                  </>
                )}
                {post.updatedDate && post.updatedDate !== post.publishedDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Updated{' '}
                      <time dateTime={post.updatedDate} className="font-mono tabular-nums">
                        {formatBlogDate(post.updatedDate)}
                      </time>
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {readMinutes} min read
                </span>
              </div>

              <h1
                className={`font-editorial mt-4 font-medium leading-[1.12] tracking-[-0.03em] text-[var(--ink)] ${
                  isMobile ? 'text-3xl' : 'text-3xl sm:text-5xl'
                }`}
              >
                {previewTitle}
              </h1>

              {post.metaDescription?.trim() && (
                <p
                  className={`mt-4 leading-relaxed text-[var(--ink-secondary)] ${
                    isMobile ? 'text-base' : 'text-base sm:text-lg'
                  }`}
                >
                  {post.metaDescription.trim()}
                </p>
              )}

              {/* Author row */}
              <div className="mt-6 flex items-center gap-3 pt-1">
                {authorPortraitUrl ? (
                  <ResolvedImg
                    src={authorPortraitUrl}
                    alt={authorName}
                    className="h-10 w-10 rounded-full border border-[var(--border)] object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] font-editorial text-sm font-medium text-[var(--ink)]"
                  >
                    {authorName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-[var(--ink)]">{authorName}</p>
                  <p className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                    {wordCount.toLocaleString()} words
                  </p>
                </div>
              </div>
            </header>

            {/* Optional Series Badge */}
            {post.seriesName?.trim() && (
              <div className="mt-7 max-w-4xl rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs font-semibold text-[var(--accent)]">
                <span className="inline-flex items-center gap-2">
                  <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Series: {post.seriesName.trim()}
                    {post.seriesPart ? ` · Part ${post.seriesPart}` : ''}
                  </span>
                </span>
              </div>
            )}

            {/* Featured Cover */}
            <figure className="mt-8 max-w-4xl">
              <div className="overflow-hidden rounded-2xl border border-[var(--border)]">
                <BlogCoverVisual
                  imageUrl={post.featuredImageUrl}
                  imageAlt={post.featuredImageAlt || previewTitle}
                  title={previewTitle}
                  category={post.category}
                  focalPoint={post.featuredImageFocalPoint}
                  ratio="16/9"
                />
              </div>
              {(post.featuredImageCaption?.trim() ||
                post.featuredImageCredit?.trim() ||
                post.featuredImageLicense?.trim()) && (
                <figcaption className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {post.featuredImageCaption?.trim() && (
                    <span>{post.featuredImageCaption.trim()}</span>
                  )}
                  {(post.featuredImageCredit?.trim() || post.featuredImageLicense?.trim()) && (
                    <span className="font-mono text-[11px]">
                      {[post.featuredImageCredit?.trim(), post.featuredImageLicense?.trim()]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                </figcaption>
              )}
            </figure>

            {/* Mobile / Narrow Table of Contents */}
            {showToc && (
              <details
                className={`mt-7 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 ${
                  isMobile ? '' : 'lg:hidden'
                }`}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
                  <span className="inline-flex items-center gap-2">
                    <List className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    <span>Table of Contents</span>
                  </span>
                  <span className="font-mono text-[11px] font-normal tabular-nums text-[var(--ink-muted)]">
                    {tocItems.length} sections
                  </span>
                </summary>
                <ol className="mt-3 space-y-2 border-t border-[var(--border)] pt-3 text-sm">
                  {tocItems.map((item) => (
                    <li key={item.id} className={item.level === 'h3' ? 'pl-4 text-[13px]' : ''}>
                      <span className="block py-0.5 text-[var(--ink-secondary)]">{item.label}</span>
                    </li>
                  ))}
                </ol>
              </details>
            )}

            {/* Main Content + Desktop Sidebar TOC */}
            <div
              className={`mt-9 grid grid-cols-1 gap-10 ${
                isMobile ? '' : 'lg:grid-cols-12 lg:gap-12'
              }`}
            >
              <div className={isMobile ? '' : 'lg:col-span-8'}>
                {cleanTakeaways.length > 0 && (
                  <section
                    aria-label="Key takeaways"
                    className="mb-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
                  >
                    <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                      <ListChecks className="h-4 w-4" aria-hidden="true" />
                      <span>Key Takeaways</span>
                    </p>
                    <ul className="mt-3.5 space-y-2.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                      {cleanTakeaways.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {post.introduction?.trim() ? (
                  <section aria-label="Introduction" className="space-y-5 text-[17px]">
                    {renderRichBodyBlocks(post.introduction, { previewMode: true })}
                  </section>
                ) : (
                  <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-4 text-sm italic text-[var(--ink-muted)]">
                    No introduction written yet.
                  </p>
                )}

                <div className="mt-10 space-y-10 text-[17px]">
                  {(post.sections || []).map((section, idx) => {
                    if (
                      !section.heading?.trim() &&
                      !section.body?.trim() &&
                      !section.imageUrl?.trim()
                    ) {
                      return null;
                    }
                    const headingId =
                      slugifyBlogText(section.id || section.heading) || `section-${idx + 1}`;
                    return (
                      <section key={`${headingId}-${idx}`} className="space-y-4">
                        {section.heading?.trim() &&
                          (section.headingLevel === 'h3' ? (
                            <h3 className="font-editorial text-xl font-medium leading-snug tracking-[-0.02em] text-[var(--ink)] sm:text-2xl">
                              {section.heading.trim()}
                            </h3>
                          ) : (
                            <h2 className="font-editorial border-t border-[var(--border)] pt-7 text-2xl font-medium leading-snug tracking-[-0.025em] text-[var(--ink)] sm:text-3xl">
                              {section.heading.trim()}
                            </h2>
                          ))}

                        {section.body?.trim() && (
                          <div className="space-y-5">
                            {renderRichBodyBlocks(section.body, { previewMode: true })}
                          </div>
                        )}

                        {section.imageUrl?.trim() && (
                          <figure className="my-6">
                            <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]">
                              <ResolvedImg
                                src={section.imageUrl}
                                alt={section.imageAlt || section.heading || previewTitle}
                                className="max-h-[480px] w-full object-cover"
                              />
                            </div>
                            {(section.imageCaption || section.imageAlt) && (
                              <figcaption className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                                {section.imageCaption || section.imageAlt}
                              </figcaption>
                            )}
                          </figure>
                        )}
                      </section>
                    );
                  })}
                </div>

                {post.conclusion?.trim() && (
                  <section className="mt-12 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
                    <h2 className="font-editorial text-2xl font-medium tracking-[-0.02em] text-[var(--ink)]">
                      {post.conclusionHeading?.trim() || 'Key Takeaways & Conclusion'}
                    </h2>
                    <div className="mt-4 space-y-4 text-[16px]">
                      {renderRichBodyBlocks(post.conclusion, { previewMode: true })}
                    </div>
                  </section>
                )}

                {validFaqs.length > 0 && (
                  <section className="mt-10 space-y-4">
                    <div className="flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                      <h2 className="font-editorial text-2xl font-medium tracking-[-0.02em] text-[var(--ink)]">
                        Frequently Asked Questions
                      </h2>
                    </div>
                    <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                      {validFaqs.map((faq, idx) => (
                        <details key={idx} className="group p-5">
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[var(--ink)]">
                            <span>{faq.question}</span>
                            <ChevronDown
                              className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 group-open:rotate-180"
                              aria-hidden="true"
                            />
                          </summary>
                          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                            {faq.answer}
                          </p>
                        </details>
                      ))}
                    </div>
                  </section>
                )}

                {validReferences.length > 0 && (
                  <section className="mt-10 border-t border-[var(--border)] pt-7">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                      References &amp; Further Reading
                    </h2>
                    <ul className="mt-4 space-y-3">
                      {validReferences.map((ref, idx) => (
                        <li
                          key={`${ref.url}-${idx}`}
                          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5"
                        >
                          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink)]">
                            <span>{ref.title}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </span>
                          {ref.note && (
                            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                              {ref.note}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {(post.tags || []).length > 0 && (
                  <div className="mt-9 border-t border-[var(--border)] pt-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-[var(--ink-muted)]">Topics:</span>
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-medium text-[var(--ink-secondary)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Author Box */}
                <section className="mt-9 flex items-start gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  {authorPortraitUrl ? (
                    <ResolvedImg
                      src={authorPortraitUrl}
                      alt={authorName}
                      className="h-12 w-12 shrink-0 rounded-full border border-[var(--border)] object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] font-editorial text-base font-medium text-[var(--ink)]"
                    >
                      {authorName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--ink-muted)]">Written by</p>
                    <p className="font-editorial mt-0.5 text-lg font-medium text-[var(--ink)]">
                      {authorName}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {post.authorBio?.trim() || defaultAuthorBio || 'Personal essays and engineering notes.'}
                    </p>
                  </div>
                </section>
              </div>

              {/* Desktop Sidebar TOC & Details */}
              {!isMobile && (
                <aside className="hidden lg:col-span-4 lg:block">
                  <div className="sticky top-6 space-y-5">
                    {showToc && (
                      <nav
                        aria-label="Preview Table of Contents"
                        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                      >
                        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                          On This Page
                        </p>
                        <ol className="mt-3.5 space-y-2 text-[13px]">
                          {tocItems.map((item) => (
                            <li
                              key={item.id}
                              className={item.level === 'h3' ? 'pl-3.5 text-[12px]' : ''}
                            >
                              <span className="block py-0.5 leading-snug text-[var(--ink-secondary)]">
                                {item.label}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </nav>
                    )}

                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-xs">
                      <p className="font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                        Article Details
                      </p>
                      <dl className="mt-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[var(--ink-muted)]">Category</dt>
                          <dd className="font-medium text-[var(--ink)]">
                            {post.category?.trim() || '—'}
                          </dd>
                        </div>
                        {post.publishedDate && (
                          <div className="flex items-center justify-between gap-2">
                            <dt className="text-[var(--ink-muted)]">Published</dt>
                            <dd className="font-mono tabular-nums text-[var(--ink)]">
                              {formatBlogDate(post.publishedDate)}
                            </dd>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[var(--ink-muted)]">Reading Time</dt>
                          <dd className="font-mono tabular-nums text-[var(--ink)]">
                            {readMinutes} min · {wordCount.toLocaleString()} words
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </aside>
              )}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

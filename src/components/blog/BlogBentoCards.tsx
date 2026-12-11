import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Mail, Rss, Sparkles } from 'lucide-react';
import { type LiveBlogPost, type LiveSiteSettings } from '../../context/SiteDataContext';
import {
  estimateReadingTimeMinutes,
  formatBlogDate,
  getBlogCardExcerpt,
} from '../../content/blog';
import { VERIFIED_EMAIL } from '../../config/social';
import { ResolvedImg } from '../ResolvedImg';
import {
  BentoInteractiveShell,
  GenerativeBentoCover,
  SpringBookmarkButton,
} from './BlogBentoPrimitives';

function getDisplayedAuthorRole(rawRole: string | undefined): string {
  const cleaned = (rawRole || '').trim();
  if (
    !cleaned ||
    cleaned.startsWith('[') ||
    cleaned.toLowerCase().includes('pending')
  ) {
    return 'Full-stack developer & writer';
  }
  return cleaned;
}

interface BentoArticleCardProps {
  post: LiveBlogPost;
  isSaved: boolean;
  onToggleBookmark: (slug: string) => void;
  onNavigateWithTransition: (
    e: React.MouseEvent<HTMLAnchorElement>,
    slug: string
  ) => void;
  transitioningSlug: string | null;
  index: number;
  className?: string;
}

/**
 * Large Featured Bento Tile:
 * Cover framed cleanly above an editorial surface card body using theme tokens
 * (--ink, --ink-secondary, --ink-muted, --accent) so all text has >= WCAG AA contrast
 * in both light and dark mode without ever relying on hover.
 */
export function FeaturedBentoTile({
  post,
  isSaved,
  onToggleBookmark,
  onNavigateWithTransition,
  transitioningSlug,
  index,
  className = '',
}: BentoArticleCardProps) {
  const readMins = post.readingTimeMinutes || estimateReadingTimeMinutes(post);
  const formattedDate = post.publishedDate ? formatBlogDate(post.publishedDate) : '';

  return (
    <BentoInteractiveShell index={index} maxTilt={2} className={className}>
      <article className="relative flex h-full w-full flex-col">
        {/* Proportional 16:10 Cover capped at clamp(240px, 30vw, 380px) — defines its own height */}
        <div className="relative aspect-[16/10] max-h-[clamp(240px,30vw,380px)] w-full shrink-0 overflow-hidden">
          <GenerativeBentoCover
            slug={post.slug}
            title={post.title}
            category={post.category}
            imageUrl={post.featuredImageUrl}
            imageAlt={post.featuredImageAlt}
            focalPoint={post.featuredImageFocalPoint}
            priority
            scrim="top"
            viewTransitionName={
              transitioningSlug === post.slug ? 'blog-cover-morph' : undefined
            }
            className="aspect-[16/10] max-h-[clamp(240px,30vw,380px)] w-full"
          />

          {/* Top Row over dark scrim: Featured pill + independent spring bookmark */}
          <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 p-4 sm:p-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#111214]/80 px-3 py-1 font-mono text-xs font-medium tracking-wide text-white backdrop-blur-md">
              <Sparkles className="h-3 w-3 text-[#7BA4F5]" aria-hidden="true" />
              <span>Featured</span>
            </span>

            <SpringBookmarkButton
              saved={isSaved}
              title={post.title}
              onToggle={() => onToggleBookmark(post.slug)}
              overlayTone="dark"
            />
          </div>
        </div>

        {/* High-contrast Theme-Token Body below cover (always readable in light & dark mode) */}
        <div className="relative z-10 flex flex-1 flex-col justify-between bg-[var(--surface)] p-6 sm:p-7">
          <div>
            {/* Single-line metadata using theme tokens */}
            <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap text-xs text-[var(--ink-secondary)]">
              <span className="truncate font-medium text-[var(--accent)]">{post.category}</span>
              {formattedDate && (
                <>
                  <span aria-hidden="true" className="shrink-0 text-[var(--ink-muted)]">
                    ·
                  </span>
                  <time
                    dateTime={post.publishedDate}
                    className="shrink-0 font-mono tabular-nums text-[var(--ink-muted)]"
                  >
                    {formattedDate}
                  </time>
                </>
              )}
              <span aria-hidden="true" className="shrink-0 text-[var(--ink-muted)]">
                ·
              </span>
              <span className="shrink-0 font-mono tabular-nums text-[var(--ink-muted)]">
                {readMins} min read
              </span>
            </div>

            {/* Larger editorial serif title */}
            <h2 className="font-editorial mt-3.5 text-2xl font-medium leading-[1.16] tracking-[-0.025em] text-[var(--ink)] sm:text-3xl lg:text-[2.1rem]">
              <Link
                to={`/blog/${post.slug}`}
                onClick={(e) => onNavigateWithTransition(e, post.slug)}
                className="transition-colors duration-200 group-hover:text-[var(--accent)] focus:outline-none after:absolute after:inset-0 after:content-['']"
              >
                {post.title}
              </Link>
            </h2>

            {/* 3-line clamped excerpt */}
            <p className="mt-3 line-clamp-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-[15px]">
              {getBlogCardExcerpt(post)}
            </p>
          </div>

          {/* Author, tags & Read Article CTA */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
            <div className="min-w-0 flex-1 truncate text-xs text-[var(--ink-muted)]">
              <span className="font-medium text-[var(--ink)]">{post.author}</span>
              {post.tags.length > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{post.tags.slice(0, 3).join(' · ')}</span>
                </>
              )}
            </div>

            <span className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white shadow-sm transition-colors duration-200 group-hover:bg-[var(--accent-hover)] dark:bg-[#2B5FD0] dark:group-hover:bg-[#3469DB] whitespace-nowrap">
              <span>Read Article</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 ease-out group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </article>
    </BentoInteractiveShell>
  );
}

interface StandardBentoTileProps extends BentoArticleCardProps {
  /** 'vertical' (cover top) or 'horizontal' (side-by-side when stretched across wide row) */
  layout?: 'vertical' | 'horizontal';
  /** When paired beside Featured in Row 1 on desktop, let the cover scale cleanly to match row height */
  matchRowHeight?: boolean;
}

/** Standard / Varied-size Bento Article Tile */
export function StandardBentoTile({
  post,
  isSaved,
  onToggleBookmark,
  onNavigateWithTransition,
  transitioningSlug,
  index,
  layout = 'vertical',
  matchRowHeight = false,
  className = '',
}: StandardBentoTileProps) {
  const readMins = post.readingTimeMinutes || estimateReadingTimeMinutes(post);
  const formattedDate = post.publishedDate ? formatBlogDate(post.publishedDate) : '';
  const isHorizontal = layout === 'horizontal';

  return (
    <BentoInteractiveShell index={index} maxTilt={2} className={className}>
      <article
        className={`relative flex h-full w-full ${
          isHorizontal ? 'flex-col md:flex-row' : 'flex-col'
        }`}
      >
        {/* Cover Frame with Independent Floating Bookmark */}
        <div
          className={`relative overflow-hidden ${
            isHorizontal
              ? 'aspect-[16/10] w-full shrink-0 md:aspect-auto md:w-[44%] md:min-h-[250px]'
              : matchRowHeight
                ? 'aspect-[16/10] max-h-[clamp(240px,30vw,380px)] w-full shrink-0 lg:aspect-auto lg:min-h-[220px] lg:flex-1 lg:max-h-[clamp(240px,30vw,380px)]'
                : 'aspect-[16/10] max-h-[clamp(220px,28vw,320px)] w-full shrink-0'
          }`}
        >
          <GenerativeBentoCover
            slug={post.slug}
            title={post.title}
            category={post.category}
            imageUrl={post.featuredImageUrl}
            imageAlt={post.featuredImageAlt}
            focalPoint={post.featuredImageFocalPoint}
            viewTransitionName={
              transitioningSlug === post.slug ? 'blog-cover-morph' : undefined
            }
            className="h-full w-full"
          />

          <div className="absolute right-3.5 top-3.5 z-20">
            <SpringBookmarkButton
              saved={isSaved}
              title={post.title}
              onToggle={() => onToggleBookmark(post.slug)}
              overlayTone="surface"
            />
          </div>
        </div>

        {/* Text Body */}
        <div
          className={`relative z-10 flex flex-col justify-between bg-[var(--surface)] p-5 sm:p-6 ${
            matchRowHeight ? 'shrink-0' : 'flex-1'
          }`}
        >
          <div>
            {/* Single-line metadata (readable >= 12px, zero wrapping) */}
            <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap text-xs text-[var(--ink-secondary)]">
              <span className="truncate font-medium text-[var(--accent)]">{post.category}</span>
              {formattedDate && (
                <>
                  <span aria-hidden="true" className="shrink-0 text-[var(--ink-muted)]">
                    ·
                  </span>
                  <time
                    dateTime={post.publishedDate}
                    className="shrink-0 font-mono tabular-nums text-[var(--ink-muted)]"
                  >
                    {formattedDate}
                  </time>
                </>
              )}
              <span aria-hidden="true" className="shrink-0 text-[var(--ink-muted)]">
                ·
              </span>
              <span className="shrink-0 font-mono tabular-nums text-[var(--ink-muted)]">
                {readMins} min read
              </span>
            </div>

            <h2 className="font-editorial mt-3 text-xl font-medium leading-[1.24] tracking-[-0.02em] text-[var(--ink)] sm:text-[1.35rem]">
              <Link
                to={`/blog/${post.slug}`}
                onClick={(e) => onNavigateWithTransition(e, post.slug)}
                className="transition-colors duration-200 group-hover:text-[var(--accent)] focus:outline-none after:absolute after:inset-0 after:content-['']"
              >
                {post.title}
              </Link>
            </h2>

            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {getBlogCardExcerpt(post)}
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <span className="min-w-0 truncate text-xs text-[var(--ink-muted)]">
              {post.tags.length > 0 ? post.tags.slice(0, 2).join(' · ') : post.author}
            </span>

            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent)] whitespace-nowrap">
              <span>Read Article</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 ease-out group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </article>
    </BentoInteractiveShell>
  );
}

/** Compact Editorial Author Bento Tile */
export function AuthorBentoTile({
  siteSettings,
  articleCount,
  index,
  className = '',
}: {
  siteSettings: LiveSiteSettings;
  articleCount: number;
  index: number;
  className?: string;
}) {
  const initials = siteSettings.ownerName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const displayedRole = getDisplayedAuthorRole(siteSettings.professionalFocusRole);

  return (
    <BentoInteractiveShell index={index} maxTilt={2} className={className}>
      <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-center gap-3.5">
            {siteSettings.portraitImageUrl ? (
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]">
                <ResolvedImg
                  src={siteSettings.portraitImageUrl}
                  alt={siteSettings.ownerName}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] font-editorial text-base font-medium text-[var(--accent)]"
              >
                {initials || 'MK'}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-mono text-xs text-[var(--ink-muted)]">Written by</p>
              <p className="truncate font-editorial text-lg font-medium tracking-[-0.02em] text-[var(--ink)]">
                {siteSettings.ownerName}
              </p>
            </div>
          </div>

          <p className="mt-3.5 line-clamp-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {displayedRole} — documenting software systems, calm product design, and lessons from
            building.
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5 text-xs">
          <span className="font-mono tabular-nums text-[var(--ink-muted)]">
            {articleCount} {articleCount === 1 ? 'essay' : 'essays'} published
          </span>
          <Link
            to="/about"
            className="relative z-20 inline-flex items-center gap-1 font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)] whitespace-nowrap"
          >
            <span>About</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </BentoInteractiveShell>
  );
}

/** Subscribe / Follow Bento Tile linking to existing LinkedIn, Email & RSS */
export function SubscribeFollowBentoTile({
  siteSettings,
  index,
  className = '',
}: {
  siteSettings: LiveSiteSettings;
  index: number;
  className?: string;
}) {
  const linkedinHref =
    siteSettings.linkedinUrl && /^https?:\/\//i.test(siteSettings.linkedinUrl)
      ? siteSettings.linkedinUrl
      : 'https://www.linkedin.com/';

  return (
    <BentoInteractiveShell
      index={index}
      maxTilt={2}
      className={className}
    >
      <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6">
        <div>
          <p className="font-mono text-xs text-[var(--accent)]">Follow &amp; Connect</p>
          <h3 className="font-editorial mt-2 text-xl font-medium leading-snug tracking-[-0.02em] text-[var(--ink)]">
            Stay in the loop on new essays.
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Follow new engineering notes on LinkedIn, subscribe via RSS, or reply directly by email.
          </p>
        </div>

        <div className="relative z-20 mt-5 flex flex-wrap items-center gap-2.5 border-t border-[var(--border)] pt-4">
          <a
            href={linkedinHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] dark:bg-[#2B5FD0] dark:hover:bg-[#3469DB] whitespace-nowrap"
          >
            <span>LinkedIn</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <a
            href={`mailto:${VERIFIED_EMAIL}?subject=${encodeURIComponent(
              'Following your blog on The Manish Experience'
            )}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap"
          >
            <Mail className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
            <span>Email</span>
          </a>

          <a
            href="/rss.xml"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open Blog RSS Feed"
            title="Subscribe via RSS (/rss.xml)"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap"
          >
            <Rss className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>RSS</span>
          </a>
        </div>
      </div>
    </BentoInteractiveShell>
  );
}

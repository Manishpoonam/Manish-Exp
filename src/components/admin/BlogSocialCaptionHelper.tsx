import React, { useMemo, useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import type { LiveBlogPost } from '../../context/SiteDataContext';
import { getBlogCardExcerpt, slugifyBlogText, slugifyBlogTitleWithoutStopwords } from '../../content/blog';

interface BlogSocialCaptionHelperProps {
  post: LiveBlogPost;
}

function buildHashtags(tags: string[], category: string, maxCount: number): string {
  const raw = [...tags, category].filter(Boolean);
  const seen = new Set<string>();
  const formatted: string[] = [];

  for (const item of raw) {
    const cleaned = item
      .trim()
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join('');
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    formatted.push(`#${cleaned}`);
    if (formatted.length >= maxCount) break;
  }

  return formatted.join(' ');
}

/**
 * Client-side LinkedIn & X (Twitter) share caption generator with one-click clipboard copy.
 */
export function BlogSocialCaptionHelper({ post }: BlogSocialCaptionHelperProps) {
  const [copiedPlatform, setCopiedPlatform] = useState<'linkedin' | 'x' | null>(null);

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://yoursite.com';

  const articleSlug =
    slugifyBlogText(post.slug) ||
    slugifyBlogTitleWithoutStopwords(post.title) ||
    'your-article-slug';
  const articleUrl = `${origin}/blog/${articleSlug}`;

  const linkedinCaption = useMemo(() => {
    const title = (post.ogTitle || post.title || 'New article').trim();
    const summary = (post.ogDescription || getBlogCardExcerpt(post)).trim();
    const takeaways = (post.keyTakeaways || [])
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 3);
    const hashtags = buildHashtags(post.tags || [], post.category || '', 4);

    const blocks: string[] = [title];
    if (summary) blocks.push(summary);
    if (takeaways.length > 0) {
      blocks.push(['Key takeaways:', ...takeaways.map((t) => `• ${t}`)].join('\n'));
    }
    blocks.push(`Read the full article: ${articleUrl}`);
    if (hashtags) blocks.push(hashtags);
    return blocks.join('\n\n');
  }, [post, articleUrl]);

  const xCaption = useMemo(() => {
    const title = (post.ogTitle || post.title || 'New article').trim();
    const hashtags = buildHashtags(post.tags || [], post.category || '', 2);
    const tail = `\n\n${articleUrl}${hashtags ? `\n${hashtags}` : ''}`;
    const excerpt = (post.ogDescription || post.cardExcerpt || '').trim();

    const withExcerpt = excerpt ? `${title} — ${excerpt}${tail}` : `${title}${tail}`;
    if (withExcerpt.length <= 280) return withExcerpt;

    const maxBodyLen = Math.max(40, 280 - tail.length - 1);
    const compact = `${title}${excerpt ? ` — ${excerpt}` : ''}`;
    if (compact.length <= maxBodyLen) return `${compact}${tail}`;
    return `${compact.slice(0, maxBodyLen).trimEnd()}…${tail}`;
  }, [post, articleUrl]);

  const handleCopy = async (platform: 'linkedin' | 'x', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPlatform(platform);
      window.setTimeout(() => {
        setCopiedPlatform((prev) => (prev === platform ? null : prev));
      }, 2200);
    } catch {
      setCopiedPlatform(null);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Share2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <p className="text-xs font-semibold text-[var(--ink)]">
            Social Share Caption Helper (LinkedIn &amp; X)
          </p>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
          Live from current draft
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* LinkedIn Caption */}
        <div className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ink)]">LinkedIn Post</span>
              <span className="font-mono text-[10px] tabular-nums text-[var(--ink-muted)]">
                {linkedinCaption.length} chars
              </span>
            </div>
            <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-[var(--border)] bg-[var(--bg)] p-2.5 font-sans text-xs leading-relaxed text-[var(--ink-secondary)]">
              {linkedinCaption}
            </pre>
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => handleCopy('linkedin', linkedinCaption)}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              {copiedPlatform === 'linkedin' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied LinkedIn post</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Copy LinkedIn caption</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* X / Twitter Caption */}
        <div className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ink)]">X (Twitter) Post</span>
              <span
                className={`font-mono text-[10px] tabular-nums ${
                  xCaption.length <= 280
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {xCaption.length} / 280
              </span>
            </div>
            <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-[var(--border)] bg-[var(--bg)] p-2.5 font-sans text-xs leading-relaxed text-[var(--ink-secondary)]">
              {xCaption}
            </pre>
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => handleCopy('x', xCaption)}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              {copiedPlatform === 'x' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied X post</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Copy X caption</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import {
  Bold,
  BookOpen,
  Code,
  Code2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Search,
  Table2,
  X,
} from 'lucide-react';
import type { LiveBlogPost } from '../../context/SiteDataContext';

const CODE_LANGUAGES: Array<{ id: string; label: string }> = [
  { id: 'ts', label: 'TypeScript' },
  { id: 'tsx', label: 'TSX' },
  { id: 'js', label: 'JavaScript' },
  { id: 'python', label: 'Python' },
  { id: 'bash', label: 'Bash' },
  { id: 'json', label: 'JSON' },
  { id: 'css', label: 'CSS' },
  { id: 'html', label: 'HTML' },
  { id: 'sql', label: 'SQL' },
  { id: 'text', label: 'Plain Text' },
];

interface BlogMarkdownToolbarProps {
  value: string;
  onChange: (nextValue: string) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  internalArticles: LiveBlogPost[];
}

type ActivePopover = 'none' | 'link' | 'code' | 'internal';

export function BlogMarkdownToolbar({
  value,
  onChange,
  textareaRef,
  internalArticles,
}: BlogMarkdownToolbarProps) {
  const [popover, setPopover] = useState<ActivePopover>('none');
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('https://');
  const [codeLang, setCodeLang] = useState('ts');
  const [internalQuery, setInternalQuery] = useState('');

  const applyEdit = (
    transform: (
      current: string,
      start: number,
      end: number
    ) => { nextValue: string; selectStart: number; selectEnd: number }
  ) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : value.length;
    const end = el ? el.selectionEnd : value.length;
    const { nextValue, selectStart, selectEnd } = transform(value, start, end);
    onChange(nextValue);

    window.requestAnimationFrame(() => {
      const target = textareaRef.current;
      if (!target) return;
      target.focus();
      target.setSelectionRange(selectStart, selectEnd);
    });
  };

  const wrapSelection = (before: string, after: string, placeholder: string) => {
    applyEdit((current, start, end) => {
      const selected = current.slice(start, end);
      const inner = selected || placeholder;
      const inserted = `${before}${inner}${after}`;
      const nextValue = current.slice(0, start) + inserted + current.slice(end);
      return {
        nextValue,
        selectStart: start + before.length,
        selectEnd: start + before.length + inner.length,
      };
    });
  };

  const prefixLines = (mode: 'ul' | 'ol' | 'quote') => {
    applyEdit((current, start, end) => {
      const selected = current.slice(start, end);
      if (!selected) {
        const prefix = mode === 'ul' ? '- ' : mode === 'ol' ? '1. ' : '> ';
        const sample =
          mode === 'ul'
            ? 'List item'
            : mode === 'ol'
              ? 'First step'
              : 'Highlight an important takeaway or quote';
        const needsLeadingNewline = start > 0 && current[start - 1] !== '\n';
        const lead = needsLeadingNewline ? '\n\n' : '';
        const inserted = `${lead}${prefix}${sample}`;
        const nextValue = current.slice(0, start) + inserted + current.slice(end);
        const contentStart = start + lead.length + prefix.length;
        return {
          nextValue,
          selectStart: contentStart,
          selectEnd: contentStart + sample.length,
        };
      }

      const lines = selected.split('\n');
      const formatted = lines
        .map((line, idx) => {
          const clean = line.replace(/^([-*•]|\d+\.|>)\s+/, '');
          if (!clean.trim()) return line;
          if (mode === 'ul') return `- ${clean}`;
          if (mode === 'ol') return `${idx + 1}. ${clean}`;
          return `> ${clean}`;
        })
        .join('\n');

      const nextValue = current.slice(0, start) + formatted + current.slice(end);
      return {
        nextValue,
        selectStart: start,
        selectEnd: start + formatted.length,
      };
    });
  };

  const insertBlock = (blockText: string, highlightRange?: { offset: number; length: number }) => {
    applyEdit((current, start, end) => {
      const before = current.slice(0, start);
      const after = current.slice(end);
      const prefix = before.length === 0 ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
      const suffix = after.length === 0 ? '' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
      const inserted = `${prefix}${blockText}${suffix}`;
      const nextValue = before + inserted + after;
      const base = before.length + prefix.length;
      if (highlightRange) {
        return {
          nextValue,
          selectStart: base + highlightRange.offset,
          selectEnd: base + highlightRange.offset + highlightRange.length,
        };
      }
      const cursor = base + blockText.length;
      return { nextValue, selectStart: cursor, selectEnd: cursor };
    });
  };

  const openLinkPopover = () => {
    if (popover === 'link') {
      setPopover('none');
      return;
    }
    const el = textareaRef.current;
    const selected = el ? value.slice(el.selectionStart, el.selectionEnd).trim() : '';
    setLinkLabel(selected);
    setLinkUrl('https://');
    setPopover('link');
  };

  const commitInlineLink = () => {
    const cleanUrl = linkUrl.trim();
    if (!cleanUrl || cleanUrl === 'https://') return;
    const label = linkLabel.trim() || cleanUrl;
    applyEdit((current, start, end) => {
      const md = `[${label}](${cleanUrl})`;
      const nextValue = current.slice(0, start) + md + current.slice(end);
      return {
        nextValue,
        selectStart: start + md.length,
        selectEnd: start + md.length,
      };
    });
    setPopover('none');
    setLinkLabel('');
    setLinkUrl('https://');
  };

  const commitCodeBlock = (lang: string) => {
    const el = textareaRef.current;
    const selected = el ? value.slice(el.selectionStart, el.selectionEnd) : '';
    const sample = selected || '// Write or paste code here';
    const fenceStart = `\`\`\`${lang}\n`;
    const blockText = `${fenceStart}${sample}\n\`\`\``;
    insertBlock(blockText, { offset: fenceStart.length, length: sample.length });
    setCodeLang(lang);
    setPopover('none');
  };

  const insertTable = () => {
    const tableMd =
      '| Column 1 | Column 2 | Column 3 |\n' +
      '| --- | --- | --- |\n' +
      '| Detail A | Detail B | Detail C |\n' +
      '| Detail D | Detail E | Detail F |';
    insertBlock(tableMd);
    setPopover('none');
  };

  const insertDivider = () => {
    insertBlock('---');
    setPopover('none');
  };

  const insertInternalArticleLink = (article: LiveBlogPost) => {
    const el = textareaRef.current;
    const selected = el ? value.slice(el.selectionStart, el.selectionEnd).trim() : '';
    const label = selected || article.title;
    applyEdit((current, start, end) => {
      const md = `[${label}](/blog/${article.slug})`;
      const nextValue = current.slice(0, start) + md + current.slice(end);
      return {
        nextValue,
        selectStart: start + md.length,
        selectEnd: start + md.length,
      };
    });
    setPopover('none');
    setInternalQuery('');
  };

  const filteredArticles = useMemo(() => {
    const q = internalQuery.trim().toLowerCase();
    if (!q) return internalArticles.slice(0, 8);
    return internalArticles
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.slug.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [internalArticles, internalQuery]);

  const btnClass =
    'inline-flex h-7 items-center justify-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]';

  const activeBtnClass =
    'inline-flex h-7 items-center justify-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 text-xs font-medium text-[var(--accent)]';

  return (
    <div className="mt-1.5 space-y-2">
      <div
        role="toolbar"
        aria-label="Markdown formatting toolbar"
        className="flex flex-wrap items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-1.5 py-1"
      >
        <button
          type="button"
          onClick={() => wrapSelection('**', '**', 'bold text')}
          title="Bold (**text**)"
          aria-label="Bold"
          className={btnClass}
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection('*', '*', 'italic text')}
          title="Italic (*text*)"
          aria-label="Italic"
          className={btnClass}
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection('`', '`', 'code')}
          title="Inline code (`code`)"
          aria-label="Inline code"
          className={btnClass}
        >
          <Code className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={openLinkPopover}
          title="Insert inline link ([label](url))"
          aria-label="Insert inline link"
          aria-expanded={popover === 'link'}
          className={popover === 'link' ? activeBtnClass : btnClass}
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-[var(--border)]" />

        <button
          type="button"
          onClick={() => prefixLines('ul')}
          title="Bullet list (- item)"
          aria-label="Bullet list"
          className={btnClass}
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => prefixLines('ol')}
          title="Numbered list (1. item)"
          aria-label="Numbered list"
          className={btnClass}
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => prefixLines('quote')}
          title="Blockquote (> quote)"
          aria-label="Blockquote"
          className={btnClass}
        >
          <Quote className="h-3.5 w-3.5" />
        </button>

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-[var(--border)]" />

        <button
          type="button"
          onClick={() => setPopover(popover === 'code' ? 'none' : 'code')}
          title="Insert syntax-highlighted code block"
          aria-label="Insert code block"
          aria-expanded={popover === 'code'}
          className={popover === 'code' ? activeBtnClass : btnClass}
        >
          <Code2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Code</span>
        </button>
        <button
          type="button"
          onClick={insertTable}
          title="Insert Markdown table"
          aria-label="Insert table"
          className={btnClass}
        >
          <Table2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Table</span>
        </button>
        <button
          type="button"
          onClick={insertDivider}
          title="Insert horizontal divider (---)"
          aria-label="Insert divider"
          className={btnClass}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-[var(--border)]" />

        <button
          type="button"
          onClick={() => setPopover(popover === 'internal' ? 'none' : 'internal')}
          title="Link to another blog article on your site"
          aria-label="Insert internal article link"
          aria-expanded={popover === 'internal'}
          className={popover === 'internal' ? activeBtnClass : btnClass}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Link Article</span>
        </button>
      </div>

      {/* Inline Link Popover */}
      {popover === 'link' && (
        <div className="flex flex-col gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] p-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            placeholder="Link text (e.g. Web Performance Guide)"
            className="flex-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitInlineLink();
              }
            }}
            placeholder="https://... or /blog/slug"
            className="flex-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={commitInlineLink}
              className="inline-flex h-7 items-center rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              Insert
            </button>
            <button
              type="button"
              onClick={() => setPopover('none')}
              aria-label="Cancel link"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Code Block Language Picker Popover */}
      {popover === 'code' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] p-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[11px] text-[var(--ink-muted)]">Language:</span>
            {CODE_LANGUAGES.map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => commitCodeBlock(lang.id)}
                className={`rounded-md border px-2 py-1 font-mono text-[11px] transition-colors ${
                  codeLang === lang.id
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPopover('none')}
            aria-label="Close language picker"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Internal Article Search Popover */}
      {popover === 'internal' && (
        <div className="space-y-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] p-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="text"
                value={internalQuery}
                onChange={(e) => setInternalQuery(e.target.value)}
                placeholder="Search your blog articles to link..."
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setPopover('none')}
              aria-label="Close internal article linker"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {filteredArticles.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">
              No matching articles found to link yet.
            </p>
          ) : (
            <ul className="max-h-44 divide-y divide-[var(--border)] overflow-y-auto rounded-md border border-[var(--border)] bg-[var(--bg)]">
              {filteredArticles.map((art) => (
                <li key={art.slug}>
                  <button
                    type="button"
                    onClick={() => insertInternalArticleLink(art)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--surface-subtle)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--ink)]">{art.title}</p>
                      <p className="truncate font-mono text-[10px] text-[var(--ink-muted)]">
                        {art.category} · /blog/{art.slug}
                      </p>
                    </div>
                    <span className="shrink-0 font-medium text-[var(--accent)]">Insert</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

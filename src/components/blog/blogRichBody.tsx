import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import { isSafeHttpOrRelativeUrl } from '../../lib/mediaUtils';

export interface RenderRichBodyOptions {
  /** When true (e.g. Admin Reader Preview), internal links open in a new tab instead of navigating away. */
  previewMode?: boolean;
}

const CODE_LANG_LABELS: Record<string, string> = {
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  javascript: 'JavaScript',
  jsx: 'JSX',
  py: 'Python',
  python: 'Python',
  bash: 'Bash',
  sh: 'Shell',
  shell: 'Shell',
  json: 'JSON',
  css: 'CSS',
  html: 'HTML',
  xml: 'XML',
  sql: 'SQL',
  yaml: 'YAML',
  yml: 'YAML',
  md: 'Markdown',
  markdown: 'Markdown',
  text: 'Plain Text',
  txt: 'Plain Text',
};

const CODE_KEYWORDS = new Set([
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'def',
  'delete',
  'do',
  'elif',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'from',
  'function',
  'if',
  'implements',
  'import',
  'in',
  'instanceof',
  'interface',
  'let',
  'new',
  'none',
  'null',
  'of',
  'pass',
  'private',
  'protected',
  'public',
  'raise',
  'readonly',
  'return',
  'select',
  'static',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'var',
  'void',
  'where',
  'while',
  'with',
  'yield',
  'SELECT',
  'FROM',
  'WHERE',
  'INSERT',
  'INTO',
  'UPDATE',
  'DELETE',
  'CREATE',
  'TABLE',
  'JOIN',
  'LEFT',
  'RIGHT',
  'INNER',
  'ORDER',
  'BY',
  'GROUP',
  'LIMIT',
  'AND',
  'OR',
  'NOT',
  'AS',
  'ON',
]);

function highlightCodeLine(line: string, lang: string): React.ReactNode {
  const normalizedLang = lang.toLowerCase();
  if (!line) return '\n';

  if (normalizedLang === 'text' || normalizedLang === 'txt' || normalizedLang === 'plain') {
    return line;
  }

  // Single-pass safe token matcher (comments, strings, numbers, identifiers, tags)
  const tokenRegex =
    /(\/\/.*$|#.*$|--\s.*$|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|<\/?[A-Za-z][A-Za-z0-9-]*\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    let className = '';

    if (
      token.startsWith('//') ||
      token.startsWith('/*') ||
      (token.startsWith('#') &&
        (normalizedLang === 'py' ||
          normalizedLang === 'python' ||
          normalizedLang === 'bash' ||
          normalizedLang === 'sh' ||
          normalizedLang === 'shell' ||
          normalizedLang === 'yaml' ||
          normalizedLang === 'yml')) ||
      (token.startsWith('--') && normalizedLang === 'sql')
    ) {
      className = 'italic text-[var(--ink-muted)]';
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith('`')
    ) {
      className = 'text-emerald-700 dark:text-emerald-400';
    } else if (token.startsWith('<')) {
      className = 'text-violet-700 dark:text-violet-400';
    } else if (/^\d/.test(token)) {
      className = 'text-amber-700 dark:text-amber-400';
    } else if (CODE_KEYWORDS.has(token)) {
      className = 'font-medium text-blue-700 dark:text-blue-400';
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(token) && token.length > 1) {
      className = 'text-sky-700 dark:text-sky-300';
    }

    if (className) {
      nodes.push(
        <span key={keyIdx++} className={className}>
          {token}
        </span>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }

  return nodes;
}

function SyntaxCodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);
  const langKey = (language || 'text').trim().toLowerCase();
  const displayLang = CODE_LANG_LABELS[langKey] || (language ? language.toUpperCase() : 'Code');
  const lines = code.replace(/\n$/, '').split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="my-6 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2">
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ink-secondary)]">
          {displayLang}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${displayLang} code`}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
              <span className="text-[var(--accent)]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.7] text-[var(--ink)]">
        <code>
          {lines.map((line, i) => (
            <span key={i} className="block">
              {highlightCodeLine(line, langKey)}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/**
 * Parses safe inline Markdown:
 * - `inline code`
 * - [label](url) (internal /routes or safe https:// URLs)
 * - ***bold italic***, **bold**, *italic*
 */
export function renderInlineMarkdown(
  text: string,
  options?: RenderRichBodyOptions
): React.ReactNode {
  if (!text) return null;

  const inlineRegex =
    /(`[^`\n]+`|\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*\*([^*\n]+)\*\*\*|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = inlineRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const full = match[0];

    if (full.startsWith('`')) {
      nodes.push(
        <code
          key={keyIdx++}
          className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[0.86em] text-[var(--ink)]"
        >
          {full.slice(1, -1)}
        </code>
      );
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2];
      const href = match[3].trim();
      if (isSafeHttpOrRelativeUrl(href)) {
        const linkClass =
          'font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-2 transition-colors hover:decoration-[var(--accent)]';
        if (href.startsWith('/') && !options?.previewMode) {
          nodes.push(
            <Link key={keyIdx++} to={href} className={linkClass}>
              {renderInlineMarkdown(label, options)}
            </Link>
          );
        } else {
          nodes.push(
            <a
              key={keyIdx++}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              {renderInlineMarkdown(label, options)}
            </a>
          );
        }
      } else {
        nodes.push(label);
      }
    } else if (match[4] !== undefined) {
      nodes.push(
        <strong key={keyIdx++} className="font-semibold italic text-[var(--ink)]">
          {match[4]}
        </strong>
      );
    } else if (match[5] !== undefined) {
      nodes.push(
        <strong key={keyIdx++} className="font-semibold text-[var(--ink)]">
          {match[5]}
        </strong>
      );
    } else if (match[6] !== undefined) {
      nodes.push(
        <em key={keyIdx++} className="italic">
          {match[6]}
        </em>
      );
    }

    lastIndex = match.index + full.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length === 1 ? nodes[0] : nodes;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function getColumnAlignments(separatorLine: string): Array<'left' | 'center' | 'right'> {
  return splitTableRow(separatorLine).map((cell) => {
    if (cell.startsWith(':') && cell.endsWith(':')) return 'center';
    if (cell.endsWith(':')) return 'right';
    return 'left';
  });
}

type RichBlock =
  | { type: 'code'; language: string; code: string }
  | { type: 'hr' }
  | { type: 'table'; headers: string[]; alignments: Array<'left' | 'center' | 'right'>; rows: string[][] }
  | { type: 'quote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'paragraph'; text: string };

function parseRichBlocks(body: string): RichBlock[] {
  const rawLines = body.replace(/\r\n/g, '\n').split('\n');
  const blocks: RichBlock[] = [];
  let i = 0;

  while (i < rawLines.length) {
    const line = rawLines[i];
    const trimmed = line.trim();

    // Skip blank lines
    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Fenced Code Block (```lang ... ```)
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < rawLines.length && !rawLines[i].trim().startsWith('```')) {
        codeLines.push(rawLines[i]);
        i++;
      }
      if (i < rawLines.length && rawLines[i].trim().startsWith('```')) {
        i++;
      }
      blocks.push({ type: 'code', language, code: codeLines.join('\n') });
      continue;
    }

    // 2. Horizontal Divider (---, ***, ___)
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // 3. Markdown Table (header | row followed by | --- | --- |)
    if (
      trimmed.includes('|') &&
      i + 1 < rawLines.length &&
      isTableSeparatorLine(rawLines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      const alignments = getColumnAlignments(rawLines[i + 1]);
      i += 2;
      const rows: string[][] = [];
      while (i < rawLines.length) {
        const rowLine = rawLines[i].trim();
        if (!rowLine || !rowLine.includes('|')) break;
        rows.push(splitTableRow(rowLine));
        i++;
      }
      blocks.push({ type: 'table', headers, alignments, rows });
      continue;
    }

    // 4. Blockquote (> ...)
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < rawLines.length && rawLines[i].trim().startsWith('>')) {
        quoteLines.push(rawLines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'quote', lines: quoteLines });
      continue;
    }

    // 5. Unordered Bullet List (- , * , • )
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < rawLines.length && /^[-*•]\s+/.test(rawLines[i].trim())) {
        items.push(rawLines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // 6. Ordered Numbered List (1. , 2. )
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < rawLines.length && /^\d+\.\s+/.test(rawLines[i].trim())) {
        items.push(rawLines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // 7. Standard Paragraph (collect contiguous lines until blank line or block trigger)
    const paraLines: string[] = [];
    while (i < rawLines.length) {
      const currentTrimmed = rawLines[i].trim();
      if (
        !currentTrimmed ||
        currentTrimmed.startsWith('```') ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(currentTrimmed) ||
        currentTrimmed.startsWith('>') ||
        /^[-*•]\s+/.test(currentTrimmed) ||
        /^\d+\.\s+/.test(currentTrimmed) ||
        (currentTrimmed.includes('|') &&
          i + 1 < rawLines.length &&
          isTableSeparatorLine(rawLines[i + 1]))
      ) {
        break;
      }
      paraLines.push(currentTrimmed);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

/**
 * Shared rich-body renderer used identically by public /blog/:slug articles
 * and the Admin "Preview as reader" modal.
 * Backward-compatible with blank-line paragraphs, "- " bullet lists, and "> " blockquotes,
 * plus inline bold/italic/code/links, numbered lists, syntax-highlighted code blocks, tables, and dividers.
 */
export function renderRichBodyBlocks(
  body: string,
  options?: RenderRichBodyOptions
): React.ReactNode {
  const blocks = parseRichBlocks(body);

  return blocks.map((block, idx) => {
    switch (block.type) {
      case 'code':
        return <SyntaxCodeBlock key={idx} code={block.code} language={block.language} />;

      case 'hr':
        return <hr key={idx} className="my-8 border-t border-[var(--border)]" />;

      case 'table':
        return (
          <div
            key={idx}
            className="my-6 overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]"
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]">
                  {block.headers.map((header, hi) => {
                    const align = block.alignments[hi] || 'left';
                    return (
                      <th
                        key={hi}
                        className={`px-4 py-2.5 text-xs font-semibold text-[var(--ink)] ${
                          align === 'center'
                            ? 'text-center'
                            : align === 'right'
                              ? 'text-right'
                              : 'text-left'
                        }`}
                      >
                        {renderInlineMarkdown(header, options)}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {block.rows.map((row, ri) => (
                  <tr key={ri} className="transition-colors hover:bg-[var(--bg)]/60">
                    {block.headers.map((_, ci) => {
                      const align = block.alignments[ci] || 'left';
                      return (
                        <td
                          key={ci}
                          className={`px-4 py-2.5 text-sm leading-relaxed text-[var(--ink-secondary)] ${
                            align === 'center'
                              ? 'text-center'
                              : align === 'right'
                                ? 'text-right'
                                : 'text-left'
                          }`}
                        >
                          {renderInlineMarkdown(row[ci] || '', options)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'ul':
        return (
          <ul key={idx} className="my-5 list-disc space-y-2.5 pl-6 text-[var(--ink)]/90">
            {block.items.map((item, li) => (
              <li key={li} className="leading-[1.8]">
                {renderInlineMarkdown(item, options)}
              </li>
            ))}
          </ul>
        );

      case 'ol':
        return (
          <ol key={idx} className="my-5 list-decimal space-y-2.5 pl-6 text-[var(--ink)]/90">
            {block.items.map((item, li) => (
              <li key={li} className="leading-[1.8]">
                {renderInlineMarkdown(item, options)}
              </li>
            ))}
          </ol>
        );

      case 'quote':
        return (
          <blockquote
            key={idx}
            className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-5 font-editorial text-lg italic leading-relaxed text-[var(--ink)]"
          >
            {renderInlineMarkdown(block.lines.join(' '), options)}
          </blockquote>
        );

      case 'paragraph':
      default:
        return (
          <p key={idx} className="leading-[1.85] text-[var(--ink)]/90">
            {renderInlineMarkdown(block.text, options)}
          </p>
        );
    }
  });
}

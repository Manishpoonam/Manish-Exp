import type { WorkerBlogPost, WorkerSitemapBlogEntry } from './types';
import {
  BRAND_TITLE,
  OWNER_NAME,
  escapeHtml,
  escapeHtmlAttr,
  isSafeHttpOrRelativeUrl,
  resolvePublicImageUrl,
} from './utils';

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

/**
 * Escapes all text and converts safe inline Markdown (`code`, [label](url), ***bold italic***,
 * **bold**, *italic*) to semantic HTML. Unsafe link schemes (javascript:, data:, etc.) are stripped to plain text.
 */
export function renderInlineMarkdownToHtml(text: string): string {
  if (!text) return '';

  const inlineRegex =
    /(`[^`\n]+`|\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*\*([^*\n]+)\*\*\*|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*)/g;

  const out: string[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = inlineRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      out.push(escapeHtml(text.slice(lastIndex, match.index)));
    }

    const full = match[0];

    if (full.startsWith('`')) {
      out.push(`<code>${escapeHtml(full.slice(1, -1))}</code>`);
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2];
      const href = match[3].trim();
      if (isSafeHttpOrRelativeUrl(href)) {
        const isExternal = !href.startsWith('/');
        const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
        out.push(
          `<a href="${escapeHtmlAttr(href)}"${attrs}>${renderInlineMarkdownToHtml(label)}</a>`
        );
      } else {
        out.push(escapeHtml(label));
      }
    } else if (match[4] !== undefined) {
      out.push(`<strong><em>${escapeHtml(match[4])}</em></strong>`);
    } else if (match[5] !== undefined) {
      out.push(`<strong>${escapeHtml(match[5])}</strong>`);
    } else if (match[6] !== undefined) {
      out.push(`<em>${escapeHtml(match[6])}</em>`);
    }

    lastIndex = match.index + full.length;
  }

  if (lastIndex < text.length) {
    out.push(escapeHtml(text.slice(lastIndex)));
  }

  return out.join('');
}

/**
 * Converts blog body Markdown (paragraphs, bullet/numbered lists, blockquotes,
 * fenced code blocks, tables, and dividers) into strictly escaped semantic HTML.
 */
export function renderBodyMarkdownToHtml(body: string): string {
  if (!body || !body.trim()) return '';

  const rawLines = body.replace(/\r\n/g, '\n').split('\n');
  const htmlBlocks: string[] = [];
  let i = 0;

  while (i < rawLines.length) {
    const trimmed = rawLines[i].trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // 1. Fenced code block
    if (trimmed.startsWith('```')) {
      const rawLang = trimmed
        .slice(3)
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '');
      const codeLines: string[] = [];
      i += 1;
      while (i < rawLines.length && !rawLines[i].trim().startsWith('```')) {
        codeLines.push(rawLines[i]);
        i += 1;
      }
      if (i < rawLines.length && rawLines[i].trim().startsWith('```')) {
        i += 1;
      }
      const langAttr = rawLang ? ` class="language-${escapeHtmlAttr(rawLang.toLowerCase())}"` : '';
      htmlBlocks.push(`<pre><code${langAttr}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // 2. Horizontal divider
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      htmlBlocks.push('<hr />');
      i += 1;
      continue;
    }

    // 3. Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < rawLines.length &&
      isTableSeparatorLine(rawLines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < rawLines.length) {
        const rowLine = rawLines[i].trim();
        if (!rowLine || !rowLine.includes('|')) break;
        rows.push(splitTableRow(rowLine));
        i += 1;
      }
      const thead = `<thead><tr>${headers
        .map((h) => `<th>${renderInlineMarkdownToHtml(h)}</th>`)
        .join('')}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map(
          (row) =>
            `<tr>${headers
              .map((_, ci) => `<td>${renderInlineMarkdownToHtml(row[ci] || '')}</td>`)
              .join('')}</tr>`
        )
        .join('')}</tbody>`;
      htmlBlocks.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    // 4. Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < rawLines.length && rawLines[i].trim().startsWith('>')) {
        quoteLines.push(rawLines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      htmlBlocks.push(
        `<blockquote><p>${renderInlineMarkdownToHtml(quoteLines.join(' '))}</p></blockquote>`
      );
      continue;
    }

    // 5. Unordered bullet list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < rawLines.length && /^[-*•]\s+/.test(rawLines[i].trim())) {
        items.push(rawLines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      htmlBlocks.push(
        `<ul>${items.map((item) => `<li>${renderInlineMarkdownToHtml(item)}</li>`).join('')}</ul>`
      );
      continue;
    }

    // 6. Ordered numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < rawLines.length && /^\d+\.\s+/.test(rawLines[i].trim())) {
        items.push(rawLines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      htmlBlocks.push(
        `<ol>${items.map((item) => `<li>${renderInlineMarkdownToHtml(item)}</li>`).join('')}</ol>`
      );
      continue;
    }

    // 7. Standard paragraph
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
      i += 1;
    }
    if (paraLines.length > 0) {
      htmlBlocks.push(`<p>${renderInlineMarkdownToHtml(paraLines.join(' '))}</p>`);
    }
  }

  return htmlBlocks.join('\n');
}

/**
 * Renders a complete, escaped semantic <article> inside <div id="root"> so non-JS crawlers
 * and AI answer engines read the entire post while React cleanly replaces #root on mount.
 */
export function renderBlogArticleHtml(post: WorkerBlogPost, baseUrl: string): string {
  const parts: string[] = [];

  parts.push('<main class="mx-auto max-w-3xl px-6 py-12">');
  parts.push('<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog">Blog</a></nav>');
  parts.push('<article>');

  // Header & Metadata
  parts.push('<header>');
  if (post.category) {
    parts.push(`<p>${escapeHtml(post.category)}</p>`);
  }
  if (post.seriesName) {
    const partLabel = post.seriesPart ? ` — Part ${post.seriesPart}` : '';
    parts.push(`<p>Series: ${escapeHtml(post.seriesName)}${escapeHtml(partLabel)}</p>`);
  }
  parts.push(`<h1>${escapeHtml(post.title)}</h1>`);

  const metaBits: string[] = [];
  if (post.author) {
    metaBits.push(`<span>By ${escapeHtml(post.author)}</span>`);
  }
  if (post.publishedDate) {
    metaBits.push(
      `<time datetime="${escapeHtmlAttr(post.publishedDate)}">${escapeHtml(post.publishedDate)}</time>`
    );
  }
  if (post.updatedDate && post.updatedDate !== post.publishedDate) {
    metaBits.push(
      `<span>Updated <time datetime="${escapeHtmlAttr(post.updatedDate)}">${escapeHtml(
        post.updatedDate
      )}</time></span>`
    );
  }
  if (metaBits.length > 0) {
    parts.push(`<p>${metaBits.join(' · ')}</p>`);
  }
  parts.push('</header>');

  // Cover Figure
  if (post.featuredImageUrl) {
    const imgSrc = resolvePublicImageUrl(post.featuredImageUrl, baseUrl);
    const imgAlt = post.featuredImageAlt || post.title;
    const captionParts = [
      post.featuredImageCaption,
      post.featuredImageCredit ? `Credit: ${post.featuredImageCredit}` : '',
      post.featuredImageLicense ? `License: ${post.featuredImageLicense}` : '',
    ].filter(Boolean);
    parts.push('<figure>');
    parts.push(`<img src="${escapeHtmlAttr(imgSrc)}" alt="${escapeHtmlAttr(imgAlt)}" />`);
    if (captionParts.length > 0) {
      parts.push(`<figcaption>${escapeHtml(captionParts.join(' · '))}</figcaption>`);
    }
    parts.push('</figure>');
  }

  // Key Takeaways
  if (post.keyTakeaways.length > 0) {
    parts.push('<section aria-label="Key Takeaways">');
    parts.push('<h2>Key Takeaways</h2>');
    parts.push(
      `<ul>${post.keyTakeaways
        .map((item) => `<li>${renderInlineMarkdownToHtml(item)}</li>`)
        .join('')}</ul>`
    );
    parts.push('</section>');
  }

  // Introduction
  if (post.introduction.trim()) {
    parts.push('<section>');
    parts.push(renderBodyMarkdownToHtml(post.introduction));
    parts.push('</section>');
  }

  // Main Sections (H2 / H3)
  for (const section of post.sections) {
    const tag = section.headingLevel === 'h3' ? 'h3' : 'h2';
    const safeId = section.id.replace(/[^a-zA-Z0-9_-]/g, '-');
    parts.push('<section>');
    if (section.heading) {
      parts.push(`<${tag} id="${escapeHtmlAttr(safeId)}">${escapeHtml(section.heading)}</${tag}>`);
    }
    if (section.body.trim()) {
      parts.push(renderBodyMarkdownToHtml(section.body));
    }
    if (section.imageUrl) {
      const secImgSrc = resolvePublicImageUrl(section.imageUrl, baseUrl);
      const secImgAlt = section.imageAlt || section.heading || post.title;
      parts.push('<figure>');
      parts.push(`<img src="${escapeHtmlAttr(secImgSrc)}" alt="${escapeHtmlAttr(secImgAlt)}" />`);
      if (section.imageCaption) {
        parts.push(`<figcaption>${escapeHtml(section.imageCaption)}</figcaption>`);
      }
      parts.push('</figure>');
    }
    parts.push('</section>');
  }

  // Conclusion
  if (post.conclusion.trim()) {
    parts.push('<section>');
    parts.push(`<h2>${escapeHtml(post.conclusionHeading || 'Conclusion')}</h2>`);
    parts.push(renderBodyMarkdownToHtml(post.conclusion));
    parts.push('</section>');
  }

  // FAQs
  if (post.faqs.length > 0) {
    parts.push('<section aria-label="Frequently Asked Questions">');
    parts.push('<h2>Frequently Asked Questions</h2>');
    parts.push('<dl>');
    for (const faq of post.faqs) {
      parts.push(`<dt><h3>${escapeHtml(faq.question)}</h3></dt>`);
      parts.push(`<dd><p>${renderInlineMarkdownToHtml(faq.answer)}</p></dd>`);
    }
    parts.push('</dl>');
    parts.push('</section>');
  }

  // References
  if (post.references.length > 0) {
    parts.push('<section aria-label="References">');
    parts.push('<h2>References &amp; Sources</h2>');
    parts.push('<ul>');
    for (const ref of post.references) {
      if (!isSafeHttpOrRelativeUrl(ref.url)) continue;
      const relTokens = ['noopener', 'noreferrer'];
      if (ref.rel === 'nofollow') relTokens.push('nofollow');
      if (ref.rel === 'sponsored') relTokens.push('sponsored');
      const targetAttr = ref.newTab === false ? '' : ' target="_blank"';
      const noteHtml = ref.note ? ` — ${escapeHtml(ref.note)}` : '';
      parts.push(
        `<li><a href="${escapeHtmlAttr(ref.url)}"${targetAttr} rel="${relTokens.join(' ')}">${escapeHtml(
          ref.title
        )}</a>${noteHtml}</li>`
      );
    }
    parts.push('</ul>');
    parts.push('</section>');
  }

  // Tags & Author Footer
  if (post.tags.length > 0 || post.authorBio) {
    parts.push('<footer>');
    if (post.tags.length > 0) {
      parts.push(`<p>Tags: ${post.tags.map((t) => escapeHtml(t)).join(', ')}</p>`);
    }
    if (post.authorBio) {
      parts.push(
        `<p><strong>${escapeHtml(post.author || OWNER_NAME)}</strong>: ${escapeHtml(
          post.authorBio
        )}</p>`
      );
    }
    parts.push('</footer>');
  }

  parts.push('</article>');
  parts.push('</main>');

  return parts.join('\n');
}

/**
 * Renders a crawlable semantic article list inside <div id="root"> for /blog.
 */
export function renderBlogIndexHtml(entries: WorkerSitemapBlogEntry[], baseUrl: string): string {
  const items = entries
    .map((entry) => {
      const href = `/blog/${encodeURIComponent(entry.slug)}`;
      const dateHtml = entry.publishedDate
        ? ` <time datetime="${escapeHtmlAttr(entry.publishedDate)}">${escapeHtml(
            entry.publishedDate
          )}</time>`
        : '';
      const summaryHtml = entry.description ? `<p>${escapeHtml(entry.description)}</p>` : '';
      return `<article><h2><a href="${escapeHtmlAttr(href)}">${escapeHtml(
        entry.title
      )}</a></h2><p>${escapeHtml(entry.category)}${dateHtml}</p>${summaryHtml}</article>`;
    })
    .join('\n');

  return [
    '<main class="mx-auto max-w-4xl px-6 py-12">',
    '<header>',
    `<h1>Blog — ${escapeHtml(OWNER_NAME)} | ${escapeHtml(BRAND_TITLE)}</h1>`,
    '<p>Long-form technical articles, deep dives, product design guides, and essays.</p>',
    `<p><a href="${escapeHtmlAttr(`${baseUrl}/rss.xml`)}">RSS Feed</a></p>`,
    '</header>',
    items || '<p>Articles coming soon.</p>',
    '</main>',
  ].join('\n');
}

/**
 * Renders a clean 404 semantic fallback inside <div id="root"> for missing or draft slugs.
 */
export function renderBlogNotFoundHtml(slug: string): string {
  return [
    '<main class="mx-auto max-w-2xl px-6 py-16">',
    '<h1>Article Not Found</h1>',
    `<p>The article "${escapeHtml(slug)}" could not be found or is not publicly available.</p>`,
    '<p><a href="/blog">Return to all blog articles</a></p>',
    '</main>',
  ].join('\n');
}

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  BookText,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  FileCode2,
  Globe,
  Image as ImageIcon,
  Link2,
  Plus,
  Save,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { LiveBlogPost } from '../../context/SiteDataContext';
import {
  STARTER_BLOG_CATEGORIES,
  STARTER_BLOG_TAGS,
  estimateBlogWordCount,
  estimateReadingTimeMinutes,
  formatBlogDate,
  slugifyBlogText,
  type BlogReferenceLink,
  type BlogSection,
  type BlogSectionHeadingLevel,
} from '../../content/blog';
import { isSafeExternalHttpUrl, isSafeHttpOrRelativeUrl } from '../../lib/mediaUtils';
import { ResolvedImg } from '../ResolvedImg';
import {
  INPUT_CLASS,
  LABEL_CLASS,
  createEmptyBlogPost,
  type CropAspectPreset,
} from './adminTypes';

interface BlogTabProps {
  busy: boolean;
  blogPosts: LiveBlogPost[];
  defaultAuthor?: string;
  onUpsertBlogPost: (post: LiveBlogPost) => Promise<void>;
  onDeleteBlogPost: (slug: string) => Promise<void>;
  onUploadImage: (
    file: File,
    assetName: string,
    defaultPreset?: CropAspectPreset
  ) => Promise<string | null>;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

export function BlogTab({
  busy,
  blogPosts,
  defaultAuthor,
  onUpsertBlogPost,
  onDeleteBlogPost,
  onUploadImage,
  onNotify,
}: BlogTabProps) {
  const [editing, setEditing] = useState<LiveBlogPost | null>(null);
  const [secondaryKeywordsText, setSecondaryKeywordsText] = useState('');
  const [newTagInput, setNewTagInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [listSearch, setListSearch] = useState('');
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);

  // Reusable Categories collected across all existing posts + starter categories
  const categoryStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of STARTER_BLOG_CATEGORIES) {
      counts.set(c, 0);
    }
    for (const post of blogPosts) {
      const cat = (post.category || '').trim();
      if (cat) {
        counts.set(cat, (counts.get(cat) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    });
  }, [blogPosts]);

  // Reusable Tags collected across all existing posts + starter tags
  const tagStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of STARTER_BLOG_TAGS) {
      counts.set(t, 0);
    }
    for (const post of blogPosts) {
      for (const rawTag of post.tags || []) {
        const tag = rawTag.trim();
        if (tag) {
          counts.set(tag, (counts.get(tag) || 0) + 1);
        }
      }
    }
    return Array.from(counts.entries()).sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    });
  }, [blogPosts]);

  const filteredList = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return blogPosts.filter((post) => {
      if (statusFilter !== 'all' && post.status !== statusFilter) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        (post.focusKeyword || '').toLowerCase().includes(q) ||
        (post.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [blogPosts, statusFilter, listSearch]);

  const openEditor = (post: LiveBlogPost) => {
    const sections =
      post.sections && post.sections.length > 0
        ? post.sections.map((s, idx) => ({
            id: s.id || `section-${idx + 1}`,
            headingLevel: (s.headingLevel === 'h3' ? 'h3' : 'h2') as BlogSectionHeadingLevel,
            heading: s.heading || '',
            body: s.body || '',
            imageUrl: s.imageUrl || '',
            imageAlt: s.imageAlt || '',
            imageCaption: s.imageCaption || '',
          }))
        : [
            {
              id: 'section-1',
              headingLevel: 'h2' as BlogSectionHeadingLevel,
              heading: '',
              body: '',
              imageUrl: '',
              imageAlt: '',
              imageCaption: '',
            },
          ];

    setEditing({
      ...post,
      sections,
      tags: [...(post.tags || [])],
      relatedSlugs: [...(post.relatedSlugs || [])],
      references: (post.references || []).map((r) => ({ ...r })),
    });
    setSecondaryKeywordsText((post.secondaryKeywords || []).join(', '));
    setNewTagInput('');
  };

  const startNewArticle = () => {
    openEditor(createEmptyBlogPost(defaultAuthor || 'Manish Kumar Kashyap'));
  };

  const handleToggleTag = (tag: string) => {
    if (!editing) return;
    const exists = editing.tags.some((t) => t.toLowerCase() === tag.toLowerCase());
    if (exists) {
      setEditing({
        ...editing,
        tags: editing.tags.filter((t) => t.toLowerCase() !== tag.toLowerCase()),
      });
    } else {
      if (editing.tags.length >= 12) {
        onNotify('err', 'Keep tags focused — maximum 12 tags per article.');
        return;
      }
      setEditing({
        ...editing,
        tags: [...editing.tags, tag],
      });
    }
  };

  const handleAddCustomTag = () => {
    if (!editing) return;
    const rawParts = newTagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (rawParts.length === 0) return;

    const existingLower = new Set(editing.tags.map((t) => t.toLowerCase()));
    const nextTags = [...editing.tags];
    for (const part of rawParts) {
      if (!existingLower.has(part.toLowerCase()) && nextTags.length < 12) {
        existingLower.add(part.toLowerCase());
        nextTags.push(part);
      }
    }
    setEditing({ ...editing, tags: nextTags });
    setNewTagInput('');
  };

  const handleFeaturedImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    const safeSlug = slugifyBlogText(editing.slug || editing.title || 'blog-cover') || 'blog-cover';
    const refUrl = await onUploadImage(file, `blog-cover-${safeSlug}`, 'cover');
    if (refUrl) {
      setEditing((prev) => (prev ? { ...prev, featuredImageUrl: refUrl } : prev));
    }
  };

  const handleSectionImageUpload = async (
    sectionIdx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    const safeSlug = slugifyBlogText(editing.slug || editing.title || 'blog') || 'blog';
    const refUrl = await onUploadImage(file, `blog-${safeSlug}-sec-${sectionIdx + 1}`, 'gallery');
    if (refUrl) {
      setEditing((prev) => {
        if (!prev) return prev;
        const nextSections = prev.sections.map((s, idx) =>
          idx === sectionIdx ? { ...s, imageUrl: refUrl } : s
        );
        return { ...prev, sections: nextSections };
      });
    }
  };

  const addSection = (level: BlogSectionHeadingLevel) => {
    if (!editing) return;
    if (editing.sections.length >= 25) {
      onNotify('err', 'Maximum 25 structured sections per article.');
      return;
    }
    const nextSection: BlogSection = {
      id: `section-${Date.now().toString().slice(-5)}`,
      headingLevel: level,
      heading: '',
      body: '',
      imageUrl: '',
      imageAlt: '',
      imageCaption: '',
    };
    setEditing({ ...editing, sections: [...editing.sections, nextSection] });
  };

  const updateSection = (idx: number, patch: Partial<BlogSection>) => {
    if (!editing) return;
    const nextSections = editing.sections.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setEditing({ ...editing, sections: nextSections });
  };

  const moveSection = (idx: number, direction: -1 | 1) => {
    if (!editing) return;
    const target = idx + direction;
    if (target < 0 || target >= editing.sections.length) return;
    const copy = [...editing.sections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setEditing({ ...editing, sections: copy });
  };

  const removeSection = (idx: number) => {
    if (!editing) return;
    if (editing.sections.length <= 1) {
      onNotify('err', 'Keep at least one H2/H3 section in your article.');
      return;
    }
    setEditing({
      ...editing,
      sections: editing.sections.filter((_, i) => i !== idx),
    });
  };

  const addReference = () => {
    if (!editing) return;
    if (editing.references.length >= 15) {
      onNotify('err', 'Maximum 15 external references per article.');
      return;
    }
    setEditing({
      ...editing,
      references: [...editing.references, { title: '', url: '', note: '' }],
    });
  };

  const updateReference = (idx: number, patch: Partial<BlogReferenceLink>) => {
    if (!editing) return;
    setEditing({
      ...editing,
      references: editing.references.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    });
  };

  const removeReference = (idx: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      references: editing.references.filter((_, i) => i !== idx),
    });
  };

  const toggleRelatedSlug = (targetSlug: string) => {
    if (!editing) return;
    const exists = editing.relatedSlugs.includes(targetSlug);
    if (exists) {
      setEditing({
        ...editing,
        relatedSlugs: editing.relatedSlugs.filter((s) => s !== targetSlug),
      });
    } else {
      if (editing.relatedSlugs.length >= 8) {
        onNotify('err', 'Select up to 8 internal related articles.');
        return;
      }
      setEditing({
        ...editing,
        relatedSlugs: [...editing.relatedSlugs, targetSlug],
      });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    const cleanTitle = editing.title.trim();
    const cleanSlug = slugifyBlogText(editing.slug || cleanTitle);
    if (!cleanTitle) {
      onNotify('err', 'Blog title (H1) is required.');
      return;
    }
    if (!cleanSlug || cleanSlug.length < 2) {
      onNotify('err', 'Please provide a valid URL slug (letters, numbers, and hyphens).');
      return;
    }
    const cleanCategory = editing.category.trim();
    if (!cleanCategory) {
      onNotify('err', 'Please choose or enter a blog category.');
      return;
    }
    const cleanIntro = editing.introduction.trim();
    if (!cleanIntro) {
      onNotify('err', 'Please write a clear introduction for your article.');
      return;
    }
    const cleanFeaturedImg = (editing.featuredImageUrl || '').trim();
    if (cleanFeaturedImg && !isSafeHttpOrRelativeUrl(cleanFeaturedImg)) {
      onNotify('err', 'Featured image must be a valid https:// URL or uploaded photo.');
      return;
    }

    const cleanedSections: BlogSection[] = [];
    for (let i = 0; i < editing.sections.length; i++) {
      const s = editing.sections[i];
      const heading = s.heading.trim();
      const body = s.body.trim();
      const imgUrl = (s.imageUrl || '').trim();
      if (!heading && !body && !imgUrl) continue;
      if (!heading) {
        onNotify('err', `Section #${i + 1} needs an H2/H3 heading.`);
        return;
      }
      if (imgUrl && !isSafeHttpOrRelativeUrl(imgUrl)) {
        onNotify('err', `Section #${i + 1} image must be a valid https:// URL or uploaded photo.`);
        return;
      }
      const sectionId =
        slugifyBlogText(heading) || s.id || `section-${i + 1}`;
      cleanedSections.push({
        id: sectionId,
        headingLevel: s.headingLevel === 'h3' ? 'h3' : 'h2',
        heading,
        body,
        imageUrl: imgUrl,
        imageAlt: (s.imageAlt || '').trim(),
        imageCaption: (s.imageCaption || '').trim(),
      });
    }

    if (cleanedSections.length === 0) {
      onNotify('err', 'Add at least one H2 or H3 section with content.');
      return;
    }

    const cleanedRefs: BlogReferenceLink[] = [];
    for (let i = 0; i < editing.references.length; i++) {
      const ref = editing.references[i];
      const title = ref.title.trim();
      const url = ref.url.trim();
      if (!title && !url) continue;
      if (!title || !isSafeExternalHttpUrl(url)) {
        onNotify('err', `External reference #${i + 1} requires both a title and a valid https:// URL.`);
        return;
      }
      cleanedRefs.push({
        title,
        url,
        note: (ref.note || '').trim(),
      });
    }

    const secondaryKeywords = secondaryKeywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 12);

    const todayIso = new Date().toISOString().slice(0, 10);
    const publishedDate = (editing.publishedDate || todayIso).trim();
    const updatedDate = (editing.updatedDate || todayIso).trim();

    const payload: LiveBlogPost = {
      ...editing,
      slug: cleanSlug,
      title: cleanTitle,
      seoTitle: (editing.seoTitle || cleanTitle).trim(),
      metaDescription: (editing.metaDescription || cleanIntro.slice(0, 155)).trim(),
      focusKeyword: (editing.focusKeyword || '').trim(),
      secondaryKeywords,
      featuredImageUrl: cleanFeaturedImg,
      featuredImageAlt: (editing.featuredImageAlt || '').trim(),
      featuredImageCaption: (editing.featuredImageCaption || '').trim(),
      author: (editing.author || defaultAuthor || 'Manish Kumar Kashyap').trim(),
      authorBio: (editing.authorBio || '').trim(),
      publishedDate,
      updatedDate,
      category: cleanCategory,
      tags: editing.tags.map((t) => t.trim()).filter(Boolean),
      introduction: cleanIntro,
      sections: cleanedSections,
      conclusionHeading: (editing.conclusionHeading || 'Conclusion').trim(),
      conclusion: (editing.conclusion || '').trim(),
      relatedSlugs: editing.relatedSlugs.filter((s) => s !== cleanSlug),
      references: cleanedRefs,
    };

    payload.readingTimeMinutes = estimateReadingTimeMinutes(payload);

    setSaving(true);
    try {
      await onUpsertBlogPost(payload);
      onNotify(
        'ok',
        payload.status === 'published'
          ? `Published "${payload.title}" — live on /blog/${payload.slug} and synced to /sitemap.xml.`
          : `Saved draft "${payload.title}" to Firestore.`
      );
      setEditing(null);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to save blog article.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slug: string, title: string) => {
    setSaving(true);
    try {
      await onDeleteBlogPost(slug);
      setConfirmDeleteSlug(null);
      if (editing?.slug === slug) {
        setEditing(null);
      }
      onNotify('ok', `Deleted "${title}" and refreshed /sitemap.xml.`);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to delete blog article.');
    } finally {
      setSaving(false);
    }
  };

  // On-Page SEO Practical Checklist for active editor
  const seoChecklist = useMemo(() => {
    if (!editing) return [];
    const seoTitleVal = (editing.seoTitle || editing.title).trim();
    const metaDescVal = editing.metaDescription.trim();
    const hasH2 = editing.sections.some(
      (s) => s.headingLevel === 'h2' && s.heading.trim().length > 0
    );
    const allSectionImgsHaveAlt = editing.sections.every(
      (s) => !(s.imageUrl || '').trim() || (s.imageAlt || '').trim().length > 0
    );

    return [
      {
        label: 'Single H1 title set',
        ok: editing.title.trim().length >= 10,
        detail: editing.title.trim() ? `${editing.title.trim().length} chars` : 'Missing',
      },
      {
        label: 'SEO title (30–60 chars ideal)',
        ok: seoTitleVal.length >= 25 && seoTitleVal.length <= 65,
        detail: `${seoTitleVal.length} chars`,
      },
      {
        label: 'Meta description (110–160 chars ideal)',
        ok: metaDescVal.length >= 100 && metaDescVal.length <= 165,
        detail: `${metaDescVal.length} chars`,
      },
      {
        label: 'Focus keyword defined',
        ok: editing.focusKeyword.trim().length >= 2,
        detail: editing.focusKeyword.trim() || 'Empty',
      },
      {
        label: 'Descriptive alt text on images',
        ok:
          (!(editing.featuredImageUrl || '').trim() ||
            editing.featuredImageAlt.trim().length >= 5) &&
          allSectionImgsHaveAlt,
        detail: allSectionImgsHaveAlt ? 'Alt tags ready' : 'Missing alt text',
      },
      {
        label: 'Structured H2 headings + intro + conclusion',
        ok:
          hasH2 &&
          editing.introduction.trim().length >= 40 &&
          editing.conclusion.trim().length >= 30,
        detail: `${editing.sections.length} section${editing.sections.length === 1 ? '' : 's'}`,
      },
      {
        label: 'Category & tags assigned',
        ok: editing.category.trim().length > 0 && editing.tags.length > 0,
        detail: `${editing.tags.length} tag${editing.tags.length === 1 ? '' : 's'}`,
      },
      {
        label: 'Internal or external links included',
        ok: editing.relatedSlugs.length > 0 || editing.references.length > 0,
        detail: `${editing.relatedSlugs.length} internal · ${editing.references.length} external`,
      },
    ];
  }, [editing]);

  const editorWordCount = useMemo(
    () => (editing ? estimateBlogWordCount(editing) : 0),
    [editing]
  );
  const editorReadMinutes = useMemo(
    () => (editing ? estimateReadingTimeMinutes(editing) : 1),
    [editing]
  );

  // ===========================================================================
  // EDITOR VIEW
  // ===========================================================================
  if (editing) {
    const resolvedPreviewTitle = (editing.seoTitle || editing.title || 'Untitled Blog Article').trim();
    const resolvedPreviewSlug = slugifyBlogText(editing.slug || editing.title || 'your-article-slug');
    const resolvedPreviewDesc = (
      editing.metaDescription ||
      editing.introduction ||
      'Write a concise meta description (120–160 characters) so search engines display a compelling summary.'
    )
      .trim()
      .slice(0, 165);

    const otherArticles = blogPosts.filter((p) => p.slug !== editing.slug);

    return (
      <form onSubmit={handleSave} className="space-y-8">
        {/* Sticky Editor Header */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Blog &amp; SEO Editor · {editorWordCount.toLocaleString()} words · {editorReadMinutes} min read
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[var(--ink)]">
              {editing.title.trim() || 'New Blog Article'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || busy}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : editing.status === 'published' ? 'Publish & Sync Sitemap' : 'Save Draft'}
            </button>
          </div>
        </div>

        {/* 1. Core Publishing & H1 */}
        <section className="space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              1. Article Identity, Publishing &amp; Dates
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              The Blog Title renders as the single clear H1 on the article page and feeds the automatic BlogPosting JSON-LD schema.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="blog-title" className={LABEL_CLASS}>
                Blog Title (Single H1 Heading) *
              </label>
              <input
                id="blog-title"
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="e.g. How to Structure a Fast, SEO-Ready Personal Blog From Scratch"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="blog-slug" className={LABEL_CLASS}>
                  URL Slug *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const generated = slugifyBlogText(editing.title);
                    if (generated) setEditing({ ...editing, slug: generated });
                  }}
                  className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                >
                  Generate from title
                </button>
              </div>
              <input
                id="blog-slug"
                type="text"
                required
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: slugifyBlogText(e.target.value) })}
                placeholder="seo-ready-personal-blog"
                className={`${INPUT_CLASS} font-mono text-xs`}
              />
              <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
                Public URL: /blog/{resolvedPreviewSlug}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="blog-status" className={LABEL_CLASS}>
                  Publishing Status
                </label>
                <select
                  id="blog-status"
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      status: e.target.value === 'published' ? 'published' : 'draft',
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="published">Published (Live + Sitemap)</option>
                  <option value="draft">Draft (Admin Only)</option>
                </select>
              </div>

              <div className="flex flex-col justify-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={editing.featured}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>Featured Lead Article</span>
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="blog-author" className={LABEL_CLASS}>
                Author *
              </label>
              <input
                id="blog-author"
                type="text"
                required
                value={editing.author}
                onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                placeholder="Manish Kumar Kashyap"
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="blog-published-date" className={LABEL_CLASS}>
                  Published Date *
                </label>
                <input
                  id="blog-published-date"
                  type="date"
                  required
                  value={editing.publishedDate}
                  onChange={(e) => setEditing({ ...editing, publishedDate: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="blog-updated-date" className={LABEL_CLASS}>
                    Updated Date *
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        updatedDate: new Date().toISOString().slice(0, 10),
                      })
                    }
                    className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                  >
                    Today
                  </button>
                </div>
                <input
                  id="blog-updated-date"
                  type="date"
                  required
                  value={editing.updatedDate}
                  onChange={(e) => setEditing({ ...editing, updatedDate: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="blog-author-bio" className={LABEL_CLASS}>
                Author Bio (Shown at bottom of article)
              </label>
              <input
                id="blog-author-bio"
                type="text"
                value={editing.authorBio || ''}
                onChange={(e) => setEditing({ ...editing, authorBio: e.target.value })}
                placeholder="Short one-line author bio..."
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>

        {/* 2. Reusable Category & Tags Manager */}
        <section className="space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              2. Category &amp; Tags (Reuse Existing Taxonomy)
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Pick from categories and tags already used across your blog to prevent duplicates, or create a new one below.
            </p>
          </div>

          {/* Categories */}
          <div>
            <label htmlFor="blog-category" className={LABEL_CLASS}>
              Primary Category *
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {categoryStats.map(([cat, count]) => {
                const active = editing.category.trim().toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setEditing({ ...editing, category: cat })}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span>{cat}</span>
                    {count > 0 && (
                      <span className="font-mono text-[10px] opacity-80">({count})</span>
                    )}
                  </button>
                );
              })}
            </div>
            <input
              id="blog-category"
              type="text"
              required
              value={editing.category}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              placeholder="Or type a custom category name..."
              className={INPUT_CLASS}
            />
          </div>

          {/* Tags */}
          <div className="border-t border-[var(--border)] pt-5">
            <label className={LABEL_CLASS}>
              Article Tags ({editing.tags.length} selected)
            </label>

            {editing.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {editing.tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent)] hover:border-[var(--warning)] hover:text-[var(--warning)]"
                    title="Click to remove tag"
                  >
                    <Tag className="h-3 w-3" />
                    <span>{tag}</span>
                    <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
            )}

            <p className="mt-3 text-[11px] font-medium text-[var(--ink-muted)]">
              Previously used &amp; suggested tags (click to toggle):
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {tagStats.map(([tag, count]) => {
                const selected = editing.tags.some((t) => t.toLowerCase() === tag.toLowerCase());
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs transition-colors ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span>#{tag}</span>
                    {count > 0 && (
                      <span className="font-mono text-[10px] opacity-75">{count}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomTag();
                  }
                }}
                placeholder="Add new tag(s), comma-separated..."
                className={INPUT_CLASS.replace('mt-1.5 ', '')}
              />
              <button
                type="button"
                onClick={handleAddCustomTag}
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Tag
              </button>
            </div>
          </div>
        </section>

        {/* 3. On-Page SEO & Google Search Preview */}
        <section className="space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[var(--ink)]">
                3. On-Page SEO &amp; Structured Data (BlogPosting JSON-LD)
              </h3>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Populates page title, meta description, OpenGraph, Twitter cards, and Schema.org BlogPosting JSON-LD automatically.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent)]">
              <FileCode2 className="h-3.5 w-3.5" />
              Auto JSON-LD Enabled
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="blog-seo-title" className={LABEL_CLASS}>
                  SEO Title
                </label>
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {(editing.seoTitle || editing.title).trim().length} / 60 chars
                </span>
              </div>
              <input
                id="blog-seo-title"
                type="text"
                value={editing.seoTitle}
                onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                placeholder="Defaults to Blog Title if left blank"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="blog-focus-keyword" className={LABEL_CLASS}>
                Focus Keyword
              </label>
              <input
                id="blog-focus-keyword"
                type="text"
                value={editing.focusKeyword}
                onChange={(e) => setEditing({ ...editing, focusKeyword: e.target.value })}
                placeholder="e.g. SEO-ready personal blog"
                className={INPUT_CLASS}
              />
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center justify-between">
                <label htmlFor="blog-meta-desc" className={LABEL_CLASS}>
                  Meta Description
                </label>
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {editing.metaDescription.trim().length} / 160 chars
                </span>
              </div>
              <textarea
                id="blog-meta-desc"
                rows={2}
                value={editing.metaDescription}
                onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })}
                placeholder="Concise 120–160 character summary for Google Search & social sharing..."
                className={INPUT_CLASS}
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="blog-secondary-keywords" className={LABEL_CLASS}>
                Secondary Keywords (comma-separated)
              </label>
              <input
                id="blog-secondary-keywords"
                type="text"
                value={secondaryKeywordsText}
                onChange={(e) => setSecondaryKeywordsText(e.target.value)}
                placeholder="e.g. BlogPosting JSON-LD, automatic XML sitemap, on-page SEO"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Live Google Search Snippet Preview + Practical Checklist */}
          <div className="grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-5 lg:grid-cols-2">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                Google Search Result Preview
              </p>
              <p className="mt-2 truncate font-mono text-[11px] text-[var(--ink-secondary)]">
                {typeof window !== 'undefined' ? window.location.origin : 'https://yoursite.com'}/blog/{resolvedPreviewSlug}
              </p>
              <p className="mt-1 text-base font-medium leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">
                {resolvedPreviewTitle}
              </p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {editing.publishedDate ? `${formatBlogDate(editing.publishedDate)} — ` : ''}
                {resolvedPreviewDesc}
              </p>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                On-Page SEO &amp; Structure Checklist
              </p>
              <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {seoChecklist.map((item) => (
                  <li key={item.label} className="flex items-start gap-2 text-xs">
                    {item.ok ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    ) : (
                      <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warning)]" />
                    )}
                    <div className="min-w-0">
                      <span className="text-[var(--ink)]">{item.label}</span>
                      <span className="ml-1.5 font-mono text-[10px] text-[var(--ink-muted)]">
                        ({item.detail})
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 4. Featured Image & Alt Text */}
        <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex items-start gap-3">
            <ImageIcon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
            <div>
              <h3 className="text-base font-semibold text-[var(--ink)]">
                4. Featured Image &amp; Descriptive Alt Text
              </h3>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Upload and crop an optimized cover photo or paste a public https:// image URL (public URLs also populate OpenGraph and BlogPosting JSON-LD image fields).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[200px_1fr]">
            <div className="aspect-[16/10] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg)]">
              {editing.featuredImageUrl ? (
                <ResolvedImg
                  src={editing.featuredImageUrl}
                  alt={editing.featuredImageAlt || 'Featured cover preview'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-3 text-center text-xs text-[var(--ink-muted)]">
                  Editorial frame fallback if empty
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex min-h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload &amp; Crop Cover</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={busy || saving}
                    onChange={handleFeaturedImageUpload}
                    className="sr-only"
                  />
                </label>

                {editing.featuredImageUrl && (
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, featuredImageUrl: '' })}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                  >
                    Clear Image
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="blog-featured-url" className={LABEL_CLASS}>
                  Featured Image URL (https:// or uploaded photo)
                </label>
                <input
                  id="blog-featured-url"
                  type="text"
                  value={editing.featuredImageUrl}
                  onChange={(e) => setEditing({ ...editing, featuredImageUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/... or upload above"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="blog-featured-alt" className={LABEL_CLASS}>
                    Featured Image Alt Text (SEO &amp; Accessibility)
                  </label>
                  <input
                    id="blog-featured-alt"
                    type="text"
                    value={editing.featuredImageAlt}
                    onChange={(e) => setEditing({ ...editing, featuredImageAlt: e.target.value })}
                    placeholder="Describe clearly what the image shows..."
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="blog-featured-caption" className={LABEL_CLASS}>
                    Featured Image Caption (Optional)
                  </label>
                  <input
                    id="blog-featured-caption"
                    type="text"
                    value={editing.featuredImageCaption || ''}
                    onChange={(e) =>
                      setEditing({ ...editing, featuredImageCaption: e.target.value })
                    }
                    placeholder="Short editorial caption below cover..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Article Content: Introduction, H2/H3 Sections, Conclusion */}
        <section className="space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              5. Article Anatomy (Introduction, H2 &amp; H3 Headings, Images &amp; Conclusion)
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Blank lines create paragraphs. Start lines with <code className="font-mono">- </code> for bullet lists or <code className="font-mono">&gt; </code> for blockquotes.
            </p>
          </div>

          {/* Introduction */}
          <div>
            <label htmlFor="blog-intro" className={LABEL_CLASS}>
              Introduction *
            </label>
            <textarea
              id="blog-intro"
              rows={4}
              required
              value={editing.introduction}
              onChange={(e) => setEditing({ ...editing, introduction: e.target.value })}
              placeholder="Write a clear, useful introduction explaining what the reader will learn and why it matters..."
              className={INPUT_CLASS}
            />
          </div>

          {/* Structured H2 / H3 Sections */}
          <div className="space-y-4 border-t border-[var(--border)] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--ink)]">
                Structured Sections (H2 &amp; H3)
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => addSection('h2')}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add H2 Section
                </button>
                <button
                  type="button"
                  onClick={() => addSection('h3')}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add H3 Subsection
                </button>
              </div>
            </div>

            {editing.sections.map((section, idx) => (
              <div
                key={`${section.id}-${idx}`}
                className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase text-[var(--accent)]">
                      #{idx + 1}
                    </span>
                    <select
                      aria-label={`Heading level for section ${idx + 1}`}
                      value={section.headingLevel}
                      onChange={(e) =>
                        updateSection(idx, {
                          headingLevel: e.target.value === 'h3' ? 'h3' : 'h2',
                        })
                      }
                      className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--ink)]"
                    >
                      <option value="h2">H2 Main Heading</option>
                      <option value="h3">H3 Subheading</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === editing.sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(idx)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--warning)] hover:bg-[var(--surface-subtle)]"
                      title="Remove section"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    {section.headingLevel.toUpperCase()} Heading Text *
                  </label>
                  <input
                    type="text"
                    required
                    value={section.heading}
                    onChange={(e) => updateSection(idx, { heading: e.target.value })}
                    placeholder={
                      section.headingLevel === 'h2'
                        ? 'e.g. Core Principles of Semantic Structure'
                        : 'e.g. Choosing Clean URL Slugs'
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Section Body</label>
                  <textarea
                    rows={5}
                    value={section.body}
                    onChange={(e) => updateSection(idx, { body: e.target.value })}
                    placeholder="Write clear paragraphs. Use blank lines between paragraphs, '- ' for bullet points, or '> ' for quotes..."
                    className={INPUT_CLASS}
                  />
                </div>

                {/* Optional Inline Section Image */}
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--ink-secondary)]">
                      Optional Inline Image (with Alt Text &amp; Caption)
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex min-h-8 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]">
                        <Upload className="h-3 w-3" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={busy || saving}
                          onChange={(e) => handleSectionImageUpload(idx, e)}
                          className="sr-only"
                        />
                      </label>
                      {section.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(idx, { imageUrl: '', imageAlt: '', imageCaption: '' })
                          }
                          className="text-[11px] font-medium text-[var(--warning)] hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <input
                      type="text"
                      value={section.imageUrl || ''}
                      onChange={(e) => updateSection(idx, { imageUrl: e.target.value })}
                      placeholder="Image URL (https://...) or upload"
                      className={INPUT_CLASS.replace('mt-1.5 ', '')}
                    />
                    <input
                      type="text"
                      value={section.imageAlt || ''}
                      onChange={(e) => updateSection(idx, { imageAlt: e.target.value })}
                      placeholder="Descriptive image alt text *"
                      className={INPUT_CLASS.replace('mt-1.5 ', '')}
                    />
                    <input
                      type="text"
                      value={section.imageCaption || ''}
                      onChange={(e) => updateSection(idx, { imageCaption: e.target.value })}
                      placeholder="Caption (optional)"
                      className={INPUT_CLASS.replace('mt-1.5 ', '')}
                    />
                  </div>

                  {section.imageUrl && (
                    <div className="mt-3 h-28 w-44 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--bg)]">
                      <ResolvedImg
                        src={section.imageUrl}
                        alt={section.imageAlt || section.heading || 'Section image preview'}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Conclusion */}
          <div className="space-y-3 border-t border-[var(--border)] pt-5">
            <p className="text-sm font-semibold text-[var(--ink)]">Clear Conclusion</p>
            <div>
              <label htmlFor="blog-conclusion-heading" className={LABEL_CLASS}>
                Conclusion Heading (H2)
              </label>
              <input
                id="blog-conclusion-heading"
                type="text"
                value={editing.conclusionHeading}
                onChange={(e) => setEditing({ ...editing, conclusionHeading: e.target.value })}
                placeholder="Key Takeaways & Conclusion"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="blog-conclusion" className={LABEL_CLASS}>
                Conclusion Body
              </label>
              <textarea
                id="blog-conclusion"
                rows={4}
                value={editing.conclusion}
                onChange={(e) => setEditing({ ...editing, conclusion: e.target.value })}
                placeholder="Summarize the key takeaway and give the reader a clear next step..."
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>

        {/* 6. Internal Related Articles & Trustworthy External References */}
        <section className="space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              6. Internal Links &amp; Trustworthy External References
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Link to related articles on your own blog to improve crawl depth, and cite authoritative external documentation or sources.
            </p>
          </div>

          {/* Internal Links */}
          <div>
            <p className={LABEL_CLASS}>
              Internal Links to Related Articles ({editing.relatedSlugs.length} selected)
            </p>
            {otherArticles.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--ink-muted)]">
                Publish a second article to select related internal links here (the blog also auto-suggests related posts by category &amp; tags).
              </p>
            ) : (
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {otherArticles.map((art) => {
                  const checked = editing.relatedSlugs.includes(art.slug);
                  return (
                    <label
                      key={art.slug}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs transition-colors ${
                        checked
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50'
                          : 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRelatedSlug(art.slug)}
                        className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent)]"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--ink)]">{art.title}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                          {art.category} · /blog/{art.slug}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* External References */}
          <div className="space-y-3 border-t border-[var(--border)] pt-5">
            <div className="flex items-center justify-between">
              <p className={LABEL_CLASS}>External Links to Trustworthy References</p>
              <button
                type="button"
                onClick={addReference}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Reference
              </button>
            </div>

            {editing.references.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">
                No external references added yet. Cite official docs, standards, or research papers when appropriate.
              </p>
            ) : (
              <div className="space-y-2.5">
                {editing.references.map((ref, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 sm:grid-cols-[1fr_1.2fr_1fr_auto]"
                  >
                    <input
                      type="text"
                      value={ref.title}
                      onChange={(e) => updateReference(idx, { title: e.target.value })}
                      placeholder="Source Title (e.g. Google Article Schema Docs)"
                      className={INPUT_CLASS.replace('mt-1.5 ', '')}
                    />
                    <input
                      type="url"
                      value={ref.url}
                      onChange={(e) => updateReference(idx, { url: e.target.value })}
                      placeholder="https://developers.google.com/..."
                      className={INPUT_CLASS.replace('mt-1.5 ', '')}
                    />
                    <input
                      type="text"
                      value={ref.note || ''}
                      onChange={(e) => updateReference(idx, { note: e.target.value })}
                      placeholder="Short note (optional)"
                      className={INPUT_CLASS.replace('mt-1.5 ', '')}
                    />
                    <button
                      type="button"
                      onClick={() => removeReference(idx)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--warning)] hover:bg-[var(--surface-subtle)]"
                      title="Remove reference"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || busy}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving
              ? 'Saving...'
              : editing.status === 'published'
                ? 'Publish Article & Update Sitemap'
                : 'Save Draft'}
          </button>
        </div>
      </form>
    );
  }

  // ===========================================================================
  // LIST VIEW
  // ===========================================================================
  const publishedCount = blogPosts.filter((p) => p.status === 'published').length;
  const draftCount = blogPosts.length - publishedCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            Blog &amp; SEO CMS
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
            Blog Articles &amp; Taxonomy
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Publish structured SEO articles with automatic BlogPosting JSON-LD, reusable categories &amp; tags, and auto-updating XML sitemaps.
          </p>
        </div>

        <button
          type="button"
          onClick={startNewArticle}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
        >
          <Plus className="h-4 w-4" />
          New Blog Article
        </button>
      </div>

      {/* Automatic Sitemap & Robots Status Card */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Globe className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">
              Dynamic XML Sitemap &amp; Search Crawler Access Active
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Every time you publish, update, or delete an article, <code className="font-mono">/sitemap.xml</code> automatically updates with the latest URLs and <code className="font-mono">&lt;lastmod&gt;</code> dates. <code className="font-mono">/robots.txt</code> explicitly allows Google to crawl <code className="font-mono">/blog</code>.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <span>/sitemap.xml</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)]"
          >
            <span>/robots.txt</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Reusable Taxonomy Overview */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Active Blog Categories ({categoryStats.filter(([, c]) => c > 0).length} used)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[var(--ink-secondary)]">
            {categoryStats.map(([cat, count]) => (
              <span key={cat}>
                <strong className="font-medium text-[var(--ink)]">{cat}</strong>{' '}
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">({count})</span>
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Active Blog Tags ({tagStats.filter(([, c]) => c > 0).length} used)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-x-2.5 gap-y-1.5 text-xs text-[var(--ink-secondary)]">
            {tagStats.slice(0, 14).map(([tag, count]) => (
              <span key={tag} className="font-mono text-[11px]">
                #{tag}
                {count > 0 ? `(${count})` : ''}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${blogPosts.length})` },
              { id: 'published', label: `Published (${publishedCount})` },
              { id: 'draft', label: `Drafts (${draftCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[var(--accent)] text-white'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={listSearch}
            onChange={(e) => setListSearch(e.target.value)}
            placeholder="Filter by title, keyword, tag..."
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2 pl-9 pr-3 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      {/* Articles List */}
      {filteredList.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <BookText className="mx-auto h-7 w-7 text-[var(--ink-muted)]" />
          <p className="mt-3 text-sm font-medium text-[var(--ink)]">
            No blog articles match this filter
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Create your first SEO-structured article to populate /blog and /sitemap.xml.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {filteredList.map((post) => {
            const readMins = post.readingTimeMinutes || estimateReadingTimeMinutes(post);
            return (
              <div
                key={post.slug}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px]">
                    <span
                      className={
                        post.status === 'published'
                          ? 'font-semibold text-[var(--accent)]'
                          : 'font-semibold text-[var(--warning)]'
                      }
                    >
                      {post.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-secondary)]">{post.category}</span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-muted)]">
                      {formatBlogDate(post.publishedDate)}
                    </span>
                    {post.updatedDate && post.updatedDate !== post.publishedDate && (
                      <>
                        <span className="text-[var(--ink-muted)]">·</span>
                        <span className="text-[var(--ink-muted)]">
                          Updated {formatBlogDate(post.updatedDate)}
                        </span>
                      </>
                    )}
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-muted)]">{readMins} min read</span>
                    {post.featured && (
                      <>
                        <span className="text-[var(--ink-muted)]">·</span>
                        <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                          <Sparkles className="h-3 w-3" />
                          Featured
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="text-base font-semibold text-[var(--ink)]">{post.title}</h3>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-secondary)]">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-muted)]">
                      <Link2 className="h-3 w-3" />
                      /blog/{post.slug}
                    </span>
                    {post.focusKeyword && (
                      <span>
                        Keyword: <strong className="font-medium text-[var(--ink)]">{post.focusKeyword}</strong>
                      </span>
                    )}
                    <span>{post.sections.length} headings</span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditor(post)}
                    className="inline-flex min-h-8 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    Edit
                  </button>

                  {post.status === 'published' && (
                    <Link
                      to={`/blog/${post.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                    >
                      <span>View</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}

                  {confirmDeleteSlug === post.slug ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={saving || busy}
                        onClick={() => handleDelete(post.slug, post.title)}
                        className="inline-flex min-h-8 items-center rounded-lg bg-[var(--warning)] px-2.5 py-1.5 text-xs font-medium text-white"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSlug(null)}
                        className="inline-flex min-h-8 items-center rounded-lg border border-[var(--border)] px-2 py-1.5 text-xs text-[var(--ink-secondary)]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSlug(post.slug)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--warning)] hover:text-[var(--warning)]"
                      title="Delete article"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

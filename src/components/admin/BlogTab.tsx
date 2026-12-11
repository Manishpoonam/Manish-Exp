import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookText,
  CalendarClock,
  CheckCircle2,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleAlert,
  Clock,
  ExternalLink,
  Eye,
  FileCode2,
  Globe,
  HelpCircle,
  History,
  Image as ImageIcon,
  Layers,
  Link2,
  ListChecks,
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
  BLOG_POST_STATUS_LABELS,
  FOCAL_POINT_OBJECT_CLASS,
  STARTER_BLOG_CATEGORIES,
  STARTER_BLOG_TAGS,
  estimateBlogWordCount,
  estimateReadingTimeMinutes,
  formatBlogDate,
  normalizeBlogFocalPoint,
  normalizeBlogRelatedMode,
  normalizeBlogStatus,
  slugifyBlogText,
  slugifyBlogTitleWithoutStopwords,
  type BlogFaqItem,
  type BlogPostStatus,
  type BlogReferenceLink,
  type BlogReferenceRel,
  type BlogRelatedMode,
  type BlogSection,
  type BlogSectionHeadingLevel,
  type BlogTwitterCard,
} from '../../content/blog';
import { isSafeExternalHttpUrl, isSafeHttpOrRelativeUrl } from '../../lib/mediaUtils';
import { ResolvedImg } from '../ResolvedImg';
import {
  INPUT_CLASS,
  LABEL_CLASS,
  createEmptyBlogPost,
  type CropAspectPreset,
} from './adminTypes';
import { BlogFocalPointPicker } from './BlogFocalPointPicker';
import { BlogImageInspector } from './BlogImageInspector';
import { BlogMarkdownToolbar } from './BlogMarkdownToolbar';
import { BlogReaderPreviewModal } from './BlogReaderPreviewModal';
import {
  BlogRevisionHistoryPanel,
  readBlogRevisionSnapshots,
  saveBlogRevisionSnapshot,
  type BlogRevisionSnapshot,
} from './BlogRevisionHistoryPanel';
import { BlogSectionItemCard } from './BlogSectionItemCard';
import { BlogSocialCaptionHelper } from './BlogSocialCaptionHelper';
import { analyzeBlogSeo, type SeoTone } from './blogSeoAnalysis';

function getSeoToneClass(tone: SeoTone): string {
  if (tone === 'good') return 'text-emerald-700 dark:text-emerald-400';
  if (tone === 'warn') return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

const AUTOSAVE_STORAGE_PREFIX = 'tme-admin-blog-autosave:';
const AUTOSAVE_INTERVAL_MS = 10_000;

interface BlogAutosaveDraft {
  editing: LiveBlogPost;
  secondaryKeywordsText: string;
  savedAt: string;
}

function getAutosaveKey(slug: string | null): string {
  return `${AUTOSAVE_STORAGE_PREFIX}${slug || '__new__'}`;
}

function readAutosaveDraft(slug: string | null): BlogAutosaveDraft | null {
  try {
    const raw = localStorage.getItem(getAutosaveKey(slug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BlogAutosaveDraft>;
    if (!parsed || typeof parsed !== 'object' || !parsed.editing || typeof parsed.savedAt !== 'string') {
      return null;
    }
    return {
      editing: parsed.editing,
      secondaryKeywordsText: typeof parsed.secondaryKeywordsText === 'string' ? parsed.secondaryKeywordsText : '',
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

function writeAutosaveDraft(slug: string | null, draft: BlogAutosaveDraft): boolean {
  try {
    localStorage.setItem(getAutosaveKey(slug), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

function clearAutosaveDraft(slug: string | null): void {
  try {
    localStorage.removeItem(getAutosaveKey(slug));
  } catch {
    // Ignore storage access errors
  }
}

function serializeEditorSnapshot(post: LiveBlogPost, secondaryKeywordsText: string): string {
  return JSON.stringify({ post, secondaryKeywordsText });
}

function formatAutosaveTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'just now';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** Ensures every H3 appears beneath a preceding H2 (first heading is always H2). */
function enforceHeadingHierarchy(sections: BlogSection[]): {
  sections: BlogSection[];
  promoted: boolean;
} {
  let seenH2 = false;
  let promoted = false;
  const next = sections.map((sec) => {
    if (sec.headingLevel === 'h2') {
      seenH2 = true;
      return sec;
    }
    if (!seenH2) {
      seenH2 = true;
      promoted = true;
      return { ...sec, headingLevel: 'h2' as BlogSectionHeadingLevel };
    }
    return sec;
  });
  return { sections: next, promoted };
}

function getSaveButtonLabel(status: BlogPostStatus): string {
  switch (status) {
    case 'published':
      return 'Publish & Sync Sitemap';
    case 'scheduled':
      return 'Schedule Article';
    case 'unlisted':
      return 'Save Unlisted Article';
    case 'archived':
      return 'Archive Article';
    case 'draft':
    default:
      return 'Save Draft';
  }
}

function formatScheduledDateTime(raw?: string): string {
  if (!raw?.trim()) return '';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw.replace('T', ' ');
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getStatusToneClass(status: BlogPostStatus): string {
  switch (status) {
    case 'published':
      return 'font-semibold text-[var(--accent)]';
    case 'scheduled':
      return 'font-semibold text-[var(--accent)]';
    case 'unlisted':
      return 'font-semibold text-[var(--ink-secondary)]';
    case 'archived':
      return 'font-semibold text-[var(--ink-muted)]';
    case 'draft':
    default:
      return 'font-semibold text-[var(--warning)]';
  }
}

interface BlogTabProps {
  busy: boolean;
  blogPosts: LiveBlogPost[];
  defaultAuthor?: string;
  authorPortraitUrl?: string;
  defaultAuthorBio?: string;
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
  authorPortraitUrl,
  defaultAuthorBio,
  onUpsertBlogPost,
  onDeleteBlogPost,
  onUploadImage,
  onNotify,
}: BlogTabProps) {
  const [editing, setEditing] = useState<LiveBlogPost | null>(null);
  const [secondaryKeywordsText, setSecondaryKeywordsText] = useState('');
  const [newTagInput, setNewTagInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | BlogPostStatus>('all');
  const [listSearch, setListSearch] = useState('');
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);

  // Phase 1 editor workflow state
  const [originalSlug, setOriginalSlug] = useState<string | null>(null);
  const [originalStatus, setOriginalStatus] = useState<BlogPostStatus | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [confirmPublishedSlugChange, setConfirmPublishedSlugChange] = useState(false);
  const [pendingFeaturedReplace, setPendingFeaturedReplace] = useState<LiveBlogPost | null>(null);
  const [replaceFeaturedSlug, setReplaceFeaturedSlug] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [pendingAutosave, setPendingAutosave] = useState<BlogAutosaveDraft | null>(null);
  const [lastAutosavedAt, setLastAutosavedAt] = useState<string | null>(null);
  const [autosaveTick, setAutosaveTick] = useState(0);

  // Phase 2 writing experience state
  const [collapsedSectionIds, setCollapsedSectionIds] = useState<Record<string, boolean>>({});
  const [draggedSectionIdx, setDraggedSectionIdx] = useState<number | null>(null);
  const [dropTargetIdx, setDropTargetIdx] = useState<number | null>(null);

  // Phase 3 featured image natural dimension inspection
  const [featuredImgDims, setFeaturedImgDims] = useState<{ width: number; height: number } | null>(
    null
  );

  // Phase 4 local revision history snapshots
  const [revisions, setRevisions] = useState<BlogRevisionSnapshot[]>([]);

  const introTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const conclusionTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const initialSnapshotRef = useRef<string>('');
  const latestDraftRef = useRef<{
    editing: LiveBlogPost | null;
    secondaryKeywordsText: string;
    originalSlug: string | null;
    isDirty: boolean;
  }>({
    editing: null,
    secondaryKeywordsText: '',
    originalSlug: null,
    isDirty: false,
  });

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

  // Existing series names collected across all posts for quick reuse
  const existingSeriesNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of blogPosts) {
      const name = (post.seriesName || '').trim();
      if (name) {
        counts.set(name, (counts.get(name) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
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

  const isDirty = useMemo(() => {
    if (!editing) return false;
    return serializeEditorSnapshot(editing, secondaryKeywordsText) !== initialSnapshotRef.current;
  }, [editing, secondaryKeywordsText]);

  latestDraftRef.current = {
    editing,
    secondaryKeywordsText,
    originalSlug,
    isDirty,
  };

  // Automatic local draft autosave every 10 seconds while editing with unsaved changes
  useEffect(() => {
    if (!editing) return;
    const timer = window.setInterval(() => {
      const current = latestDraftRef.current;
      if (!current.editing || !current.isDirty) return;
      const savedAt = new Date().toISOString();
      const ok = writeAutosaveDraft(current.originalSlug, {
        editing: current.editing,
        secondaryKeywordsText: current.secondaryKeywordsText,
        savedAt,
      });
      if (ok) {
        setLastAutosavedAt(savedAt);
        setAutosaveTick((t) => t + 1);
      }
    }, AUTOSAVE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [Boolean(editing)]);

  // Browser navigation guard when unsaved changes exist
  useEffect(() => {
    if (!editing || !isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [editing, isDirty]);

  const closeEditorImmediately = useCallback((clearLocalDraft = false) => {
    if (clearLocalDraft) {
      clearAutosaveDraft(latestDraftRef.current.originalSlug);
      setAutosaveTick((t) => t + 1);
    }
    setEditing(null);
    setOriginalSlug(null);
    setOriginalStatus(null);
    setSlugManuallyEdited(false);
    setConfirmPublishedSlugChange(false);
    setPendingFeaturedReplace(null);
    setReplaceFeaturedSlug(null);
    setPreviewOpen(false);
    setConfirmDiscardOpen(false);
    setPendingAutosave(null);
    setLastAutosavedAt(null);
    setCollapsedSectionIds({});
    setDraggedSectionIdx(null);
    setDropTargetIdx(null);
    setFeaturedImgDims(null);
    setRevisions([]);
  }, []);

  const requestCloseEditor = useCallback(() => {
    if (!isDirty) {
      closeEditorImmediately(false);
      return;
    }
    setConfirmDiscardOpen(true);
  }, [isDirty, closeEditorImmediately]);

  const openEditor = (post: LiveBlogPost, isNew = false) => {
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

    const normalizedStatus = normalizeBlogStatus(post.status);
    const normalized: LiveBlogPost = {
      ...post,
      status: normalizedStatus,
      cardExcerpt: post.cardExcerpt || '',
      scheduledAt: post.scheduledAt || '',
      showToc: post.showToc !== false,
      keyTakeaways: [...(post.keyTakeaways || [])],
      canonicalUrl: post.canonicalUrl || '',
      noindex: Boolean(post.noindex),
      ogTitle: post.ogTitle || '',
      ogDescription: post.ogDescription || '',
      ogImageUrl: post.ogImageUrl || '',
      twitterCard: post.twitterCard === 'summary' ? 'summary' : 'summary_large_image',
      featuredImageCredit: post.featuredImageCredit || '',
      featuredImageLicense: post.featuredImageLicense || '',
      featuredImageFocalPoint: normalizeBlogFocalPoint(post.featuredImageFocalPoint),
      faqs: (post.faqs || []).map((f) => ({ ...f })),
      seriesName: post.seriesName || '',
      seriesPart: post.seriesPart,
      relatedMode: normalizeBlogRelatedMode(post.relatedMode),
      sections,
      tags: [...(post.tags || [])],
      relatedSlugs: [...(post.relatedSlugs || [])],
      references: (post.references || []).map((r) => ({ ...r })),
    };
    const nextSecondaryKeywords = (post.secondaryKeywords || []).join(', ');
    const targetOriginalSlug = isNew ? null : post.slug;

    initialSnapshotRef.current = serializeEditorSnapshot(normalized, nextSecondaryKeywords);
    setEditing(normalized);
    setSecondaryKeywordsText(nextSecondaryKeywords);
    setNewTagInput('');
    setOriginalSlug(targetOriginalSlug);
    setOriginalStatus(isNew ? null : normalizedStatus);
    setSlugManuallyEdited(!isNew && Boolean(post.slug));
    setConfirmPublishedSlugChange(false);
    setPendingFeaturedReplace(null);
    setReplaceFeaturedSlug(null);
    setPreviewOpen(false);
    setConfirmDiscardOpen(false);
    setLastAutosavedAt(null);
    setCollapsedSectionIds({});
    setDraggedSectionIdx(null);
    setDropTargetIdx(null);
    setFeaturedImgDims(null);
    setRevisions(readBlogRevisionSnapshots(targetOriginalSlug));

    const savedLocal = readAutosaveDraft(targetOriginalSlug);
    if (
      savedLocal &&
      serializeEditorSnapshot(savedLocal.editing, savedLocal.secondaryKeywordsText) !==
        initialSnapshotRef.current
    ) {
      setPendingAutosave(savedLocal);
    } else {
      setPendingAutosave(null);
    }
  };

  const startNewArticle = () => {
    openEditor(createEmptyBlogPost(defaultAuthor || 'Manish Kumar Kashyap'), true);
  };

  const handleRestoreAutosave = () => {
    if (!pendingAutosave) return;
    setEditing(pendingAutosave.editing);
    setSecondaryKeywordsText(pendingAutosave.secondaryKeywordsText);
    setLastAutosavedAt(pendingAutosave.savedAt);
    setPendingAutosave(null);
    onNotify('ok', `Restored local autosave from ${formatAutosaveTime(pendingAutosave.savedAt)}.`);
  };

  const handleDiscardAutosave = () => {
    clearAutosaveDraft(originalSlug);
    setPendingAutosave(null);
    setLastAutosavedAt(null);
    setAutosaveTick((t) => t + 1);
  };

  const handleTitleChange = (nextTitle: string) => {
    setEditing((prev) => {
      if (!prev) return prev;
      if (!originalSlug && !slugManuallyEdited) {
        return {
          ...prev,
          title: nextTitle,
          slug: slugifyBlogTitleWithoutStopwords(nextTitle),
        };
      }
      return { ...prev, title: nextTitle };
    });
  };

  const handleSlugChange = (rawSlug: string) => {
    const cleaned = slugifyBlogText(rawSlug);
    setSlugManuallyEdited(true);
    setConfirmPublishedSlugChange(false);
    setEditing((prev) => (prev ? { ...prev, slug: cleaned } : prev));
  };

  const handleGenerateSlugFromTitle = () => {
    if (!editing) return;
    const generated = slugifyBlogTitleWithoutStopwords(editing.title);
    if (!generated) return;
    setConfirmPublishedSlugChange(false);
    if (!originalSlug) {
      setSlugManuallyEdited(false);
    }
    setEditing({ ...editing, slug: generated });
  };

  const handleFeaturedToggle = (checked: boolean) => {
    if (!editing) return;
    if (!checked) {
      setEditing({ ...editing, featured: false });
      setPendingFeaturedReplace(null);
      setReplaceFeaturedSlug(null);
      return;
    }

    const otherFeatured = blogPosts.find(
      (p) => p.featured && p.slug !== originalSlug && p.slug !== editing.slug
    );
    if (otherFeatured && replaceFeaturedSlug !== otherFeatured.slug) {
      setPendingFeaturedReplace(otherFeatured);
      return;
    }

    setEditing({ ...editing, featured: true });
  };

  const confirmReplaceFeaturedLead = () => {
    if (!editing || !pendingFeaturedReplace) return;
    setReplaceFeaturedSlug(pendingFeaturedReplace.slug);
    setPendingFeaturedReplace(null);
    setEditing({ ...editing, featured: true });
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

  const handleOgImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    const safeSlug = slugifyBlogText(editing.slug || editing.title || 'blog-og') || 'blog-og';
    const refUrl = await onUploadImage(file, `blog-og-${safeSlug}`, 'cover');
    if (refUrl) {
      setEditing((prev) => (prev ? { ...prev, ogImageUrl: refUrl } : prev));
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
    const hasPrecedingH2 = editing.sections.some((s) => s.headingLevel === 'h2');
    const safeLevel: BlogSectionHeadingLevel = level === 'h3' && hasPrecedingH2 ? 'h3' : 'h2';
    const nextSection: BlogSection = {
      id: `section-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      headingLevel: safeLevel,
      heading: '',
      body: '',
      imageUrl: '',
      imageAlt: '',
      imageCaption: '',
    };
    const { sections } = enforceHeadingHierarchy([...editing.sections, nextSection]);
    setEditing({ ...editing, sections });
  };

  const updateSection = (idx: number, patch: Partial<BlogSection>) => {
    if (!editing) return;
    const raw = editing.sections.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    const { sections } = enforceHeadingHierarchy(raw);
    setEditing({ ...editing, sections });
  };

  const moveSection = (idx: number, direction: -1 | 1) => {
    if (!editing) return;
    const target = idx + direction;
    if (target < 0 || target >= editing.sections.length) return;
    const copy = [...editing.sections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    const { sections, promoted } = enforceHeadingHierarchy(copy);
    setEditing({ ...editing, sections });
    if (promoted) {
      onNotify('ok', 'Promoted top H3 heading to H2 to preserve valid heading hierarchy.');
    }
  };

  const reorderSection = (fromIdx: number, toIdx: number) => {
    if (!editing) return;
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    if (fromIdx >= editing.sections.length || toIdx >= editing.sections.length) return;
    const copy = [...editing.sections];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    const { sections, promoted } = enforceHeadingHierarchy(copy);
    setEditing({ ...editing, sections });
    if (promoted) {
      onNotify('ok', 'Promoted top H3 heading to H2 to preserve valid heading hierarchy.');
    }
  };

  const duplicateSection = (idx: number) => {
    if (!editing) return;
    if (editing.sections.length >= 25) {
      onNotify('err', 'Maximum 25 structured sections per article.');
      return;
    }
    const source = editing.sections[idx];
    if (!source) return;
    const clone: BlogSection = {
      ...source,
      id: `section-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      heading: source.heading.trim() ? `${source.heading.trim()} (Copy)` : '',
    };
    const copy = [...editing.sections];
    copy.splice(idx + 1, 0, clone);
    const { sections } = enforceHeadingHierarchy(copy);
    setEditing({ ...editing, sections });
  };

  const removeSection = (idx: number) => {
    if (!editing) return;
    if (editing.sections.length <= 1) {
      onNotify('err', 'Keep at least one H2/H3 section in your article.');
      return;
    }
    const removed = editing.sections[idx];
    const remaining = editing.sections.filter((_, i) => i !== idx);
    const { sections, promoted } = enforceHeadingHierarchy(remaining);
    setEditing({ ...editing, sections });
    if (removed) {
      setCollapsedSectionIds((prev) => {
        if (!(removed.id in prev)) return prev;
        const next = { ...prev };
        delete next[removed.id];
        return next;
      });
    }
    if (promoted) {
      onNotify('ok', 'Promoted top H3 heading to H2 to preserve valid heading hierarchy.');
    }
  };

  const toggleSectionCollapsed = (sectionId: string) => {
    setCollapsedSectionIds((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const setAllSectionsCollapsed = (collapsed: boolean) => {
    if (!editing) return;
    if (!collapsed) {
      setCollapsedSectionIds({});
      return;
    }
    const next: Record<string, boolean> = {};
    for (const sec of editing.sections) {
      next[sec.id] = true;
    }
    setCollapsedSectionIds(next);
  };

  const addTakeaway = () => {
    if (!editing) return;
    const list = editing.keyTakeaways || [];
    if (list.length >= 8) {
      onNotify('err', 'Keep Key Takeaways concise — maximum 8 bullet points.');
      return;
    }
    setEditing({ ...editing, keyTakeaways: [...list, ''] });
  };

  const updateTakeaway = (idx: number, value: string) => {
    if (!editing) return;
    const list = [...(editing.keyTakeaways || [])];
    list[idx] = value;
    setEditing({ ...editing, keyTakeaways: list });
  };

  const moveTakeaway = (idx: number, dir: -1 | 1) => {
    if (!editing) return;
    const list = [...(editing.keyTakeaways || [])];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    setEditing({ ...editing, keyTakeaways: list });
  };

  const removeTakeaway = (idx: number) => {
    if (!editing) return;
    const list = (editing.keyTakeaways || []).filter((_, i) => i !== idx);
    setEditing({ ...editing, keyTakeaways: list });
  };

  const addReference = () => {
    if (!editing) return;
    if (editing.references.length >= 12) {
      onNotify('err', 'Maximum 12 external references per article.');
      return;
    }
    setEditing({
      ...editing,
      references: [...editing.references, { title: '', url: '', note: '', rel: 'default', newTab: true }],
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

  const addFaq = () => {
    if (!editing) return;
    const list = editing.faqs || [];
    if (list.length >= 12) {
      onNotify('err', 'Maximum 12 FAQ items per article.');
      return;
    }
    setEditing({
      ...editing,
      faqs: [...list, { question: '', answer: '' }],
    });
  };

  const updateFaq = (idx: number, patch: Partial<BlogFaqItem>) => {
    if (!editing) return;
    const list = (editing.faqs || []).map((item, i) => (i === idx ? { ...item, ...patch } : item));
    setEditing({ ...editing, faqs: list });
  };

  const moveFaq = (idx: number, dir: -1 | 1) => {
    if (!editing) return;
    const list = [...(editing.faqs || [])];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    setEditing({ ...editing, faqs: list });
  };

  const removeFaq = (idx: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      faqs: (editing.faqs || []).filter((_, i) => i !== idx),
    });
  };

  const handleRestoreRevisionSnapshot = (snapshot: BlogRevisionSnapshot) => {
    const restored = snapshot.post;
    setEditing({
      ...restored,
      status: normalizeBlogStatus(restored.status),
      featuredImageFocalPoint: normalizeBlogFocalPoint(restored.featuredImageFocalPoint),
      relatedMode: normalizeBlogRelatedMode(restored.relatedMode),
      faqs: (restored.faqs || []).map((f) => ({ ...f })),
      keyTakeaways: [...(restored.keyTakeaways || [])],
      tags: [...(restored.tags || [])],
      relatedSlugs: [...(restored.relatedSlugs || [])],
      references: (restored.references || []).map((r) => ({ ...r })),
      sections: (restored.sections || []).map((s) => ({ ...s })),
    });
    setSecondaryKeywordsText((restored.secondaryKeywords || []).join(', '));
    onNotify('ok', `Restored snapshot "${snapshot.label}". Review and save when ready.`);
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
    const cleanSlug =
      slugifyBlogText(editing.slug) || slugifyBlogTitleWithoutStopwords(cleanTitle);
    if (!cleanTitle) {
      onNotify('err', 'Blog title (H1) is required.');
      return;
    }
    if (!cleanSlug || cleanSlug.length < 2) {
      onNotify('err', 'Please provide a valid URL slug (letters, numbers, and hyphens).');
      return;
    }

    const colliding = blogPosts.find((p) => p.slug === cleanSlug && p.slug !== originalSlug);
    if (colliding) {
      onNotify(
        'err',
        `Slug "/blog/${cleanSlug}" is already used by "${colliding.title}". Choose a unique slug.`
      );
      return;
    }

    const publishedSlugChanged =
      originalStatus === 'published' && Boolean(originalSlug) && originalSlug !== cleanSlug;
    if (publishedSlugChanged && !confirmPublishedSlugChange) {
      onNotify(
        'err',
        'Please confirm the published URL change warning before saving with a new slug.'
      );
      return;
    }

    const cleanCategory = editing.category.trim();
    if (!cleanCategory) {
      onNotify('err', 'Please choose or enter a blog category.');
      return;
    }

    const cleanScheduledAt = (editing.scheduledAt || '').trim();
    if (editing.status === 'scheduled' && !cleanScheduledAt) {
      onNotify('err', 'Please choose a scheduled publish date and time.');
      return;
    }

    const cleanCardExcerpt = (editing.cardExcerpt || '').trim();
    if (cleanCardExcerpt.length > 160) {
      onNotify('err', 'Card excerpt must be 160 characters or fewer.');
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
    const cleanCanonicalUrl = (editing.canonicalUrl || '').trim();
    if (cleanCanonicalUrl && !isSafeExternalHttpUrl(cleanCanonicalUrl)) {
      onNotify('err', 'Canonical URL override must start with https:// or http://.');
      return;
    }
    const cleanOgImageUrl = (editing.ogImageUrl || '').trim();
    if (cleanOgImageUrl && !isSafeHttpOrRelativeUrl(cleanOgImageUrl)) {
      onNotify('err', 'Custom OG share image must be a valid https:// URL or uploaded photo.');
      return;
    }

    const rawCleanedSections: BlogSection[] = [];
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
      rawCleanedSections.push({
        id: sectionId,
        headingLevel: s.headingLevel === 'h3' ? 'h3' : 'h2',
        heading,
        body,
        imageUrl: imgUrl,
        imageAlt: (s.imageAlt || '').trim(),
        imageCaption: (s.imageCaption || '').trim(),
      });
    }

    if (rawCleanedSections.length === 0) {
      onNotify('err', 'Add at least one H2 or H3 section with content.');
      return;
    }

    const cleanedSections = enforceHeadingHierarchy(rawCleanedSections).sections;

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
        ...(ref.rel === 'nofollow' || ref.rel === 'sponsored' ? { rel: ref.rel } : {}),
        ...(ref.newTab === false ? { newTab: false } : {}),
      });
    }

    const cleanedFaqs: BlogFaqItem[] = [];
    for (let i = 0; i < (editing.faqs || []).length; i++) {
      const faq = editing.faqs![i];
      const question = (faq.question || '').trim().slice(0, 220);
      const answer = (faq.answer || '').trim().slice(0, 1000);
      if (!question && !answer) continue;
      if (!question || !answer) {
        onNotify('err', `FAQ item #${i + 1} needs both a question and an answer.`);
        return;
      }
      cleanedFaqs.push({ question, answer });
    }

    const secondaryKeywords = secondaryKeywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 12);

    const cleanedTakeaways = (editing.keyTakeaways || [])
      .map((item) => item.trim().slice(0, 240))
      .filter(Boolean)
      .slice(0, 8);

    const todayIso = new Date().toISOString().slice(0, 10);
    const publishedDate = (editing.publishedDate || todayIso).trim();
    const updatedDate = (editing.updatedDate || todayIso).trim();
    const cleanSeriesName = (editing.seriesName || '').trim().slice(0, 120);
    const cleanSeriesPart =
      cleanSeriesName &&
      typeof editing.seriesPart === 'number' &&
      Number.isFinite(editing.seriesPart) &&
      editing.seriesPart >= 1
        ? Math.min(99, Math.round(editing.seriesPart))
        : undefined;

    const payload: LiveBlogPost = {
      ...editing,
      slug: cleanSlug,
      title: cleanTitle,
      seoTitle: (editing.seoTitle || cleanTitle).trim(),
      metaDescription: (editing.metaDescription || cleanIntro.slice(0, 155)).trim(),
      cardExcerpt: cleanCardExcerpt,
      scheduledAt: editing.status === 'scheduled' ? cleanScheduledAt.slice(0, 40) : '',
      showToc: editing.showToc !== false,
      keyTakeaways: cleanedTakeaways,
      canonicalUrl: cleanCanonicalUrl.slice(0, 500),
      noindex: Boolean(editing.noindex),
      ogTitle: (editing.ogTitle || '').trim().slice(0, 160),
      ogDescription: (editing.ogDescription || '').trim().slice(0, 320),
      ogImageUrl: cleanOgImageUrl.slice(0, 1000),
      twitterCard: editing.twitterCard === 'summary' ? 'summary' : 'summary_large_image',
      focusKeyword: (editing.focusKeyword || '').trim(),
      secondaryKeywords,
      featuredImageUrl: cleanFeaturedImg,
      featuredImageAlt: (editing.featuredImageAlt || '').trim(),
      featuredImageCaption: (editing.featuredImageCaption || '').trim(),
      featuredImageCredit: (editing.featuredImageCredit || '').trim().slice(0, 200),
      featuredImageLicense: (editing.featuredImageLicense || '').trim().slice(0, 120),
      featuredImageFocalPoint: normalizeBlogFocalPoint(editing.featuredImageFocalPoint),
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
      relatedMode: normalizeBlogRelatedMode(editing.relatedMode),
      references: cleanedRefs,
      faqs: cleanedFaqs.slice(0, 12),
      seriesName: cleanSeriesName,
      seriesPart: cleanSeriesPart,
    };

    payload.readingTimeMinutes = estimateReadingTimeMinutes(payload);

    setSaving(true);
    try {
      // If replacing an existing Featured Lead, un-feature the previous article first
      if (payload.featured && replaceFeaturedSlug && replaceFeaturedSlug !== payload.slug) {
        const previousLead = blogPosts.find((p) => p.slug === replaceFeaturedSlug);
        if (previousLead && previousLead.featured) {
          await onUpsertBlogPost({ ...previousLead, featured: false });
        }
      }

      await onUpsertBlogPost(payload);

      // If an existing article was renamed to a new slug, remove the old document cleanly
      if (originalSlug && originalSlug !== payload.slug) {
        await onDeleteBlogPost(originalSlug);
      }

      // Capture a local revision snapshot for easy rollback
      saveBlogRevisionSnapshot(
        payload.slug,
        payload,
        payload.status === 'published' ? 'Published save' : `Saved (${BLOG_POST_STATUS_LABELS[payload.status]})`
      );

      clearAutosaveDraft(originalSlug);
      clearAutosaveDraft(payload.slug);
      setAutosaveTick((t) => t + 1);

      const savedMessage =
        payload.status === 'published'
          ? `Published "${payload.title}" — live on /blog/${payload.slug} and synced to /sitemap.xml.`
          : payload.status === 'scheduled'
            ? `Scheduled "${payload.title}" for ${formatScheduledDateTime(payload.scheduledAt)}.`
            : payload.status === 'unlisted'
              ? `Saved "${payload.title}" as Unlisted — accessible via direct link /blog/${payload.slug}.`
              : payload.status === 'archived'
                ? `Archived "${payload.title}" (hidden from public /blog).`
                : `Saved draft "${payload.title}" to Firestore.`;

      onNotify('ok', savedMessage);
      closeEditorImmediately(false);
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
      clearAutosaveDraft(slug);
      setAutosaveTick((t) => t + 1);
      setConfirmDeleteSlug(null);
      if (editing?.slug === slug || originalSlug === slug) {
        closeEditorImmediately(false);
      }
      onNotify('ok', `Deleted "${title}" and refreshed /sitemap.xml.`);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to delete blog article.');
    } finally {
      setSaving(false);
    }
  };

  const editorWordCount = useMemo(
    () => (editing ? estimateBlogWordCount(editing) : 0),
    [editing]
  );
  const editorReadMinutes = useMemo(
    () => (editing ? estimateReadingTimeMinutes(editing) : 1),
    [editing]
  );

  // Reset measured dimensions whenever the featured image URL changes
  useEffect(() => {
    setFeaturedImgDims(null);
  }, [editing?.featuredImageUrl]);

  // Phase 3: Smarter keyword-aware On-Page SEO Analysis
  const seoAnalysis = useMemo(
    () => (editing ? analyzeBlogSeo(editing, editorWordCount) : null),
    [editing, editorWordCount]
  );

  // ===========================================================================
  // EDITOR VIEW
  // ===========================================================================
  if (editing) {
    const resolvedPreviewTitle = (editing.seoTitle || editing.title || 'Untitled Blog Article').trim();
    const normalizedSlug = slugifyBlogText(editing.slug);
    const resolvedPreviewSlug =
      normalizedSlug ||
      slugifyBlogTitleWithoutStopwords(editing.title) ||
      'your-article-slug';
    const resolvedPreviewDesc = (
      editing.metaDescription ||
      editing.introduction ||
      'Write a concise meta description (120–160 characters) so search engines display a compelling summary.'
    )
      .trim()
      .slice(0, 165);

    const collidingPost = normalizedSlug
      ? blogPosts.find((p) => p.slug === normalizedSlug && p.slug !== originalSlug)
      : undefined;

    const isPublishedSlugChange =
      originalStatus === 'published' &&
      Boolean(originalSlug) &&
      Boolean(normalizedSlug) &&
      normalizedSlug !== originalSlug;

    const replacedLeadPost = replaceFeaturedSlug
      ? blogPosts.find((p) => p.slug === replaceFeaturedSlug)
      : undefined;

    const saveDisabled =
      saving ||
      busy ||
      Boolean(collidingPost) ||
      (isPublishedSlugChange && !confirmPublishedSlugChange);

    const otherArticles = blogPosts.filter((p) => p.slug !== editing.slug && p.slug !== originalSlug);

    return (
      <>
        <form onSubmit={handleSave} className="space-y-8 pb-6">
          {/* Editor Header */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] tabular-nums text-[var(--ink-muted)]">
                Blog &amp; SEO Editor · {editorWordCount.toLocaleString()} words · {editorReadMinutes} min read
              </p>
              <h2 className="mt-1 truncate text-xl font-semibold tracking-tight text-[var(--ink)]">
                {editing.title.trim() || 'New Blog Article'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                Preview as reader
              </button>
              <button
                type="button"
                onClick={requestCloseEditor}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveDisabled}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : getSaveButtonLabel(editing.status)}
              </button>
            </div>
          </div>

          {/* Recovered Local Autosave Banner */}
          {pendingAutosave && (
            <div
              role="status"
              className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-2.5">
                <History className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    Unsaved local autosave found ({formatAutosaveTime(pendingAutosave.savedAt)})
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    Restore your locally saved edits from this browser or discard them to continue from the Firestore version.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestoreAutosave}
                  className="inline-flex min-h-8 items-center rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                >
                  Restore draft
                </button>
                <button
                  type="button"
                  onClick={handleDiscardAutosave}
                  className="inline-flex min-h-8 items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          {/* Unsaved Changes Exit Confirmation Banner */}
          {confirmDiscardOpen && (
            <div
              role="alertdialog"
              aria-label="Discard unsaved changes"
              className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--warning)]/50 bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    You have unsaved changes
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    Leaving now will discard your un-synced edits and clear the local autosave for this article.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDiscardOpen(false)}
                  className="inline-flex min-h-8 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  Keep editing
                </button>
                <button
                  type="button"
                  onClick={() => closeEditorImmediately(true)}
                  className="inline-flex min-h-8 items-center rounded-lg bg-[var(--warning)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                >
                  Discard &amp; exit
                </button>
              </div>
            </div>
          )}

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
                  onChange={(e) => handleTitleChange(e.target.value)}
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
                    onClick={handleGenerateSlugFromTitle}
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
                  onChange={(e) => handleSlugChange(e.target.value)}
                  placeholder="seo-ready-personal-blog"
                  aria-invalid={Boolean(collidingPost)}
                  className={`${INPUT_CLASS} font-mono text-xs ${
                    collidingPost ? 'border-[var(--warning)] focus:border-[var(--warning)]' : ''
                  }`}
                />
                {collidingPost ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--warning)]">
                    <CircleAlert className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Already used by &ldquo;{collidingPost.title}&rdquo;. Pick a unique slug.
                    </span>
                  </p>
                ) : normalizedSlug.length >= 2 ? (
                  <p className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent)]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Available · /blog/{normalizedSlug}</span>
                  </p>
                ) : (
                  <p className="mt-1.5 font-mono text-[11px] text-[var(--ink-muted)]">
                    Auto-generates without stopwords · /blog/{resolvedPreviewSlug}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="blog-status" className={LABEL_CLASS}>
                    Publishing Status
                  </label>
                  <select
                    id="blog-status"
                    value={editing.status}
                    onChange={(e) => {
                      const nextStatus = normalizeBlogStatus(e.target.value);
                      setEditing({
                        ...editing,
                        status: nextStatus,
                        scheduledAt:
                          nextStatus === 'scheduled'
                            ? editing.scheduledAt || `${editing.publishedDate || new Date().toISOString().slice(0, 10)}T09:00`
                            : editing.scheduledAt,
                      });
                    }}
                    className={INPUT_CLASS}
                  >
                    <option value="published">Published (Live + Sitemap)</option>
                    <option value="draft">Draft (Admin Only)</option>
                    <option value="scheduled">Scheduled (Date &amp; Time)</option>
                    <option value="unlisted">Unlisted (Direct Link Only)</option>
                    <option value="archived">Archived (Hidden)</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
                    <input
                      type="checkbox"
                      checked={editing.featured}
                      onChange={(e) => handleFeaturedToggle(e.target.checked)}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    <span>Featured Lead Article</span>
                  </label>
                  {editing.featured && replacedLeadPost && (
                    <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                      Will replace &ldquo;{replacedLeadPost.title}&rdquo; on save.
                    </p>
                  )}
                </div>
              </div>

              {editing.status === 'scheduled' && (
                <div className="md:col-span-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] p-3.5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5 text-xs">
                      <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <div>
                        <label htmlFor="blog-scheduled-at" className="font-semibold text-[var(--ink)]">
                          Scheduled Publish Date &amp; Time *
                        </label>
                        <p className="mt-0.5 text-[var(--ink-secondary)]">
                          Stored as a scheduled article (hidden from public /blog until published).
                        </p>
                      </div>
                    </div>
                    <input
                      id="blog-scheduled-at"
                      type="datetime-local"
                      required
                      value={editing.scheduledAt || ''}
                      onChange={(e) => setEditing({ ...editing, scheduledAt: e.target.value })}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none sm:w-auto"
                    />
                  </div>
                </div>
              )}

              {editing.status === 'unlisted' && (
                <div className="md:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
                  Unlisted articles are reachable by anyone with the direct URL{' '}
                  <code className="font-mono text-[var(--ink)]">/blog/{resolvedPreviewSlug}</code>,
                  excluded from <code className="font-mono">/blog</code> and{' '}
                  <code className="font-mono">/sitemap.xml</code>, and tagged{' '}
                  <code className="font-mono">noindex</code>.
                </div>
              )}

              {/* Published Slug Change Confirmation Guard */}
              {isPublishedSlugChange && (
                <div className="md:col-span-2 rounded-lg border border-[var(--warning)]/50 bg-[var(--bg)] p-3.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
                    <div className="space-y-2 text-xs">
                      <p className="font-semibold text-[var(--ink)]">
                        Changing the URL of a published article
                      </p>
                      <p className="text-[var(--ink-secondary)]">
                        Moving <code className="font-mono">/blog/{originalSlug}</code> to{' '}
                        <code className="font-mono">/blog/{normalizedSlug}</code> will break existing
                        external links, bookmarks, and indexed search URLs.
                      </p>
                      <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[var(--ink)]">
                        <input
                          type="checkbox"
                          checked={confirmPublishedSlugChange}
                          onChange={(e) => setConfirmPublishedSlugChange(e.target.checked)}
                          className="h-3.5 w-3.5 accent-[var(--accent)]"
                        />
                        <span>I understand — update this published URL</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Single Featured Lead Replacement Prompt */}
              {pendingFeaturedReplace && (
                <div className="md:col-span-2 flex flex-col justify-between gap-3 rounded-lg border border-[var(--accent)]/40 bg-[var(--bg)] p-3.5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-2.5 text-xs">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <p className="font-semibold text-[var(--ink)]">
                        Replace current Featured Lead?
                      </p>
                      <p className="mt-0.5 text-[var(--ink-secondary)]">
                        &ldquo;{pendingFeaturedReplace.title}&rdquo; is currently the Featured Lead. Only one article can be featured at a time.
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={confirmReplaceFeaturedLead}
                      className="inline-flex min-h-8 items-center rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                    >
                      Replace &amp; feature this
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingFeaturedReplace(null)}
                      className="inline-flex min-h-8 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                    >
                      Keep current
                    </button>
                  </div>
                </div>
              )}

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
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                Person JSON-LD author metadata automatically inherits your verified Site Settings profile (role, portrait &amp; social links) when Author matches {defaultAuthor || 'the site owner'}.
              </p>
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="blog-card-excerpt" className={LABEL_CLASS}>
                  Card Excerpt (Optional · Shown on /blog cards)
                </label>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    (editing.cardExcerpt || '').length > 150
                      ? 'font-semibold text-[var(--warning)]'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {(editing.cardExcerpt || '').length} / 160
                </span>
              </div>
              <textarea
                id="blog-card-excerpt"
                rows={2}
                maxLength={160}
                value={editing.cardExcerpt || ''}
                onChange={(e) =>
                  setEditing({ ...editing, cardExcerpt: e.target.value.slice(0, 160) })
                }
                placeholder="Punchy 1–2 sentence hook for blog listing cards. Leave blank to fall back to Meta Description or Introduction..."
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
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="blog-seo-title" className={LABEL_CLASS}>
                  SEO Title
                </label>
                {seoAnalysis && (
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[11px] font-medium tabular-nums ${getSeoToneClass(
                      seoAnalysis.seoTitle.tone
                    )}`}
                  >
                    {seoAnalysis.seoTitle.tone === 'good' ? (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    ) : seoAnalysis.seoTitle.tone === 'warn' ? (
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <CircleAlert className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>
                      {seoAnalysis.seoTitle.length} / 60 · {seoAnalysis.seoTitle.badge}
                    </span>
                  </span>
                )}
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
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="blog-meta-desc" className={LABEL_CLASS}>
                  Meta Description &amp; Search Summary
                </label>
                {seoAnalysis && (
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[11px] font-medium tabular-nums ${getSeoToneClass(
                      seoAnalysis.metaDescription.tone
                    )}`}
                  >
                    {seoAnalysis.metaDescription.tone === 'good' ? (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    ) : seoAnalysis.metaDescription.tone === 'warn' ? (
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <CircleAlert className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>
                      {seoAnalysis.metaDescription.length} / 160 · {seoAnalysis.metaDescription.badge}
                    </span>
                  </span>
                )}
              </div>
              <textarea
                id="blog-meta-desc"
                rows={2}
                value={editing.metaDescription}
                onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })}
                placeholder="Concise 120–160 character summary for Google Search & social sharing (falls back to introduction if left blank)..."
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

            {/* Focus Keyword Placement Telemetry Strip */}
            {seoAnalysis && (
              <div className="md:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    Focus Keyword Placement
                  </p>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
                    {seoAnalysis.focusKeyword
                      ? `${seoAnalysis.keywordHits} / 5 signals matched`
                      : 'Enter a Focus Keyword above to check placements'}
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {seoAnalysis.keywordPlacements.map((place) => (
                    <span
                      key={place.id}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                        !seoAnalysis.focusKeyword
                          ? 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
                          : place.ok
                            ? 'border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      {place.ok ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <CircleAlert className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
                      )}
                      <span>{place.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Live Google Search Snippet Preview + Smarter Keyword-Aware Checklist */}
          <div className="grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    Google Search Result Preview
                  </p>
                  {editing.noindex && (
                    <span className="rounded bg-[var(--warning)]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--warning)]">
                      noindex
                    </span>
                  )}
                </div>
                <p className="mt-2 truncate font-mono text-[11px] text-[var(--ink-secondary)]">
                  {editing.canonicalUrl?.trim() ||
                    `${typeof window !== 'undefined' ? window.location.origin : 'https://yoursite.com'}/blog/${resolvedPreviewSlug}`}
                </p>
                <p className="mt-1 text-base font-medium leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">
                  {resolvedPreviewTitle}
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {editing.publishedDate ? `${formatBlogDate(editing.publishedDate)} — ` : ''}
                  {resolvedPreviewDesc}
                </p>
              </div>

              {/* Live OpenGraph / X Social Share Card Preview */}
              <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    Social Card Preview (LinkedIn / X)
                  </p>
                  <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                    {editing.twitterCard === 'summary' ? 'summary' : 'summary_large_image'}
                  </span>
                </div>
                <div
                  className={`mt-2.5 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] ${
                    editing.twitterCard === 'summary' ? 'flex items-stretch' : ''
                  }`}
                >
                  {(editing.ogImageUrl || editing.featuredImageUrl) && (
                    <div
                      className={
                        editing.twitterCard === 'summary'
                          ? 'w-24 shrink-0 overflow-hidden bg-[var(--surface-subtle)]'
                          : 'aspect-[1200/630] w-full overflow-hidden bg-[var(--surface-subtle)]'
                      }
                    >
                      <ResolvedImg
                        src={editing.ogImageUrl || editing.featuredImageUrl}
                        alt={editing.featuredImageAlt || resolvedPreviewTitle}
                        className={`h-full w-full object-cover ${
                          FOCAL_POINT_OBJECT_CLASS[
                            normalizeBlogFocalPoint(editing.featuredImageFocalPoint)
                          ]
                        }`}
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 p-3">
                    <p className="truncate font-mono text-[10px] uppercase tracking-wide text-[var(--ink-muted)]">
                      {typeof window !== 'undefined' ? window.location.hostname : 'yoursite.com'}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-[var(--ink)]">
                      {(editing.ogTitle || resolvedPreviewTitle).trim()}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                      {(editing.ogDescription || resolvedPreviewDesc).trim()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {seoAnalysis && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    On-Page SEO &amp; Structure Checklist
                  </p>
                  <span
                    className={`font-mono text-[11px] font-semibold tabular-nums ${
                      seoAnalysis.passedCount >= 8
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : seoAnalysis.passedCount >= 5
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {seoAnalysis.passedCount}/{seoAnalysis.totalCount} passed
                  </span>
                </div>
                <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {seoAnalysis.checklist.map((item) => (
                    <li key={item.id} className="flex items-start gap-2 text-xs">
                      {item.status === 'pass' ? (
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
                          aria-label="Passed"
                        />
                      ) : item.status === 'warn' ? (
                        <AlertTriangle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                          aria-label="Needs attention"
                        />
                      ) : (
                        <CircleAlert
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                          aria-label="Missing"
                        />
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
            )}
          </div>

          {/* Collapsible Advanced SEO & Social Card Overrides (Phase 3B) */}
          <details className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-[var(--ink)]">
              <span>
                Advanced SEO &amp; Social Card Overrides (Canonical, Noindex, OG &amp; X Card)
              </span>
              <span className="font-mono text-[11px] font-normal text-[var(--ink-muted)]">
                {[
                  editing.canonicalUrl?.trim() ? 'Canonical' : '',
                  editing.noindex ? 'Noindex' : '',
                  editing.ogTitle?.trim() || editing.ogDescription?.trim() || editing.ogImageUrl?.trim()
                    ? 'Custom OG'
                    : '',
                  editing.twitterCard === 'summary' ? 'Compact X Card' : '',
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Using defaults'}
              </span>
            </summary>

            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-4 md:grid-cols-2">
              <div>
                <label htmlFor="blog-canonical-url" className={LABEL_CLASS}>
                  Canonical URL Override (Optional)
                </label>
                <input
                  id="blog-canonical-url"
                  type="url"
                  value={editing.canonicalUrl || ''}
                  onChange={(e) => setEditing({ ...editing, canonicalUrl: e.target.value })}
                  placeholder="https://example.com/original-article (leave blank for self-canonical)"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="blog-twitter-card" className={LABEL_CLASS}>
                  Twitter / X Card Type
                </label>
                <select
                  id="blog-twitter-card"
                  value={editing.twitterCard || 'summary_large_image'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      twitterCard: (e.target.value === 'summary'
                        ? 'summary'
                        : 'summary_large_image') as BlogTwitterCard,
                    })
                  }
                  className={INPUT_CLASS}
                >
                  <option value="summary_large_image">Large Image Card (summary_large_image)</option>
                  <option value="summary">Compact Square Thumbnail (summary)</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="inline-flex cursor-pointer items-start gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.noindex)}
                    onChange={(e) => setEditing({ ...editing, noindex: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>
                    <strong className="font-semibold text-[var(--ink)]">
                      Noindex (Exclude from search engines)
                    </strong>
                    <span className="mt-0.5 block text-[var(--ink-secondary)]">
                      Adds <code className="font-mono">meta robots=&quot;noindex, nofollow&quot;</code> even when published.
                    </span>
                  </span>
                </label>
              </div>

              <div>
                <label htmlFor="blog-og-title" className={LABEL_CLASS}>
                  OpenGraph / Social Title Override (Optional)
                </label>
                <input
                  id="blog-og-title"
                  type="text"
                  maxLength={160}
                  value={editing.ogTitle || ''}
                  onChange={(e) => setEditing({ ...editing, ogTitle: e.target.value })}
                  placeholder="Defaults to SEO Title"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="blog-og-image" className={LABEL_CLASS}>
                    Custom OG Share Image URL (1200×630 ideal)
                  </label>
                  <label className="cursor-pointer text-[11px] font-medium text-[var(--accent)] hover:underline">
                    Upload OG
                    <input
                      type="file"
                      accept="image/*"
                      disabled={busy || saving}
                      onChange={handleOgImageUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
                <input
                  id="blog-og-image"
                  type="text"
                  value={editing.ogImageUrl || ''}
                  onChange={(e) => setEditing({ ...editing, ogImageUrl: e.target.value })}
                  placeholder="Defaults to Featured Image"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="blog-og-desc" className={LABEL_CLASS}>
                  OpenGraph / Social Description Override (Optional)
                </label>
                <textarea
                  id="blog-og-desc"
                  rows={2}
                  maxLength={320}
                  value={editing.ogDescription || ''}
                  onChange={(e) => setEditing({ ...editing, ogDescription: e.target.value })}
                  placeholder="Custom LinkedIn/X summary (defaults to Meta Description)..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </details>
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
                Upload and crop an optimized WebP cover photo or paste a public https:// image URL. Cover images automatically populate OpenGraph and BlogPosting JSON-LD image fields.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[220px_1fr]">
            <BlogFocalPointPicker
              imageUrl={editing.featuredImageUrl}
              imageAlt={editing.featuredImageAlt}
              focalPoint={editing.featuredImageFocalPoint}
              onChange={(nextFocal) =>
                setEditing({ ...editing, featuredImageFocalPoint: nextFocal })
              }
              onImageLoaded={(dims) => setFeaturedImgDims(dims)}
            />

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
                    onClick={() => {
                      setFeaturedImgDims(null);
                      setEditing({
                        ...editing,
                        featuredImageUrl: '',
                        featuredImageFocalPoint: 'center',
                      });
                    }}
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
                <div>
                  <label htmlFor="blog-featured-credit" className={LABEL_CLASS}>
                    Photo Credit / Attribution (Optional)
                  </label>
                  <input
                    id="blog-featured-credit"
                    type="text"
                    maxLength={200}
                    value={editing.featuredImageCredit || ''}
                    onChange={(e) =>
                      setEditing({ ...editing, featuredImageCredit: e.target.value })
                    }
                    placeholder="e.g. Photo by Jane Doe on Unsplash"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="blog-featured-license" className={LABEL_CLASS}>
                      License (Optional)
                    </label>
                    <div className="flex items-center gap-1.5">
                      {['Original', 'CC BY 4.0', 'Unsplash'].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              featuredImageLicense:
                                preset === 'Original'
                                  ? 'Original Photo'
                                  : preset === 'Unsplash'
                                    ? 'Unsplash License'
                                    : preset,
                            })
                          }
                          className="text-[10px] font-medium text-[var(--accent)] hover:underline"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    id="blog-featured-license"
                    type="text"
                    maxLength={120}
                    value={editing.featuredImageLicense || ''}
                    onChange={(e) =>
                      setEditing({ ...editing, featuredImageLicense: e.target.value })
                    }
                    placeholder="e.g. Original Photo · CC BY 4.0"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>
          </div>

          <BlogImageInspector
            imageUrl={editing.featuredImageUrl}
            naturalWidth={featuredImgDims?.width ?? null}
            naturalHeight={featuredImgDims?.height ?? null}
          />
        </section>

        {/* 5. Article Content: Reading Aids, Introduction, H2/H3 Sections, Conclusion */}
        <section className="space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              5. Article Anatomy (Reading Aids, Introduction, H2 &amp; H3 Sections &amp; Conclusion)
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Use the formatting toolbar for bold, italic, links, lists, blockquotes, syntax-highlighted code blocks, tables, dividers, and internal article links. Manual <code className="font-mono">- </code> and <code className="font-mono">&gt; </code> shortcuts continue to work seamlessly.
            </p>
          </div>

          {/* Reading Aids: Auto TOC Toggle + Key Takeaways Box */}
          <div className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <label className="inline-flex cursor-pointer items-start gap-2.5 text-xs">
                <input
                  type="checkbox"
                  checked={editing.showToc !== false}
                  onChange={(e) => setEditing({ ...editing, showToc: e.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                />
                <span>
                  <strong className="font-semibold text-[var(--ink)]">
                    Show Automatic Table of Contents
                  </strong>
                  <span className="mt-0.5 block text-[var(--ink-secondary)]">
                    Auto-generated from your H2 &amp; H3 headings whenever 2+ sections exist.
                  </span>
                </span>
              </label>
            </div>

            <div className="space-y-2.5 border-t border-[var(--border)] pt-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ListChecks className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    Key Takeaways Box (Optional · 3–5 bullets recommended)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addTakeaway}
                  disabled={(editing.keyTakeaways || []).length >= 8}
                  className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" />
                  Add Takeaway
                </button>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Displayed in a scannable highlight card directly above the article introduction. Leave empty to hide the box.
              </p>

              {(editing.keyTakeaways || []).length > 0 && (
                <div className="space-y-2">
                  {(editing.keyTakeaways || []).map((bullet, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <span className="w-5 shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        maxLength={240}
                        value={bullet}
                        onChange={(e) => updateTakeaway(idx, e.target.value)}
                        placeholder={`Key takeaway #${idx + 1}...`}
                        className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveTakeaway(idx, -1)}
                        aria-label={`Move takeaway ${idx + 1} up`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === (editing.keyTakeaways || []).length - 1}
                        onClick={() => moveTakeaway(idx, 1)}
                        aria-label={`Move takeaway ${idx + 1} down`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTakeaway(idx)}
                        aria-label={`Remove takeaway ${idx + 1}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--warning)] hover:bg-[var(--surface-subtle)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Introduction */}
          <div>
            <label htmlFor="blog-intro" className={LABEL_CLASS}>
              Introduction *
            </label>
            <BlogMarkdownToolbar
              value={editing.introduction}
              onChange={(next) => setEditing({ ...editing, introduction: next })}
              textareaRef={introTextareaRef}
              internalArticles={otherArticles}
            />
            <textarea
              ref={introTextareaRef}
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
            {(() => {
              const allCollapsed =
                editing.sections.length > 0 &&
                editing.sections.every((sec) => Boolean(collapsedSectionIds[sec.id]));
              const hasAnyH2 = editing.sections.some((sec) => sec.headingLevel === 'h2');

              return (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      Structured Sections (H2 &amp; H3)
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      Drag the grip handle to reorder · H3 subheadings always nest beneath an H2.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {editing.sections.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setAllSectionsCollapsed(!allCollapsed)}
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                      >
                        {allCollapsed ? (
                          <>
                            <ChevronsUpDown className="h-3.5 w-3.5" />
                            <span>Expand all</span>
                          </>
                        ) : (
                          <>
                            <ChevronsDownUp className="h-3.5 w-3.5" />
                            <span>Collapse all</span>
                          </>
                        )}
                      </button>
                    )}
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
                      disabled={!hasAnyH2}
                      onClick={() => addSection('h3')}
                      title={
                        hasAnyH2
                          ? 'Add an H3 subsection beneath the previous H2'
                          : 'Add an H2 section first before adding an H3 subsection'
                      }
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add H3 Subsection
                    </button>
                  </div>
                </div>
              );
            })()}

            {editing.sections.map((section, idx) => {
              const canBeH3 =
                idx > 0 && editing.sections.slice(0, idx).some((s) => s.headingLevel === 'h2');

              return (
                <BlogSectionItemCard
                  key={`${section.id}-${idx}`}
                  section={section}
                  index={idx}
                  total={editing.sections.length}
                  canBeH3={canBeH3}
                  collapsed={Boolean(collapsedSectionIds[section.id])}
                  isDragging={draggedSectionIdx === idx}
                  isDropTarget={
                    dropTargetIdx === idx &&
                    draggedSectionIdx !== null &&
                    draggedSectionIdx !== idx
                  }
                  busy={busy}
                  saving={saving}
                  internalArticles={otherArticles}
                  onToggleCollapse={() => toggleSectionCollapsed(section.id)}
                  onChange={(patch) => updateSection(idx, patch)}
                  onMove={(dir) => moveSection(idx, dir)}
                  onDuplicate={() => duplicateSection(idx)}
                  onRemove={() => removeSection(idx)}
                  onUploadImage={(e) => handleSectionImageUpload(idx, e)}
                  onDragStart={() => {
                    setDraggedSectionIdx(idx);
                    setDropTargetIdx(idx);
                  }}
                  onDragOver={() => {
                    if (draggedSectionIdx !== null && dropTargetIdx !== idx) {
                      setDropTargetIdx(idx);
                    }
                  }}
                  onDrop={() => {
                    if (draggedSectionIdx !== null && draggedSectionIdx !== idx) {
                      reorderSection(draggedSectionIdx, idx);
                    }
                    setDraggedSectionIdx(null);
                    setDropTargetIdx(null);
                  }}
                  onDragEnd={() => {
                    setDraggedSectionIdx(null);
                    setDropTargetIdx(null);
                  }}
                />
              );
            })}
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
              <BlogMarkdownToolbar
                value={editing.conclusion}
                onChange={(next) => setEditing({ ...editing, conclusion: next })}
                textareaRef={conclusionTextareaRef}
                internalArticles={otherArticles}
              />
              <textarea
                ref={conclusionTextareaRef}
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

        {/* 6. Internal Related Articles, Series & External References */}
        <section className="space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              6. Internal Links, Series &amp; External References
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Control how related articles are selected, group multi-part posts into a Series, and cite external sources with optional link attributes.
            </p>
          </div>

          {/* Related Articles Strategy + Manual Picks */}
          <div className="space-y-3">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <p className={LABEL_CLASS}>
                Related Articles Strategy ({editing.relatedSlugs.length} manual selected)
              </p>
              <div
                role="radiogroup"
                aria-label="Related articles selection mode"
                className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5"
              >
                {(
                  [
                    { id: 'hybrid', label: 'Hybrid (Manual + Auto)' },
                    { id: 'manual', label: 'Manual only' },
                    { id: 'auto', label: 'Auto by tags' },
                  ] as Array<{ id: BlogRelatedMode; label: string }>
                ).map((mode) => {
                  const active = normalizeBlogRelatedMode(editing.relatedMode) === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setEditing({ ...editing, relatedMode: mode.id })}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-white'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {normalizeBlogRelatedMode(editing.relatedMode) === 'auto' ? (
              <p className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
                Automatic mode scores up to 3 related articles dynamically from matching category and shared tags.
              </p>
            ) : otherArticles.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--ink-muted)]">
                Publish a second article to select related internal links here (the blog also auto-suggests related posts by category &amp; tags).
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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

          {/* Multi-Part Series (Optional) */}
          <div className="space-y-3 border-t border-[var(--border)] pt-5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <p className="text-xs font-semibold text-[var(--ink)]">
                Article Series (Optional · Adds Series Banner &amp; Part Navigation)
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px]">
              <div>
                <label htmlFor="blog-series-name" className={LABEL_CLASS}>
                  Series Name
                </label>
                <input
                  id="blog-series-name"
                  type="text"
                  maxLength={120}
                  value={editing.seriesName || ''}
                  onChange={(e) => setEditing({ ...editing, seriesName: e.target.value })}
                  placeholder="e.g. Building Fast Personal Web Apps"
                  className={INPUT_CLASS}
                />
                {existingSeriesNames.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[var(--ink-muted)]">Existing series:</span>
                    {existingSeriesNames.map(([name, count]) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            seriesName: name,
                            seriesPart: editing.seriesPart || count + 1,
                          })
                        }
                        className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[11px] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                      >
                        {name} ({count})
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="blog-series-part" className={LABEL_CLASS}>
                  Part Number
                </label>
                <input
                  id="blog-series-part"
                  type="number"
                  min={1}
                  max={99}
                  value={editing.seriesPart ?? ''}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    setEditing({
                      ...editing,
                      seriesPart: Number.isFinite(parsed) && parsed >= 1 ? parsed : undefined,
                    });
                  }}
                  placeholder="1"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          {/* External References with Rel & New Tab Controls */}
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
                    className="space-y-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3"
                  >
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1.2fr_1fr_auto]">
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
                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--ink-secondary)]">
                      <label className="inline-flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={ref.newTab !== false}
                          onChange={(e) => updateReference(idx, { newTab: e.target.checked })}
                          className="h-3.5 w-3.5 accent-[var(--accent)]"
                        />
                        <span>Open in new tab</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <span className="text-[var(--ink-muted)]">Link rel:</span>
                        <select
                          value={ref.rel || 'default'}
                          onChange={(e) =>
                            updateReference(idx, {
                              rel: e.target.value as BlogReferenceRel,
                            })
                          }
                          className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                        >
                          <option value="default">Standard (noopener noreferrer)</option>
                          <option value="nofollow">nofollow</option>
                          <option value="sponsored">sponsored</option>
                        </select>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 7. FAQ Schema, Social Share Captions & Local Version History */}
        <section className="space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              7. FAQ Block (FAQPage JSON-LD), Social Captions &amp; Version History
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Add reader FAQs for rich FAQPage schema, copy ready-to-share LinkedIn/X captions, or restore a previous local revision snapshot.
            </p>
          </div>

          {/* FAQ Block */}
          <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    Frequently Asked Questions ({(editing.faqs || []).length} / 12)
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Renders as an accessible accordion on the article page and outputs valid Schema.org FAQPage JSON-LD.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={addFaq}
                disabled={(editing.faqs || []).length >= 12}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Add FAQ
              </button>
            </div>

            {(editing.faqs || []).length > 0 && (
              <div className="space-y-3">
                {(editing.faqs || []).map((faq, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-medium text-[var(--ink-muted)]">
                        FAQ #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveFaq(idx, -1)}
                          aria-label={`Move FAQ ${idx + 1} up`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === (editing.faqs || []).length - 1}
                          onClick={() => moveFaq(idx, 1)}
                          aria-label={`Move FAQ ${idx + 1} down`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFaq(idx)}
                          aria-label={`Remove FAQ ${idx + 1}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--warning)] hover:bg-[var(--surface-subtle)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      maxLength={220}
                      value={faq.question}
                      onChange={(e) => updateFaq(idx, { question: e.target.value })}
                      placeholder="Question (e.g. How often does sitemap.xml update?)"
                      className={INPUT_CLASS.replace('mt-1.5 ', '')}
                    />
                    <textarea
                      rows={2}
                      maxLength={1000}
                      value={faq.answer}
                      onChange={(e) => updateFaq(idx, { answer: e.target.value })}
                      placeholder="Concise, direct answer..."
                      className={INPUT_CLASS.replace('mt-1.5 ', '')}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* LinkedIn & X Social Share Captions */}
          <BlogSocialCaptionHelper post={editing} />

          {/* Local Version History with Restore */}
          <BlogRevisionHistoryPanel
            storageSlug={originalSlug}
            currentPost={editing}
            revisions={revisions}
            onRevisionsChange={setRevisions}
            onRestoreSnapshot={handleRestoreRevisionSnapshot}
          />
        </section>

          {/* Sticky Writing Footer Bar */}
          <div className="sticky bottom-3 z-20 flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] px-4 py-3 shadow-lg backdrop-blur-md sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-mono font-medium tabular-nums text-[var(--ink)]">
                <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span>
                  {editorWordCount.toLocaleString()} words · {editorReadMinutes} min read
                </span>
              </span>
              <span aria-hidden="true" className="text-[var(--ink-muted)]">
                ·
              </span>
              <span className="text-[var(--ink-secondary)]">
                {lastAutosavedAt
                  ? `Autosaved locally at ${formatAutosaveTime(lastAutosavedAt)}`
                  : isDirty
                    ? 'Unsaved changes (autosaves every 10s)'
                    : 'No unsaved changes'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Preview as reader</span>
              </button>
              <button
                type="button"
                onClick={requestCloseEditor}
                className="inline-flex min-h-9 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveDisabled}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : getSaveButtonLabel(editing.status)}
              </button>
            </div>
          </div>
        </form>

        <BlogReaderPreviewModal
          open={previewOpen}
          post={editing}
          authorPortraitUrl={authorPortraitUrl}
          defaultAuthorBio={defaultAuthorBio}
          onClose={() => setPreviewOpen(false)}
        />
      </>
    );
  }

  // ===========================================================================
  // LIST VIEW
  // ===========================================================================
  const publishedCount = blogPosts.filter((p) => p.status === 'published').length;
  const draftCount = blogPosts.filter((p) => p.status === 'draft').length;
  const scheduledCount = blogPosts.filter((p) => p.status === 'scheduled').length;
  const unlistedCount = blogPosts.filter((p) => p.status === 'unlisted').length;
  const archivedCount = blogPosts.filter((p) => p.status === 'archived').length;
  // Re-evaluate local draft indicators whenever autosaveTick increments
  void autosaveTick;
  const hasNewArticleAutosave = Boolean(readAutosaveDraft(null));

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

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {hasNewArticleAutosave && (
            <button
              type="button"
              onClick={startNewArticle}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--accent)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              <History className="h-3.5 w-3.5" />
              Resume Unsaved Draft
            </button>
          )}
          <button
            type="button"
            onClick={startNewArticle}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            New Blog Article
          </button>
        </div>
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
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${blogPosts.length})` },
              { id: 'published', label: `Published (${publishedCount})` },
              { id: 'draft', label: `Drafts (${draftCount})` },
              { id: 'scheduled', label: `Scheduled (${scheduledCount})` },
              { id: 'unlisted', label: `Unlisted (${unlistedCount})` },
              { id: 'archived', label: `Archived (${archivedCount})` },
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
            const hasLocalDraft = Boolean(readAutosaveDraft(post.slug));
            return (
              <div
                key={post.slug}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px]">
                    <span className={getStatusToneClass(post.status)}>
                      {BLOG_POST_STATUS_LABELS[post.status]}
                    </span>
                    {post.status === 'scheduled' && post.scheduledAt && (
                      <span className="inline-flex items-center gap-1 text-[var(--ink-secondary)]">
                        <CalendarClock className="h-3 w-3 text-[var(--accent)]" />
                        {formatScheduledDateTime(post.scheduledAt)}
                      </span>
                    )}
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
                    <span className="tabular-nums text-[var(--ink-muted)]">{readMins} min read</span>
                    {post.featured && (
                      <>
                        <span className="text-[var(--ink-muted)]">·</span>
                        <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                          <Sparkles className="h-3 w-3" />
                          Featured
                        </span>
                      </>
                    )}
                    {hasLocalDraft && (
                      <>
                        <span className="text-[var(--ink-muted)]">·</span>
                        <span className="inline-flex items-center gap-1 text-[var(--warning)]">
                          <History className="h-3 w-3" />
                          Local autosave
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
                    onClick={() => openEditor(post, false)}
                    className="inline-flex min-h-8 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    Edit
                  </button>

                  {(post.status === 'published' || post.status === 'unlisted') && (
                    <Link
                      to={`/blog/${post.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                    >
                      <span>{post.status === 'unlisted' ? 'Direct link' : 'View'}</span>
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

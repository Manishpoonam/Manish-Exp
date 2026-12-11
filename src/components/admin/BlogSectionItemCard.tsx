import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  GripVertical,
  Image as ImageIcon,
  Trash2,
  Upload,
} from 'lucide-react';
import type { LiveBlogPost } from '../../context/SiteDataContext';
import type { BlogSection, BlogSectionHeadingLevel } from '../../content/blog';
import { ResolvedImg } from '../ResolvedImg';
import { INPUT_CLASS, LABEL_CLASS } from './adminTypes';
import { BlogMarkdownToolbar } from './BlogMarkdownToolbar';

interface BlogSectionItemCardProps {
  section: BlogSection;
  index: number;
  total: number;
  canBeH3: boolean;
  collapsed: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  busy: boolean;
  saving: boolean;
  internalArticles: LiveBlogPost[];
  onToggleCollapse: () => void;
  onChange: (patch: Partial<BlogSection>) => void;
  onMove: (direction: -1 | 1) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onUploadImage: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  onDragEnd: () => void;
}

export function BlogSectionItemCard({
  section,
  index,
  total,
  canBeH3,
  collapsed,
  isDragging,
  isDropTarget,
  busy,
  saving,
  internalArticles,
  onToggleCollapse,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
  onUploadImage,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: BlogSectionItemCardProps) {
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dragArmed, setDragArmed] = useState(false);

  const sectionWords = `${section.heading} ${section.body}`
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const hasContent = Boolean(
    section.heading.trim() || section.body.trim() || (section.imageUrl || '').trim()
  );

  const handleTrashClick = () => {
    if (!hasContent) {
      onRemove();
      return;
    }
    setConfirmDelete(true);
  };

  return (
    <div
      draggable={dragArmed}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(index));
        onDragStart();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        onDragOver(e);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragArmed(false);
        onDrop();
      }}
      onDragEnd={() => {
        setDragArmed(false);
        onDragEnd();
      }}
      className={`rounded-xl border bg-[var(--bg)] transition-colors ${
        isDropTarget
          ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/25'
          : 'border-[var(--border)]'
      } ${isDragging ? 'opacity-50' : ''}`}
    >
      {/* Section Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            onMouseDown={() => setDragArmed(true)}
            onMouseUp={() => setDragArmed(false)}
            onTouchStart={() => setDragArmed(true)}
            onTouchEnd={() => setDragArmed(false)}
            aria-label={`Drag to reorder section ${index + 1}`}
            title="Drag to reorder section"
            className="inline-flex h-7 w-6 shrink-0 cursor-grab items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? `Expand section ${index + 1}` : `Collapse section ${index + 1}`}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <span className="shrink-0 font-mono text-[11px] font-semibold uppercase tabular-nums text-[var(--accent)]">
            #{index + 1}
          </span>

          <select
            aria-label={`Heading level for section ${index + 1}`}
            value={canBeH3 ? section.headingLevel : 'h2'}
            onChange={(e) =>
              onChange({
                headingLevel: (e.target.value === 'h3' && canBeH3 ? 'h3' : 'h2') as BlogSectionHeadingLevel,
              })
            }
            title={
              canBeH3
                ? 'Choose H2 main heading or H3 subheading'
                : 'First heading must be H2 (H3 requires a preceding H2)'
            }
            className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-mono text-xs font-medium text-[var(--ink)]"
          >
            <option value="h2">H2 Main</option>
            <option value="h3" disabled={!canBeH3}>
              H3 Sub{!canBeH3 ? ' (needs H2 above)' : ''}
            </option>
          </select>

          {collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="min-w-0 flex-1 truncate text-left text-xs font-medium text-[var(--ink)] hover:text-[var(--accent)]"
            >
              {section.heading.trim() || 'Untitled section'}
            </button>
          )}

          <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink-muted)] sm:inline">
            {sectionWords} {sectionWords === 1 ? 'word' : 'words'}
          </span>

          {collapsed && section.imageUrl && (
            <span
              title="Has inline image"
              className="inline-flex shrink-0 items-center text-[var(--accent)]"
            >
              <ImageIcon className="h-3.5 w-3.5" />
            </span>
          )}
        </div>

        {/* Section Action Controls */}
        <div className="flex shrink-0 items-center gap-1">
          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[var(--warning)]">Delete section?</span>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onRemove();
                }}
                className="inline-flex h-7 items-center rounded-md bg-[var(--warning)] px-2.5 text-[11px] font-medium text-white hover:opacity-90"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="inline-flex h-7 items-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={onDuplicate}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                title="Duplicate section"
                aria-label={`Duplicate section ${index + 1}`}
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={index === 0}
                onClick={() => onMove(-1)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
                title="Move up"
                aria-label={`Move section ${index + 1} up`}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={index === total - 1}
                onClick={() => onMove(1)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-40"
                title="Move down"
                aria-label={`Move section ${index + 1} down`}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleTrashClick}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--warning)] hover:bg-[var(--surface-subtle)]"
                title="Remove section"
                aria-label={`Remove section ${index + 1}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Collapsible Section Body */}
      {!collapsed && (
        <div className="space-y-3 border-t border-[var(--border)] p-4">
          <div>
            <label className={LABEL_CLASS}>
              {(canBeH3 ? section.headingLevel : 'h2').toUpperCase()} Heading Text *
            </label>
            <input
              type="text"
              required
              value={section.heading}
              onChange={(e) => onChange({ heading: e.target.value })}
              placeholder={
                section.headingLevel === 'h2' || !canBeH3
                  ? 'e.g. Core Principles of Semantic Structure'
                  : 'e.g. Choosing Clean URL Slugs'
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Section Body</label>
            <BlogMarkdownToolbar
              value={section.body}
              onChange={(next) => onChange({ body: next })}
              textareaRef={bodyTextareaRef}
              internalArticles={internalArticles}
            />
            <textarea
              ref={bodyTextareaRef}
              rows={6}
              value={section.body}
              onChange={(e) => onChange({ body: e.target.value })}
              placeholder="Write clear paragraphs. Use the toolbar or type **bold**, *italic*, - bullets, 1. lists, > quotes, ```ts code blocks, or tables..."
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
                    onChange={onUploadImage}
                    className="sr-only"
                  />
                </label>
                {section.imageUrl && (
                  <button
                    type="button"
                    onClick={() => onChange({ imageUrl: '', imageAlt: '', imageCaption: '' })}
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
                onChange={(e) => onChange({ imageUrl: e.target.value })}
                placeholder="Image URL (https://...) or upload"
                className={INPUT_CLASS.replace('mt-1.5 ', '')}
              />
              <input
                type="text"
                value={section.imageAlt || ''}
                onChange={(e) => onChange({ imageAlt: e.target.value })}
                placeholder="Descriptive image alt text *"
                className={INPUT_CLASS.replace('mt-1.5 ', '')}
              />
              <input
                type="text"
                value={section.imageCaption || ''}
                onChange={(e) => onChange({ imageCaption: e.target.value })}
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
      )}
    </div>
  );
}

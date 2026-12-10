import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Compass,
  FileText,
  Mountain,
  Search,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PRIMARY_NAV } from '../config/navigation';
import { useSiteData } from '../context/SiteDataContext';

interface SearchResultItem {
  id: string;
  group: 'Pages' | 'Blog' | 'Work' | 'Journal' | 'Hiking';
  title: string;
  subtitle: string;
  to: string;
  keywords: string;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { projects, blogPosts, journalEntries, hikingEntries, ensureAllPublicLoaded } =
    useSiteData();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    void ensureAllPublicLoaded();
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, ensureAllPublicLoaded]);

  const allItems = useMemo<SearchResultItem[]>(() => {
    const pages: SearchResultItem[] = PRIMARY_NAV.map((item) => ({
      id: `page-${item.path}`,
      group: 'Pages',
      title: item.label,
      subtitle: item.path === '/' ? 'Main homepage' : `Navigate to ${item.path}`,
      to: item.path,
      keywords: `${item.label} ${item.path} navigation`,
    }));

    const blog: SearchResultItem[] = blogPosts
      .filter((p) => p.status === 'published')
      .map((post) => ({
        id: `blog-${post.slug}`,
        group: 'Blog',
        title: post.title,
        subtitle: `${post.category} · ${post.readingTimeMinutes || 5} min read`,
        to: `/blog/${post.slug}`,
        keywords: `${post.title} ${post.category} ${post.focusKeyword} ${post.tags.join(' ')} ${post.metaDescription}`,
      }));

    const work: SearchResultItem[] = projects
      .filter((p) => p.visibilityStatus !== 'hidden')
      .map((project) => ({
        id: `work-${project.slug}`,
        group: 'Work',
        title: project.title,
        subtitle: `${project.category}${project.period ? ` · ${project.period}` : ''}`,
        to: `/work/${project.slug}`,
        keywords: `${project.title} ${project.category} ${project.role} ${project.shortDescription} ${project.implementation.stack.join(' ')}`,
      }));

    const journal: SearchResultItem[] = journalEntries
      .filter((j) => j.visibilityStatus !== 'hidden')
      .map((entry) => ({
        id: `journal-${entry.slug}`,
        group: 'Journal',
        title: entry.title,
        subtitle: `${entry.subtype} · ${entry.date}`,
        to: `/journal/${entry.slug}`,
        keywords: `${entry.title} ${entry.subtype} ${entry.formatGroup} ${entry.tags.join(' ')} ${entry.excerpt}`,
      }));

    const hiking: SearchResultItem[] = hikingEntries
      .filter((h) => h.visibilityStatus !== 'hidden')
      .map((hike) => ({
        id: `hike-${hike.slug}`,
        group: 'Hiking',
        title: hike.title || hike.mountainName,
        subtitle: `${hike.mountainName}${hike.region ? ` · ${hike.region}` : ''}${hike.elevation ? ` · ${hike.elevation}` : ''}`,
        to: `/hiking/${hike.slug}`,
        keywords: `${hike.title} ${hike.mountainName} ${hike.region} ${hike.difficulty} ${hike.achievementStatus} ${hike.experienceSummary}`,
      }));

    return [...blog, ...work, ...hiking, ...journal, ...pages];
  }, [blogPosts, projects, journalEntries, hikingEntries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Curated quick-jump set when input is empty
      const quickBlog = allItems.filter((i) => i.group === 'Blog').slice(0, 3);
      const quickWork = allItems.filter((i) => i.group === 'Work').slice(0, 3);
      const quickHiking = allItems.filter((i) => i.group === 'Hiking').slice(0, 2);
      const quickPages = allItems.filter((i) => i.group === 'Pages');
      return [...quickBlog, ...quickWork, ...quickHiking, ...quickPages];
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    return allItems
      .filter((item) => {
        const hay = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
        return tokens.every((t) => hay.includes(t));
      })
      .slice(0, 18);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        const target = filtered[activeIndex];
        onClose();
        navigate(target.to);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIndex, navigate, onClose]);

  const renderGroupIcon = (group: SearchResultItem['group']) => {
    switch (group) {
      case 'Blog':
        return <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />;
      case 'Work':
        return <Briefcase className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />;
      case 'Journal':
        return <BookOpen className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />;
      case 'Hiking':
        return <Mountain className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />;
      default:
        return <Compass className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Search site"
        >
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={onClose}
          />

          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl"
          >
            {/* Search Input Bar */}
            <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search articles, projects, hikes, journal, or pages…"
                aria-label="Search site content"
                className="w-full bg-transparent text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search query"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 font-mono text-[11px] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
              >
                ESC
              </button>
            </div>

            {/* Results List */}
            <div className="max-h-[56vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <p className="text-sm font-medium text-[var(--ink)]">
                    No matching content found for “{query}”
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Try searching by project name, technology, blog topic, mountain, or page title.
                  </p>
                </div>
              ) : (
                <ul role="listbox" aria-label="Search results" className="space-y-0.5">
                  {filtered.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <li key={item.id} role="option" aria-selected={isActive}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => {
                            onClose();
                            navigate(item.to);
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                            isActive
                              ? 'bg-[var(--accent-soft)] text-[var(--ink)]'
                              : 'text-[var(--ink)] hover:bg-[var(--surface-subtle)]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {renderGroupIcon(item.group)}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-[var(--ink)]">
                                {item.title}
                              </p>
                              <p className="truncate text-xs text-[var(--ink-muted)]">
                                {item.subtitle}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                              {item.group}
                            </span>
                            {isActive && (
                              <ArrowRight
                                className="h-3.5 w-3.5 text-[var(--accent)]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Keyboard Hint Footer */}
            <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-[11px] text-[var(--ink-muted)]">
              <div className="flex items-center gap-3 font-mono">
                <span>↑↓ navigate</span>
                <span>↵ open</span>
                <span>esc close</span>
              </div>
              <span className="font-mono">{filtered.length} results</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

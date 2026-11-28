import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { JOURNAL_FILTERS, type JournalLaneFilter } from '../content/journal';
import { JournalCard } from '../components/JournalCard';
import { EditorialVisual } from '../components/EditorialVisual';
import { LightboxModal } from '../components/LightboxModal';
import { MediaEmbedCard } from '../components/MediaEmbedCard';
import { ResolvedImg } from '../components/ResolvedImg';
import { Reveal } from '../components/Reveal';
import { useSiteData, type LiveJournalEntry } from '../context/SiteDataContext';
import { isSafeHttpOrRelativeUrl } from '../lib/mediaUtils';

const INITIAL_PAGE_SIZE = 6;

function matchesJournalLane(entry: LiveJournalEntry, filter: JournalLaneFilter): boolean {
  switch (filter) {
    case 'All':
      return true;
    case 'Personal Life Stories':
      return entry.subtype === 'Personal Life Story' || entry.subtype === 'Life Story';
    case 'Mountains & Hikes':
      return entry.subtype === 'Mountain Hike';
    case 'Articles':
      return entry.subtype === 'Article';
    case 'Drawings':
      return entry.subtype === 'Drawing' || entry.subtype === 'Photography';
    case 'Books':
      return false;
    case 'Notes & Reflections':
      return (
        entry.subtype === 'Notes & Reflections' ||
        entry.subtype === 'Note' ||
        entry.subtype === 'Behind the Scenes'
      );
    case 'Product Updates':
      return entry.subtype === 'Product Update';
    case 'Instagram & YouTube Memories':
      return false;
  }
}

export function JournalPage() {
  const { siteSettings, journalEntries, externalMedia, projects, books } = useSiteData();
  const [selectedFilter, setSelectedFilter] = useState<JournalLaneFilter>('All');
  const [bookStatusFilter, setBookStatusFilter] = useState<'all' | 'reading' | 'finished'>('all');
  const [visibleCount, setVisibleCount] = useState(INITIAL_PAGE_SIZE);
  const [lightboxEntry, setLightboxEntry] = useState<LiveJournalEntry | null>(null);

  const publicEntries = journalEntries.filter((e) => e.visibilityStatus !== 'hidden');
  const featuredEntry = publicEntries.find((entry) => entry.featured) || publicEntries[0];

  const featuredRelatedProject = featuredEntry?.relatedProjectSlug
    ? projects.find(
        (p) => p.slug === featuredEntry.relatedProjectSlug && p.visibilityStatus !== 'hidden'
      )
    : undefined;

  const remainingEntries = publicEntries.filter((entry) => {
    if (selectedFilter === 'All') {
      return featuredEntry ? entry.slug !== featuredEntry.slug : true;
    }
    return matchesJournalLane(entry, selectedFilter);
  });

  const visibleEntries = remainingEntries.slice(0, visibleCount);
  const hasMore = visibleCount < remainingEntries.length;

  const publicMedia = externalMedia.filter((m) => m.visibility !== 'hidden');
  const publicBooks = books.filter((b) => b.visibility !== 'hidden');
  const readingBooksCount = publicBooks.filter((b) => b.readingStatus === 'reading').length;
  const finishedBooksCount = publicBooks.filter((b) => b.readingStatus === 'finished').length;
  const filteredBooks = publicBooks.filter((b) =>
    bookStatusFilter === 'all' ? true : b.readingStatus === bookStatusFilter
  );

  const showEntriesSection =
    selectedFilter !== 'Instagram & YouTube Memories' && selectedFilter !== 'Books';
  const showBooksSection = selectedFilter === 'All' || selectedFilter === 'Books';
  const showMediaSection =
    selectedFilter === 'All' || selectedFilter === 'Instagram & YouTube Memories';

  return (
    <MainLayout
      title={`Journal — ${siteSettings.ownerName}`}
      description="Curated public life stories, mountain hikes, books and personal reflections, articles, drawings, notes, product updates, and Instagram & YouTube memories by Manish Kumar Kashyap."
    >
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <p className="text-xs font-medium text-[var(--ink-muted)]">Life Journal &amp; Publishing</p>
          <h1 className="font-editorial mt-3 max-w-3xl text-4xl font-medium tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
            Stories, books, mountain hikes, and memories along the way.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
            A curated public publication—organised across personal life stories, mountain hikes,
            articles, drawings, books and personal reflections, notes, product updates, and selected
            Instagram &amp; YouTube memories. Private daily diaries remain strictly offline.
          </p>

          <div
            className="no-scrollbar -mx-5 mt-9 flex flex-nowrap items-center gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0"
            role="group"
            aria-label="Organise journal by category"
          >
            {JOURNAL_FILTERS.map((filter) => {
              const active = selectedFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => {
                    setSelectedFilter(filter);
                    setVisibleCount(INITIAL_PAGE_SIZE);
                  }}
                  aria-pressed={active}
                  className={`min-h-10 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {selectedFilter === 'All' && featuredEntry && (
        <section className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
            <Reveal>
              <p className="text-xs font-medium text-[var(--ink-muted)]">Featured Entry</p>
              <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
                <div className="lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
                    <span className="font-medium text-[var(--accent)]">
                      {featuredEntry.subtype}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{featuredEntry.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredEntry.readTimeOrMedium}</span>
                  </div>
                  <h2 className="font-editorial mt-3 text-3xl font-medium leading-tight tracking-[-0.025em] text-[var(--ink)] sm:text-4xl">
                    <Link
                      to={`/journal/${featuredEntry.slug}`}
                      className="transition-colors hover:text-[var(--accent)]"
                    >
                      {featuredEntry.title}
                    </Link>
                  </h2>
                  <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
                    {featuredEntry.excerpt}
                  </p>
                  <div className="mt-6">
                    <Link
                      to={`/journal/${featuredEntry.slug}`}
                      className="group inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
                    >
                      <span>Read Featured Entry</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>

                {/* Balanced right-hand spread: cover visual OR editorial summary panel */}
                <div className="lg:col-span-5">
                  {featuredEntry.imageUrl || featuredEntry.defaultImageUrl ? (
                    <EditorialVisual
                      variant="editorial-frame"
                      tone={featuredEntry.visual?.tone || 'sage'}
                      title={featuredEntry.title}
                      caption={featuredEntry.visual?.caption}
                      imageUrl={featuredEntry.imageUrl || featuredEntry.defaultImageUrl}
                      hideTitle
                      className="min-h-[240px] max-h-[340px]"
                    />
                  ) : (
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-6 sm:p-7 space-y-5">
                      <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                        <span className="font-medium text-[var(--ink-secondary)]">
                          Editorial Notes
                        </span>
                        <span className="font-mono tabular-nums">
                          {featuredEntry.readTimeOrMedium}
                        </span>
                      </div>

                      {featuredEntry.tags.length > 0 && (
                        <div className="border-t border-[var(--border)] pt-4">
                          <p className="text-xs text-[var(--ink-muted)]">Topics</p>
                          <p className="mt-1.5 text-sm font-medium text-[var(--ink)]">
                            {featuredEntry.tags.join(' · ')}
                          </p>
                        </div>
                      )}

                      {featuredEntry.visual?.caption && (
                        <div className="border-t border-[var(--border)] pt-4">
                          <p className="text-xs text-[var(--ink-muted)]">Context</p>
                          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                            {featuredEntry.visual.caption}
                          </p>
                        </div>
                      )}

                      {featuredRelatedProject && (
                        <div className="border-t border-[var(--border)] pt-4">
                          <p className="text-xs text-[var(--ink-muted)]">Connected Project</p>
                          <Link
                            to={`/work/${featuredRelatedProject.slug}`}
                            className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
                          >
                            <span>{featuredRelatedProject.title}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {showEntriesSection && (
        <section
          className={showBooksSection || showMediaSection ? 'border-b border-[var(--border)]' : ''}
        >
          <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="font-editorial text-2xl font-medium tracking-tight text-[var(--ink)]">
                {selectedFilter === 'All' ? 'Archive & Entries' : selectedFilter}
              </h2>
              <p className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
                {remainingEntries.length}{' '}
                {remainingEntries.length === 1 ? 'entry' : 'entries'}
              </p>
            </div>

            {visibleEntries.length > 0 ? (
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                {visibleEntries.map((entry) => (
                  <JournalCard
                    key={entry.slug}
                    entry={entry}
                    onInspectCreative={(item) => setLightboxEntry(item)}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center">
                <h3 className="font-editorial text-xl font-medium text-[var(--ink)]">
                  No published {selectedFilter.toLowerCase()} yet.
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-secondary)]">
                  Rather than filling the archive with synthetic entries, this lane remains quiet
                  until a genuine piece is prepared for public reading.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedFilter('All')}
                  className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                >
                  View All Journal Entries
                </button>
              </div>
            )}

            {hasMore && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + INITIAL_PAGE_SIZE)}
                  className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                >
                  Load More Entries
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {showBooksSection && (
        <section
          id="bookshelf"
          className={showMediaSection ? 'border-b border-[var(--border)] bg-[var(--bg)]' : 'bg-[var(--bg)]'}
        >
          <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
            <Reveal>
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-2xl">
                  <p className="text-xs font-medium text-[var(--ink-muted)]">Reading Shelf</p>
                  <h2 className="font-editorial mt-2 text-3xl font-medium tracking-tight text-[var(--ink)]">
                    Books &amp; Personal Reflections
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Books I am currently reading and books I have finished—paired with honest
                    personal notes and ideas worth carrying forward.
                  </p>
                </div>

                <div
                  className="flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label="Filter books by reading status"
                >
                  {(
                    [
                      { id: 'all', label: `All (${publicBooks.length})` },
                      { id: 'reading', label: `Reading (${readingBooksCount})` },
                      { id: 'finished', label: `Finished (${finishedBooksCount})` },
                    ] as const
                  ).map((tab) => {
                    const active = bookStatusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setBookStatusFilter(tab.id)}
                        aria-pressed={active}
                        className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredBooks.length > 0 ? (
                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                  {filteredBooks.map((book) => {
                    const hasCover = isSafeHttpOrRelativeUrl(book.coverImageUrl);
                    return (
                      <article
                        key={book.id}
                        className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--border-strong)]"
                      >
                        <div className="flex items-start gap-5">
                          {hasCover ? (
                            <ResolvedImg
                              src={book.coverImageUrl}
                              alt={`${book.title} cover`}
                              loading="lazy"
                              className="h-28 w-20 shrink-0 rounded-md border border-[var(--border)] object-cover"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-24 w-16 shrink-0 flex-col items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
                            >
                              <BookOpen className="h-5 w-5" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-muted)]">
                              <span
                                className={`font-medium ${
                                  book.readingStatus === 'reading'
                                    ? 'text-[var(--accent)]'
                                    : 'text-[var(--ink)]'
                                }`}
                              >
                                {book.readingStatus === 'reading' ? 'Currently Reading' : 'Finished'}
                              </span>
                              {book.dateLabel?.trim() && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{book.dateLabel}</span>
                                </>
                              )}
                            </div>

                            <h3 className="font-editorial mt-2 text-xl font-medium leading-snug tracking-[-0.02em] text-[var(--ink)]">
                              {book.title}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-[var(--ink-secondary)]">
                              by {book.author}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 border-t border-[var(--border)] pt-4">
                          <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                            Personal Reflections
                          </p>
                          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[var(--ink-secondary)]">
                            {book.reflections}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
                  <p className="font-editorial text-lg font-medium text-[var(--ink)]">
                    No {bookStatusFilter === 'all' ? '' : `${bookStatusFilter} `}books logged yet.
                  </p>
                  <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                    Books and personal reflections added in the Admin Panel appear here automatically.
                  </p>
                </div>
              )}
            </Reveal>
          </div>
        </section>
      )}

      {showMediaSection && (
        <section id="media-memories" className="bg-[var(--surface)]">
          <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[var(--ink-muted)]">External Media Archive</p>
              <h2 className="font-editorial mt-2 text-3xl font-medium tracking-tight text-[var(--ink)]">
                Instagram &amp; YouTube Memories
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Curated manually rather than scraped or auto-synced. Heavy embeds use click-to-load
                previews so your page stays fast and tracker-free.
              </p>
            </div>

            {publicMedia.length > 0 ? (
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                {publicMedia.map((item) => (
                  <MediaEmbedCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-10 text-center">
                <p className="text-lg font-medium text-[var(--ink)]">
                  No Instagram or YouTube memories published yet.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      <LightboxModal entry={lightboxEntry} onClose={() => setLightboxEntry(null)} />
    </MainLayout>
  );
}

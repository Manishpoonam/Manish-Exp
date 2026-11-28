import React, { useMemo, useState } from 'react';
import { Mail, Search } from 'lucide-react';
import type { ContactEnquiryRecord } from '../../context/SiteDataContext';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';

interface InboxTabProps {
  messages: ContactEnquiryRecord[];
  onUpdateStatus: (
    id: string,
    status: 'new' | 'read' | 'replied' | 'archived'
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

const STATUS_FILTERS: Array<'all' | 'new' | 'read' | 'replied' | 'archived'> = [
  'all',
  'new',
  'read',
  'replied',
  'archived',
];

export function InboxTab({
  messages,
  onUpdateStatus,
  onDelete,
  onNotify,
}: InboxTabProps) {
  const [filter, setFilter] = useState<'all' | 'new' | 'read' | 'replied' | 'archived'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter !== 'all' && m.status !== filter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q) ||
        m.enquiryType.toLowerCase().includes(q)
      );
    });
  }, [messages, filter, search]);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
          Contact Inbox
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
          Enquiries &amp; Messages
        </h2>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Every valid submission from <code className="font-mono text-xs">/contact</code> is stored
          privately in Firestore and visible only to your verified owner account.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((st) => {
            const active = filter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  active
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, topic..."
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] py-2 pl-9 pr-3 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      {/* Messages List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-sm font-medium text-[var(--ink)]">No enquiries match this filter.</p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            New messages submitted through the public Contact page will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((msg) => (
            <article
              key={msg.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-[var(--ink)]">{msg.name}</h3>
                    <span className="font-mono text-xs text-[var(--ink-secondary)]">
                      {msg.email}
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
                      · {msg.enquiryType}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
                    Received {msg.createdAtText}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Status for enquiry from ${msg.name}`}
                    value={msg.status}
                    onChange={async (e) => {
                      const next = e.target.value as 'new' | 'read' | 'replied' | 'archived';
                      try {
                        await onUpdateStatus(msg.id, next);
                        onNotify('ok', `Marked message from ${msg.name} as ${next}.`);
                      } catch (err) {
                        onNotify('err', err instanceof Error ? err.message : 'Update failed.');
                      }
                    }}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="new">New</option>
                    <option value="read">Read</option>
                    <option value="replied">Replied</option>
                    <option value="archived">Archived</option>
                  </select>

                  <a
                    href={`mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(
                      `Re: ${msg.enquiryType} — The Manish Experience`
                    )}`}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Reply
                  </a>

                  <ConfirmDeleteButton
                    label={`Delete enquiry from ${msg.name}`}
                    onConfirm={async () => {
                      try {
                        await onDelete(msg.id);
                        onNotify('ok', 'Enquiry deleted.');
                      } catch (err) {
                        onNotify('err', err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                  />
                </div>
              </div>

              <p className="mt-4 whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 text-sm leading-relaxed text-[var(--ink)]">
                {msg.message}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

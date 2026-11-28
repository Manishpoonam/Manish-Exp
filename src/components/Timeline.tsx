import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { MilestoneItem } from '../content/milestones';

interface TimelineProps {
  items: MilestoneItem[];
}

function formatPublicPeriod(period: string): string {
  const trimmed = (period || '').trim();
  if (!trimmed || trimmed.startsWith('[') || /pending confirmation/i.test(trimmed)) {
    return 'Ongoing';
  }
  return trimmed;
}

export function Timeline({ items }: TimelineProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <ol className="relative space-y-10 border-l border-[var(--border-strong)] pl-7 sm:pl-9">
      {items.map((item, idx) => {
        const targetUrl =
          item.relatedSlug && item.relatedType === 'work'
            ? `/work/${item.relatedSlug}`
            : item.relatedSlug && item.relatedType === 'journal'
              ? `/journal/${item.relatedSlug}`
              : null;

        const targetLabel =
          item.relatedType === 'journal' ? 'Read Related Journal Note' : 'View Related Case Study';

        const displayPeriod = formatPublicPeriod(item.period);

        return (
          <motion.li
            key={item.id}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{
              duration: 0.4,
              delay: Math.min(idx * 0.05, 0.2),
              ease: [0.16, 1, 0.3, 1],
            }}
            className="relative"
          >
            <span
              aria-hidden="true"
              className={`absolute -left-[33px] sm:-left-[41px] top-1.5 h-2.5 w-2.5 rounded-full border-2 ${
                item.status === 'confirmed'
                  ? 'border-[var(--accent)] bg-[var(--accent)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg)]'
              }`}
            />

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
              <span className="font-mono tabular-nums font-medium text-[var(--ink)]">
                {displayPeriod}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.category}</span>
              {item.status === 'draft' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--ink-muted)]">In progress</span>
                </>
              )}
            </div>

            <h3 className="mt-2 text-lg font-semibold tracking-tight text-[var(--ink)] sm:text-xl">
              {item.title}
            </h3>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
              {item.description}
            </p>

            {targetUrl && (
              <div className="mt-3">
                <Link
                  to={targetUrl}
                  className="group inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                >
                  <span>{targetLabel}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            )}
          </motion.li>
        );
      })}
    </ol>
  );
}

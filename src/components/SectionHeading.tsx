import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface SectionHeadingProps {
  kicker?: string;
  heading: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
}

export function SectionHeading({
  kicker,
  heading,
  description,
  actionLabel,
  actionTo,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {kicker && (
          <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
            {kicker}
          </p>
        )}
        <h2 className="font-editorial mt-2 text-2xl font-medium tracking-[-0.025em] text-[var(--ink)] sm:text-3xl lg:text-[2.25rem] lg:leading-[1.14]">
          {heading}
        </h2>
        {description && (
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-secondary)] sm:text-base">
            {description}
          </p>
        )}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="group inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)] whitespace-nowrap shrink-0"
        >
          <span>{actionLabel}</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}

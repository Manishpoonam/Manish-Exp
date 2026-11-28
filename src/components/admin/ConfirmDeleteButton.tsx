import { useState } from 'react';
import { Trash2 } from 'lucide-react';

interface ConfirmDeleteButtonProps {
  label: string;
  onConfirm: () => Promise<void> | void;
  disabled?: boolean;
}

export function ConfirmDeleteButton({
  label,
  onConfirm,
  disabled = false,
}: ConfirmDeleteButtonProps) {
  const [armed, setArmed] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (armed) {
    return (
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={disabled || deleting}
          onClick={async () => {
            setDeleting(true);
            try {
              await onConfirm();
            } finally {
              setDeleting(false);
              setArmed(false);
            }
          }}
          className="inline-flex min-h-8 items-center rounded-lg bg-[var(--warning)] px-2.5 py-1 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
        >
          {deleting ? 'Deleting...' : 'Confirm Delete'}
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={() => setArmed(false)}
          className="inline-flex min-h-8 items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => setArmed(true)}
      className="inline-flex min-h-8 items-center justify-center rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--warning)] transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-50"
      aria-label={label}
      title={label}
    >
      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}

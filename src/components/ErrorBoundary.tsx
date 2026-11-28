import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg)] px-5 py-20 text-[var(--ink)]">
          <div className="mx-auto max-w-xl rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
              Application Notice
            </p>
            <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-[var(--ink)]">
              Something went wrong.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-10 items-center rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ResumeProvider } from './components/ResumeContext';
import { ThemeProvider } from './components/ThemeContext';
import { SiteDataProvider } from './context/SiteDataContext';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';
import { WorkPage } from './pages/WorkPage';
import { WorkDetailPage } from './pages/WorkDetailPage';
import { JournalPage } from './pages/JournalPage';
import { JournalDetailPage } from './pages/JournalDetailPage';
import { HikingPage } from './pages/HikingPage';
import { HikingDetailPage } from './pages/HikingDetailPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { SITE_CONFIG } from './config/site';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((mod) => ({ default: mod.AdminPage }))
);

function AdminLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-5 text-[var(--ink)]">
      <div className="text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
          Admin Console
        </p>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">Loading workspace…</p>
      </div>
    </div>
  );
}

function NotFoundPage() {
  return (
    <MainLayout
      title={`Page Not Found — ${SITE_CONFIG.ownerName}`}
      description="The requested page could not be found."
    >
      <div className="mx-auto max-w-[820px] px-5 py-28 sm:px-8">
        <p className="font-mono text-xs font-medium tracking-widest uppercase text-[var(--ink-muted)]">
          404
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl">
          This page doesn’t exist.
        </h1>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-[var(--ink-secondary)]">
          The route you followed is outside the public sections of The Manish Experience.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-lg bg-[var(--ink)] px-5 py-2.5 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
          >
            Return Home
          </Link>
          <Link
            to="/work"
            className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            Explore Work
          </Link>
        </div>
      </div>
    </MainLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <SiteDataProvider>
              <ResumeProvider>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/work" element={<WorkPage />} />
                  <Route path="/work/:slug" element={<WorkDetailPage />} />
                  <Route path="/journal" element={<JournalPage />} />
                  <Route path="/journal/:slug" element={<JournalDetailPage />} />
                  <Route path="/hiking" element={<HikingPage />} />
                  <Route path="/hiking/:slug" element={<HikingDetailPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route
                    path="/admin"
                    element={
                      <Suspense fallback={<AdminLoadingFallback />}>
                        <AdminPage />
                      </Suspense>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </ResumeProvider>
            </SiteDataProvider>
          </BrowserRouter>
        </MotionConfig>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

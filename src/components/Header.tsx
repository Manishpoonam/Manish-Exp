import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PRIMARY_NAV } from '../config/navigation';
import { useSiteData } from '../context/SiteDataContext';
import { ResumeActionLabel, useResume } from './ResumeContext';
import { useTheme } from './ThemeContext';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_IN_OUT: [number, number, number, number] = [0.4, 0, 0.2, 1];

export function Header() {
  const location = useLocation();
  const { triggerResumeAction } = useResume();
  const { siteSettings } = useSiteData();
  const { theme, toggleTheme } = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Lock background scrolling and allow Escape key dismissal while full-screen mobile menu is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const isNavActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
          scrolled
            ? 'border-[var(--border)] bg-[var(--bg)]/92 backdrop-blur-md'
            : 'border-transparent bg-[var(--bg)]'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
          {/* Zone 1: Personal wordmark */}
          <Link
            to="/"
            className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink)] whitespace-nowrap shrink-0 transition-opacity hover:opacity-75"
          >
            {siteSettings.ownerName}
          </Link>

          {/* Zone 2: Five concise single-line navigation links */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7 lg:gap-8">
            {PRIMARY_NAV.map((item) => {
              const active = isNavActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1.5 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    active
                      ? 'text-[var(--ink)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[1px] h-[1.5px] bg-[var(--accent)]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Lightweight borderless theme toggle + Résumé utility */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] shrink-0"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={triggerResumeAction}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap shrink-0"
            >
              <ResumeActionLabel />
            </button>
          </div>

          {/* Mobile controls */}
          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] transition-colors active:scale-95 hover:bg-[var(--surface-subtle)]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Viewport Mobile Navigation Menu (rendered outside sticky backdrop-blur header) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -12, scale: 0.985 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: shouldReduceMotion
                ? { duration: 0.01 }
                : { duration: 0.24, ease: EASE_OUT_EXPO },
            }}
            exit={
              shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0.01 } }
                : {
                    opacity: 0,
                    y: -14,
                    scale: 0.98,
                    transition: { duration: 0.2, ease: EASE_IN_OUT },
                  }
            }
            className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col justify-between bg-[var(--bg)] md:hidden"
          >
            {/* Top Bar inside Overlay */}
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border)] px-5 sm:px-8">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink)] whitespace-nowrap shrink-0"
              >
                {siteSettings.ownerName}
              </Link>

              <motion.button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                initial={shouldReduceMotion ? false : { rotate: -45, opacity: 0 }}
                animate={{
                  rotate: 0,
                  opacity: 1,
                  transition: shouldReduceMotion
                    ? { duration: 0.01 }
                    : { duration: 0.22, ease: EASE_OUT_EXPO },
                }}
                exit={
                  shouldReduceMotion
                    ? undefined
                    : {
                        rotate: 45,
                        opacity: 0,
                        scale: 0.9,
                        transition: { duration: 0.16, ease: EASE_IN_OUT },
                      }
                }
                whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </motion.button>
            </div>

            {/* Vertically Centered Navigation Links */}
            <nav
              aria-label="Mobile Navigation"
              className="flex flex-1 flex-col items-center justify-center gap-2 overflow-y-auto px-6 py-8"
            >
              {PRIMARY_NAV.map((item, idx) => {
                const active = isNavActive(item.path);
                return (
                  <motion.div
                    key={item.path}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: shouldReduceMotion
                        ? { duration: 0.01 }
                        : {
                            duration: 0.24,
                            delay: 0.04 + idx * 0.035,
                            ease: EASE_OUT_EXPO,
                          },
                    }}
                    exit={
                      shouldReduceMotion
                        ? undefined
                        : {
                            opacity: 0,
                            y: -8,
                            transition: {
                              duration: 0.14,
                              delay: Math.max(0, (PRIMARY_NAV.length - 1 - idx) * 0.02),
                              ease: EASE_IN_OUT,
                            },
                          }
                    }
                    className="w-full max-w-xs"
                  >
                    <Link
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={`group flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-center transition-colors active:scale-[0.98] ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'text-[var(--ink)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      <span className="font-editorial text-2xl font-medium tracking-[-0.02em]">
                        {item.label}
                      </span>
                      {active && (
                        <span className="text-xs font-medium text-[var(--accent)]">· Current</span>
                      )}
                    </Link>
                  </motion.div>
                );
              })}
            </nav>

            {/* Bottom Touch Utility Area */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: shouldReduceMotion
                  ? { duration: 0.01 }
                  : { duration: 0.22, delay: 0.14, ease: EASE_OUT_EXPO },
              }}
              exit={
                shouldReduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: 8,
                      transition: { duration: 0.14, ease: EASE_IN_OUT },
                    }
              }
              className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8"
            >
              <div className="mx-auto flex max-w-xs items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    triggerResumeAction();
                  }}
                  className="flex min-h-12 flex-1 items-center justify-center rounded-lg bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition-colors active:scale-[0.98] hover:bg-[var(--accent-hover)]"
                >
                  <ResumeActionLabel />
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] transition-colors active:scale-95 hover:bg-[var(--surface-subtle)]"
                >
                  {theme === 'light' ? (
                    <Moon className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

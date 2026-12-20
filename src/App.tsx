import { lazy, Suspense, useEffect, useRef } from 'react';

import { useTranslation } from 'react-i18next';
import {
  BrowserRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { LocaleLoadBanner } from '@/components/LocaleLoadBanner';
import { ThemeProvider } from '@/components/ThemeProvider';
import { useDocumentLanguage } from '@/hooks/useDocumentLanguage';
import { useMenus } from '@/hooks/useMenus';
import { usePageMeta } from '@/hooks/usePageMeta';
import { APP_ROUTES } from '@/routes';

import type { NavCategoryId } from '@/routes';

const NotFound = lazy(() => import('@/pages/NotFound'));

function PageFallback() {
  const { t } = useTranslation();
  return (
    <div
      className="mx-auto flex min-h-[65vh] w-full max-w-4xl flex-1 flex-col items-center space-y-8 pt-6"
      role="status"
      aria-label={t('common.loadingPage')}
    >
      <div className="flex flex-col items-center space-y-4">
        <div className="h-16 w-16 animate-pulse rounded-2xl bg-gray-200 dark:bg-white/10" />
        <div className="h-8 w-56 animate-pulse rounded-lg bg-gray-200 dark:bg-white/10" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-gray-200 dark:bg-white/10" />
      </div>
      <div className="h-60 w-full animate-pulse rounded-3xl bg-gray-200/80 dark:bg-white/5" />
    </div>
  );
}

function Layout() {
  const { t } = useTranslation();
  const { currentLang, changeLanguage } = useDocumentLanguage();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const previousPathRef = useRef(location.pathname);
  usePageMeta();

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        const reduceMotion = window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches;
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        // Ensure skip-link hash jumps move keyboard focus to the landmark across all browsers (including WebKit).
        target.focus({ preventScroll: true });
      }
      previousPathRef.current = location.pathname;
      return;
    }

    if (previousPathRef.current !== location.pathname) {
      previousPathRef.current = location.pathname;
      window.scrollTo(0, 0);
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [location.pathname, location.hash]);

  const {
    pathname,
    dropdownRef,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    isLangMenuOpen,
    setIsLangMenuOpen,
    activeDropdown,
    setActiveDropdown,
    closeMenus,
  } = useMenus();

  const handleSelectLanguage = (code: string) => {
    changeLanguage(code);
    setIsLangMenuOpen(false);
  };

  const handleToggleDropdown = (id: NavCategoryId) => {
    setActiveDropdown(activeDropdown === id ? null : id);
    setIsLangMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleToggleLangMenu = () => {
    setIsLangMenuOpen(!isLangMenuOpen);
    setActiveDropdown(null);
    setIsMobileMenuOpen(false);
  };

  const handleToggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
    setActiveDropdown(null);
    setIsLangMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 font-sans text-gray-900 transition-colors duration-300 selection:bg-primary-500/30 dark:bg-page dark:text-white">
      {/* Explicit tabIndex ensures WebKit/Safari includes the skip link on the first Tab press. */}
      <a
        href="#main-content"
        tabIndex={0}
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-primary-600 focus:outline-none"
      >
        {t('common.skipToContent')}
      </a>

      <Header
        dropdownRef={dropdownRef}
        pathname={pathname}
        currentLang={currentLang}
        onSelectLanguage={handleSelectLanguage}
        activeDropdown={activeDropdown}
        onToggleDropdown={handleToggleDropdown}
        isLangMenuOpen={isLangMenuOpen}
        onToggleLangMenu={handleToggleLangMenu}
        isMobileMenuOpen={isMobileMenuOpen}
        onToggleMobileMenu={handleToggleMobileMenu}
        closeMenus={closeMenus}
      />

      <LocaleLoadBanner />

      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 outline-none sm:px-6 md:py-12 lg:px-8"
      >
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>

      <Footer pathname={pathname} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="system" storageKey="file-station-theme">
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Routes>
            <Route path="/" element={<Layout />}>
              {APP_ROUTES.map((route) => {
                const PageComponent = route.component;
                return route.path === '/' ? (
                  <Route key="/" index element={<PageComponent />} />
                ) : (
                  <Route
                    key={route.path}
                    path={route.path.replace(/^\//, '')}
                    element={<PageComponent />}
                  />
                );
              })}
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

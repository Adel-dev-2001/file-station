import { Menu } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { DesktopNav } from '@/components/layout/DesktopNav';
import { MobileNav } from '@/components/layout/MobileNav';
import { ThemeToggle } from '@/components/ThemeToggle';

import type { NavCategoryId } from '@/routes';
import type { RefObject } from 'react';

export interface HeaderProps {
  dropdownRef: RefObject<HTMLElement | null>;
  pathname: string;
  currentLang: string;
  onSelectLanguage: (code: string) => void;
  activeDropdown: NavCategoryId | null;
  onToggleDropdown: (id: NavCategoryId) => void;
  isLangMenuOpen: boolean;
  onToggleLangMenu: () => void;
  isMobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  closeMenus: () => void;
}

export function Header({
  dropdownRef,
  pathname,
  currentLang,
  onSelectLanguage,
  activeDropdown,
  onToggleDropdown,
  isLangMenuOpen,
  onToggleLangMenu,
  isMobileMenuOpen,
  onToggleMobileMenu,
  closeMenus,
}: HeaderProps) {
  const { t } = useTranslation();
  const brandWords = t('common.fileStation').split(' ');
  const nextLanguageCode =
    currentLang === 'en' ? 'ar' : currentLang === 'ar' ? 'ru' : 'en';

  return (
    <header
      className="sticky top-0 z-30 border-b border-gray-200 bg-white/80 backdrop-blur-md dark:border-white/5 dark:bg-surface-raised/80"
      ref={dropdownRef}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between gap-2">
          <Link
            to="/"
            className="group flex min-w-0 items-center gap-3.5 rounded-xl focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none"
          >
            <div
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-primary-600 to-rose-500 text-lg font-extrabold text-white shadow-md transition-transform group-hover:scale-105"
            >
              FS
            </div>
            <span className="truncate text-xl font-bold tracking-tight text-gray-900 sm:text-2xl dark:text-white">
              {brandWords[0]}{' '}
              <span className="text-primary-600 dark:text-primary-400">
                {brandWords.slice(1).join(' ')}
              </span>
            </span>
          </Link>

          <DesktopNav
            pathname={pathname}
            activeDropdown={activeDropdown}
            onToggleDropdown={onToggleDropdown}
            closeMenus={closeMenus}
            currentLang={currentLang}
            isLangMenuOpen={isLangMenuOpen}
            onToggleLangMenu={onToggleLangMenu}
            onSelectLanguage={onSelectLanguage}
          />

          <div className="flex shrink-0 items-center gap-2 sm:gap-4 lg:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => onSelectLanguage(nextLanguageCode)}
              className="rounded-lg p-1.5 text-sm font-bold text-gray-700 uppercase transition-colors hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none dark:text-gray-300 dark:hover:text-white"
            >
              <span className="sr-only">{t('nav.switchLanguage')}: </span>
              {nextLanguageCode.toUpperCase()}
            </button>
            <button
              type="button"
              aria-label={
                isMobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')
              }
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
              onClick={onToggleMobileMenu}
              className="-me-2 rounded-lg p-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white"
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {isMobileMenuOpen && (
        <MobileNav pathname={pathname} closeMenus={closeMenus} />
      )}
    </header>
  );
}

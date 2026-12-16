import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { LanguageMenu } from '@/components/layout/LanguageMenu';
import { ThemeToggle } from '@/components/ThemeToggle';
import { cn } from '@/lib/utils';
import {
  getRoutesByCategory,
  NAV_CATEGORIES,
  normalizePathname,
} from '@/routes';

import type { NavCategoryId } from '@/routes';

export interface DesktopNavProps {
  pathname: string;
  activeDropdown: NavCategoryId | null;
  onToggleDropdown: (id: NavCategoryId) => void;
  closeMenus: () => void;
  currentLang: string;
  isLangMenuOpen: boolean;
  onToggleLangMenu: () => void;
  onSelectLanguage: (code: string) => void;
}

export function DesktopNav({
  pathname,
  activeDropdown,
  onToggleDropdown,
  closeMenus,
  currentLang,
  isLangMenuOpen,
  onToggleLangMenu,
  onSelectLanguage,
}: DesktopNavProps) {
  const { t } = useTranslation();
  const normalizedPathname = normalizePathname(pathname);

  return (
    <nav
      aria-label={t('nav.primaryNav')}
      className="hidden items-center gap-6 text-sm font-medium text-gray-700 lg:flex dark:text-gray-300"
    >
      <Link
        to="/"
        aria-current={normalizedPathname === '/' ? 'page' : undefined}
        className={cn(
          'flex items-center rounded-lg px-2 py-1 whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none',
          normalizedPathname === '/'
            ? 'text-primary-600 dark:text-primary-400'
            : 'hover:text-primary-600 dark:hover:text-primary-400',
        )}
      >
        {t('nav.home')}
      </Link>

      {NAV_CATEGORIES.map((category) => {
        const isOpen = activeDropdown === category.id;
        const menuId = `nav-menu-${category.id}`;
        const items = getRoutesByCategory(category.id);
        return (
          <div key={category.id} className="relative">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={menuId}
              onClick={() => onToggleDropdown(category.id)}
              className={cn(
                'flex items-center gap-1 rounded-lg p-2 whitespace-nowrap transition-colors hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none dark:hover:text-white',
                isOpen ? 'text-gray-900 dark:text-white' : '',
              )}
            >
              {t(category.nameKey)}
              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform',
                  isOpen ? 'rotate-180' : '',
                )}
                aria-hidden="true"
              />
            </button>

            {isOpen && (
              <ul
                id={menuId}
                className="absolute start-0 top-full isolate z-50 mt-2 min-w-60 rounded-xl border border-gray-200 bg-white py-2 shadow-xl dark:border-white/5 dark:bg-surface"
              >
                {items.map((item) => {
                  const IconComponent = item.icon;
                  const isCurrent = normalizedPathname === item.path;
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={closeMenus}
                        className={cn(
                          'flex w-full items-center px-4 py-3 text-start transition-colors hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none focus-visible:ring-inset dark:hover:bg-white/5 dark:focus-visible:bg-white/5',
                          isCurrent
                            ? 'bg-primary-500/5 text-primary-700 dark:text-primary-400'
                            : 'text-gray-700 dark:text-gray-300',
                        )}
                      >
                        {IconComponent && (
                          <IconComponent
                            className="me-3 h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {t(item.navNameKey ?? item.titleKey)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}

      <LanguageMenu
        currentLang={currentLang}
        isOpen={isLangMenuOpen}
        onToggle={onToggleLangMenu}
        onSelect={onSelectLanguage}
      />
      <ThemeToggle />
    </nav>
  );
}

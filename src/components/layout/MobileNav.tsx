import { Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { cn } from '@/lib/utils';
import {
  getRoutesByCategory,
  NAV_CATEGORIES,
  normalizePathname,
} from '@/routes';

export interface MobileNavProps {
  pathname: string;
  closeMenus: () => void;
}

export function MobileNav({ pathname, closeMenus }: MobileNavProps) {
  const { t } = useTranslation();
  const normalizedPathname = normalizePathname(pathname);

  return (
    <nav
      id="mobile-navigation"
      aria-label={t('nav.mobileNav')}
      className="max-h-[80vh] space-y-4 overflow-y-auto border-b border-gray-200 bg-white px-4 pt-4 pb-6 shadow-xl lg:hidden dark:border-white/5 dark:bg-surface"
    >
      <Link
        to="/"
        aria-current={normalizedPathname === '/' ? 'page' : undefined}
        onClick={closeMenus}
        className={cn(
          'flex items-center rounded-xl px-4 py-3 text-base font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none',
          normalizedPathname === '/'
            ? 'bg-primary-500/10 text-primary-700 dark:text-primary-400'
            : 'text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-white/5',
        )}
      >
        <Zap className="me-3 h-5 w-5 shrink-0" aria-hidden="true" />
        {t('nav.home')}
      </Link>

      {NAV_CATEGORIES.map((category) => (
        <div key={category.id} className="space-y-1">
          <div className="px-4 py-2 text-xs font-bold tracking-wider text-gray-600 uppercase dark:text-gray-400">
            {t(category.nameKey)}
          </div>
          {getRoutesByCategory(category.id).map((item) => {
            const IconComponent = item.icon;
            const isCurrent = normalizedPathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={closeMenus}
                className={cn(
                  'flex items-center rounded-xl px-4 py-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none',
                  isCurrent
                    ? 'bg-primary-500/10 text-primary-700 dark:text-primary-400'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white',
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
            );
          })}
        </div>
      ))}
    </nav>
  );
}

import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { COPYRIGHT_YEAR } from '@/lib/legalMeta';
import { normalizePathname } from '@/routes';

export interface FooterProps {
  pathname: string;
}

export function Footer({ pathname }: FooterProps) {
  const { t } = useTranslation();
  const normalizedPathname = normalizePathname(pathname);

  return (
    <footer className="mt-auto border-t border-gray-200 bg-gray-50 py-6 transition-colors duration-300 dark:border-white/5 dark:bg-page">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-gray-600 sm:flex-row sm:px-6 lg:px-8 dark:text-gray-400">
        <p>
          &copy; {COPYRIGHT_YEAR} Adel Mohamed &middot; {t('common.mitLicense')}
        </p>
        <nav
          aria-label={t('nav.footerNav')}
          className="flex flex-wrap justify-center gap-x-6 gap-y-2"
        >
          <Link
            to="/terms"
            aria-current={normalizedPathname === '/terms' ? 'page' : undefined}
            className="rounded transition-colors hover:text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none dark:hover:text-primary-400"
          >
            {t('common.terms')}
          </Link>
          <Link
            to="/privacy"
            aria-current={
              normalizedPathname === '/privacy' ? 'page' : undefined
            }
            className="rounded transition-colors hover:text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none dark:hover:text-primary-400"
          >
            {t('common.privacy')}
          </Link>
          <Link
            to="/support"
            aria-current={
              normalizedPathname === '/support' ? 'page' : undefined
            }
            className="rounded transition-colors hover:text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none dark:hover:text-primary-400"
          >
            {t('common.support')}
          </Link>
        </nav>
      </div>
    </footer>
  );
}

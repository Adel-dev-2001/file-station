import { useEffect } from 'react';

import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';

import { findRouteByPath } from '@/routes';

const DEFAULT_ROBOTS =
  'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';

const OG_LOCALES: Record<string, string> = {
  en: 'en_US',
  ar: 'ar_AR',
  ru: 'ru_RU',
};

export function getOgLocale(language?: string): string {
  const base = language?.toLowerCase().split('-')[0] ?? 'en';
  return OG_LOCALES[base] ?? 'en_US';
}

function setMetaContent(selector: string, content: string): void {
  const el = document.querySelector(selector);
  if (el) {
    el.setAttribute('content', content);
  }
}

function buildCanonicalUrl(routePath: string): string {
  const configuredSite = import.meta.env.VITE_SITE_URL?.replace(/\/+$/, '');
  const basePath = import.meta.env.BASE_URL.replace(/\/+$/, '');
  const normalizedRoute =
    routePath === '/' ? '/' : `/${routePath.replace(/^\/+|\/+$/g, '')}/`;

  if (configuredSite) {
    return `${configuredSite}${normalizedRoute}`;
  }
  return `${window.location.origin}${basePath}${normalizedRoute}`;
}

export function usePageMeta() {
  const location = useLocation();
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const matched = findRouteByPath(location.pathname);
    const appName = t('common.fileStation');

    const pageTitle = matched
      ? matched.path === '/'
        ? t(matched.titleKey)
        : `${t(matched.titleKey)} | ${appName}`
      : `${t('notFound.title')} | ${appName}`;

    const pageDesc = matched ? t(matched.descKey) : t('notFound.desc');
    // Match scripts/prerender.mjs by pointing unmatched 404 share URLs to the site root while removing rel="canonical".
    const canonicalUrl = buildCanonicalUrl(matched ? matched.path : '/');
    const ogLocale = getOgLocale(i18n.resolvedLanguage ?? i18n.language);

    document.title = pageTitle;
    setMetaContent('meta[name="description"]', pageDesc);
    setMetaContent('meta[property="og:title"]', pageTitle);
    setMetaContent('meta[property="og:description"]', pageDesc);
    setMetaContent('meta[property="og:url"]', canonicalUrl);
    setMetaContent('meta[property="og:locale"]', ogLocale);
    setMetaContent('meta[name="twitter:title"]', pageTitle);
    setMetaContent('meta[name="twitter:description"]', pageDesc);
    setMetaContent('meta[name="twitter:url"]', canonicalUrl);
    setMetaContent('meta[name="robots"]', matched ? DEFAULT_ROBOTS : 'noindex');

    const canonicalLink = document.querySelector('link[rel="canonical"]');
    if (matched) {
      if (canonicalLink) {
        canonicalLink.setAttribute('href', canonicalUrl);
      } else {
        const created = document.createElement('link');
        created.setAttribute('rel', 'canonical');
        created.setAttribute('href', canonicalUrl);
        document.head.appendChild(created);
      }
    } else if (canonicalLink) {
      canonicalLink.remove();
    }
  }, [location.pathname, i18n.resolvedLanguage, i18n.language, t]);
}

import { lazy } from 'react';

import {
  Binary,
  Braces,
  FileCog,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Link2,
  QrCode,
  Type,
} from 'lucide-react';

import HomePage from '@/pages/HomePage';
import routesMeta from '@/routes.meta.json';

import type { ParseKeys } from 'i18next';
import type { ComponentType } from 'react';

export type NavCategoryId = 'documents' | 'developer' | 'utilities';

export interface HomeCardMeta {
  titleKey: ParseKeys;
  descKey: ParseKeys;
  iconClassName: string;
  iconBgClassName: string;
}

export interface RouteMetaEntry {
  path: string;
  titleKey: ParseKeys;
  descKey: ParseKeys;
  navNameKey?: ParseKeys;
  category?: NavCategoryId;
}

export interface AppRoute extends RouteMetaEntry {
  icon?: ComponentType<{ className?: string }>;
  homeCard?: HomeCardMeta;
  component: ComponentType;
}

export interface NavCategoryMeta {
  id: NavCategoryId;
  nameKey: ParseKeys;
}

export const NAV_CATEGORIES: readonly NavCategoryMeta[] = [
  { id: 'documents', nameKey: 'nav.cat.documents' },
  { id: 'developer', nameKey: 'nav.cat.developer' },
  { id: 'utilities', nameKey: 'nav.cat.utilities' },
];

interface RouteBinding {
  icon?: ComponentType<{ className?: string }>;
  homeCard?: HomeCardMeta;
  component: ComponentType;
}

const ROUTE_BINDINGS: Record<string, RouteBinding> = {
  '/': {
    component: HomePage,
  },
  '/pdf-tools': {
    icon: FileText,
    homeCard: {
      titleKey: 'home.features.pdf.title',
      descKey: 'home.features.pdf.desc',
      iconClassName: 'text-blue-600 dark:text-blue-400',
      iconBgClassName: 'bg-blue-500/10',
    },
    component: lazy(() => import('@/pages/PdfTools')),
  },
  '/image-converter': {
    icon: ImageIcon,
    homeCard: {
      titleKey: 'home.features.image.title',
      descKey: 'home.features.image.desc',
      iconClassName: 'text-emerald-600 dark:text-emerald-400',
      iconBgClassName: 'bg-emerald-500/10',
    },
    component: lazy(() => import('@/pages/ImageConverter')),
  },
  '/extension-tools': {
    icon: FileCog,
    homeCard: {
      titleKey: 'home.features.extension.title',
      descKey: 'home.features.extension.desc',
      iconClassName: 'text-orange-600 dark:text-orange-400',
      iconBgClassName: 'bg-orange-500/10',
    },
    component: lazy(() => import('@/pages/ExtensionTools')),
  },
  '/base64-tool': {
    icon: Binary,
    homeCard: {
      titleKey: 'home.features.base64.title',
      descKey: 'home.features.base64.desc',
      iconClassName: 'text-cyan-700 dark:text-cyan-400',
      iconBgClassName: 'bg-cyan-500/10',
    },
    component: lazy(() => import('@/pages/Base64Tool')),
  },
  '/url-tool': {
    icon: Link2,
    homeCard: {
      titleKey: 'home.features.url.title',
      descKey: 'home.features.url.desc',
      iconClassName: 'text-blue-600 dark:text-blue-400',
      iconBgClassName: 'bg-blue-400/10',
    },
    component: lazy(() => import('@/pages/UrlTool')),
  },
  '/json-tool': {
    icon: Braces,
    homeCard: {
      titleKey: 'home.features.json.title',
      descKey: 'home.features.json.desc',
      iconClassName: 'text-amber-600 dark:text-yellow-400',
      iconBgClassName: 'bg-yellow-500/10',
    },
    component: lazy(() => import('@/pages/JsonTool')),
  },
  '/qr-generator': {
    icon: QrCode,
    homeCard: {
      titleKey: 'home.features.qr.title',
      descKey: 'home.features.qr.desc',
      iconClassName: 'text-pink-600 dark:text-pink-400',
      iconBgClassName: 'bg-pink-500/10',
    },
    component: lazy(() => import('@/pages/QrGenerator')),
  },
  '/pass-gen': {
    icon: KeyRound,
    homeCard: {
      titleKey: 'home.features.pass.title',
      descKey: 'home.features.pass.desc',
      iconClassName: 'text-red-600 dark:text-red-400',
      iconBgClassName: 'bg-red-500/10',
    },
    component: lazy(() => import('@/pages/PassGen')),
  },
  '/word-count': {
    icon: Type,
    homeCard: {
      titleKey: 'home.features.wordCountFeature.title',
      descKey: 'home.features.wordCountFeature.desc',
      iconClassName: 'text-indigo-600 dark:text-indigo-400',
      iconBgClassName: 'bg-indigo-500/10',
    },
    component: lazy(() => import('@/pages/WordCount')),
  },
  '/terms': {
    component: lazy(() => import('@/pages/Terms')),
  },
  '/privacy': {
    component: lazy(() => import('@/pages/Privacy')),
  },
  '/support': {
    component: lazy(() => import('@/pages/Support')),
  },
};

export const APP_ROUTES: readonly AppRoute[] = (
  routesMeta as readonly RouteMetaEntry[]
).map((entry) => {
  const binding = ROUTE_BINDINGS[entry.path];
  if (!binding) {
    throw new Error(`Missing component binding for route "${entry.path}"`);
  }
  return {
    ...entry,
    ...binding,
  };
});

export function normalizePathname(pathname: string): string {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return trimmed || '/';
}

export function findRouteByPath(pathname: string): AppRoute | undefined {
  const normalized = normalizePathname(pathname);
  return APP_ROUTES.find((route) => route.path === normalized);
}

export function getRoutesByCategory(categoryId: NavCategoryId): AppRoute[] {
  return APP_ROUTES.filter((route) => route.category === categoryId);
}

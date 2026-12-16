import { useRef } from 'react';

import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
  { code: 'ru', label: 'Русский' },
] as const;

export interface LanguageMenuProps {
  currentLang: string;
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (code: string) => void;
}

export function LanguageMenu({
  currentLang,
  isOpen,
  onToggle,
  onSelect,
}: LanguageMenuProps) {
  const { t } = useTranslation();
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls="language-menu"
        onClick={onToggle}
        className="flex items-center gap-2 rounded-lg p-2 transition-colors hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none dark:hover:text-white"
      >
        <Globe className="h-5 w-5" aria-hidden="true" />
        <span className="sr-only">{t('nav.selectLanguage')}: </span>
        <span className="uppercase">{currentLang}</span>
      </button>
      {isOpen && (
        <ul
          id="language-menu"
          className="absolute end-0 top-full isolate z-50 mt-2 min-w-32 rounded-xl border border-gray-200 bg-white py-2 shadow-lg dark:border-white/5 dark:bg-surface"
        >
          {LANGUAGES.map((lang) => {
            const isActive = currentLang === lang.code;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  aria-current={isActive ? 'true' : undefined}
                  lang={lang.code}
                  onClick={() => {
                    onSelect(lang.code);
                    // Restore keyboard focus to the trigger before the menu unmounts.
                    triggerRef.current?.focus();
                  }}
                  className="w-full px-4 py-2 text-start text-gray-700 transition-colors hover:bg-gray-50 focus-visible:bg-gray-100 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none focus-visible:ring-inset data-[active=true]:text-primary-700 dark:text-gray-300 dark:hover:bg-white/5 dark:focus-visible:bg-white/10 dark:data-[active=true]:text-primary-400"
                  data-active={isActive}
                >
                  {lang.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

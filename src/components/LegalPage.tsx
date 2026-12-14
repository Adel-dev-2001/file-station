import { useTranslation } from 'react-i18next';

import { ToolHeader } from '@/components/ToolHeader';
import { Card, CardContent } from '@/components/ui/Card';
import { formatLegalDate } from '@/lib/legalMeta';

import type { ParseKeys } from 'i18next';
import type { ReactNode } from 'react';

export interface LegalSection {
  readonly titleKey: ParseKeys;
  readonly bodyKey: ParseKeys;
}

export interface LegalPageProps {
  icon: ReactNode;
  iconClassName: string;
  titleKey: ParseKeys;
  lastUpdatedKey: ParseKeys;
  introKey: ParseKeys;
  sections: readonly LegalSection[];
}

export function LegalPage({
  icon,
  iconClassName,
  titleKey,
  lastUpdatedKey,
  introKey,
  sections,
}: LegalPageProps) {
  const { t, i18n } = useTranslation();
  const formattedDate = formatLegalDate(i18n.resolvedLanguage ?? i18n.language);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <ToolHeader
        icon={icon}
        iconClassName={iconClassName}
        title={t(titleKey)}
        description={t(lastUpdatedKey, { date: formattedDate })}
      />

      <Card>
        <CardContent className="space-y-8 pt-6 text-sm leading-relaxed text-gray-700 md:text-base dark:text-gray-300">
          <p>{t(introKey)}</p>

          {sections.map((section) => (
            <section key={section.titleKey} className="space-y-3">
              <h2 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
                {t(section.titleKey)}
              </h2>
              <p>{t(section.bodyKey)}</p>
            </section>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

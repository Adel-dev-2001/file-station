import { ShieldCheck } from 'lucide-react';

import { LegalPage } from '@/components/LegalPage';

import type { LegalSection } from '@/components/LegalPage';

const PRIVACY_SECTIONS: readonly LegalSection[] = [
  { titleKey: 'privacy.s1.title', bodyKey: 'privacy.s1.body' },
  { titleKey: 'privacy.s2.title', bodyKey: 'privacy.s2.body' },
  { titleKey: 'privacy.s3.title', bodyKey: 'privacy.s3.body' },
];

export default function Privacy() {
  return (
    <LegalPage
      icon={<ShieldCheck className="h-8 w-8" />}
      iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      titleKey="privacy.title"
      lastUpdatedKey="privacy.lastUpdated"
      introKey="privacy.intro"
      sections={PRIVACY_SECTIONS}
    />
  );
}

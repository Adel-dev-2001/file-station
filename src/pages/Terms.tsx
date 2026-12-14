import { Scale } from 'lucide-react';

import { LegalPage } from '@/components/LegalPage';

import type { LegalSection } from '@/components/LegalPage';

const TERMS_SECTIONS: readonly LegalSection[] = [
  { titleKey: 'terms.s1.title', bodyKey: 'terms.s1.body' },
  { titleKey: 'terms.s2.title', bodyKey: 'terms.s2.body' },
  { titleKey: 'terms.s3.title', bodyKey: 'terms.s3.body' },
];

export default function Terms() {
  return (
    <LegalPage
      icon={<Scale className="h-8 w-8" />}
      iconClassName="bg-blue-500/10 text-blue-600 dark:text-blue-400"
      titleKey="terms.title"
      lastUpdatedKey="terms.lastUpdated"
      introKey="terms.intro"
      sections={TERMS_SECTIONS}
    />
  );
}

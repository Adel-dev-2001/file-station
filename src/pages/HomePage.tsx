import {
  ArrowRight,
  Award,
  Download,
  MousePointerClick,
  ShieldCheck,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { useInViewReveal } from '@/hooks/useInViewReveal';
import { cn } from '@/lib/utils';
import { getRoutesByCategory, NAV_CATEGORIES } from '@/routes';

import type { ReactNode } from 'react';

interface RevealSectionProps {
  id?: string;
  tabIndex?: number;
  className?: string;
  children: ReactNode;
}

function RevealSection({
  id,
  tabIndex,
  className,
  children,
}: RevealSectionProps) {
  const { ref, revealed } = useInViewReveal<HTMLElement>();
  return (
    <section
      ref={ref}
      id={id}
      tabIndex={tabIndex}
      className={cn('reveal-section', revealed && 'is-revealed', className)}
    >
      {children}
    </section>
  );
}

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    Icon: MousePointerClick,
    titleKey: 'home.howItWorks.step1Title',
    descKey: 'home.howItWorks.step1Desc',
  },
  {
    step: 2,
    Icon: UploadCloud,
    titleKey: 'home.howItWorks.step2Title',
    descKey: 'home.howItWorks.step2Desc',
  },
  {
    step: 3,
    Icon: Download,
    titleKey: 'home.howItWorks.step3Title',
    descKey: 'home.howItWorks.step3Desc',
  },
] as const;

const WHY_ITEMS = [
  {
    Icon: ShieldCheck,
    titleKey: 'home.why.secureTitle',
    descKey: 'home.why.secureDesc',
  },
  {
    Icon: Zap,
    titleKey: 'home.why.fastTitle',
    descKey: 'home.why.fastDesc',
  },
  {
    Icon: Award,
    titleKey: 'home.why.freeTitle',
    descKey: 'home.why.freeDesc',
  },
] as const;

const FAQ_ITEMS = [
  { qKey: 'home.faq.q1', aKey: 'home.faq.a1' },
  { qKey: 'home.faq.q2', aKey: 'home.faq.a2' },
  { qKey: 'home.faq.q3', aKey: 'home.faq.a3' },
] as const;

export default function HomePage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-24 pb-16">
      <section className="space-y-6 pt-12 text-center">
        <div className="mb-4 inline-flex items-center justify-center rounded-full border border-primary-500/20 bg-primary-500/10 px-4 py-2 text-sm font-semibold tracking-wide text-primary-700 dark:text-primary-400">
          {t('home.tag')}
        </div>
        <h1 className="text-4xl leading-tight font-black tracking-tight text-gray-900 md:text-6xl lg:text-7xl dark:text-white">
          {t('home.title1')} <br className="hidden md:block" />{' '}
          <span className="bg-gradient-to-r from-primary-500 to-primary-700 bg-clip-text text-transparent dark:from-primary-400 dark:to-primary-600">
            {t('home.title2')}
          </span>
        </h1>
        <p className="mx-auto max-w-2xl text-lg leading-relaxed text-gray-600 md:text-xl dark:text-gray-400">
          {t('home.subtitle')}
        </p>
      </section>

      <div className="space-y-20">
        {NAV_CATEGORIES.map((category, index) => {
          const tools = getRoutesByCategory(category.id);
          return (
            <RevealSection
              key={category.id}
              className={cn('space-y-8', index > 0 && 'below-fold-section')}
            >
              <div className="flex items-center gap-4">
                <h2 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">
                  {t(category.nameKey)}
                </h2>
                <div className="mt-2 h-px flex-1 bg-gray-200 dark:bg-white/10" />
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {tools.map((tool) => {
                  const IconComponent = tool.icon;
                  const card = tool.homeCard;
                  return (
                    <div key={tool.path}>
                      <Link
                        to={tool.path}
                        className="group block h-full rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      >
                        <Card className="h-full bg-white transition-all duration-300 hover:border-primary-500/30 hover:bg-gray-50 dark:bg-surface dark:hover:bg-white/[0.02]">
                          <CardHeader>
                            <div
                              className={cn(
                                'mb-4 flex h-16 w-16 items-center justify-center rounded-full transition-transform group-hover:scale-110',
                                card?.iconBgClassName,
                              )}
                              aria-hidden="true"
                            >
                              {IconComponent && (
                                <IconComponent
                                  className={cn('h-8 w-8', card?.iconClassName)}
                                />
                              )}
                            </div>
                            <CardTitle className="text-2xl tracking-tight transition-colors group-hover:text-primary-600 dark:group-hover:text-primary-400">
                              {t(card?.titleKey ?? tool.titleKey)}
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <CardDescription className="text-base leading-relaxed text-gray-600 dark:text-gray-400">
                              {t(card?.descKey ?? tool.descKey)}
                            </CardDescription>
                            <div className="mt-8 flex items-center text-sm font-bold text-primary-700 dark:text-primary-400">
                              <span>{t('common.startUsing')}</span>
                              <ArrowRight
                                className="ms-2 h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                                aria-hidden="true"
                              />
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </RevealSection>
          );
        })}
      </div>

      <RevealSection className="below-fold-section pt-4">
        <h2 className="mb-14 text-center text-3xl font-black text-gray-900 md:text-4xl dark:text-white">
          {t('home.howItWorks.title')}
        </h2>
        <div className="relative grid grid-cols-1 gap-12 md:grid-cols-3">
          <div className="absolute start-[15%] top-10 -z-10 hidden h-0.5 w-[70%] bg-gradient-to-r from-transparent via-primary-500/30 to-transparent md:block" />

          {HOW_IT_WORKS_STEPS.map(({ step, Icon, titleKey, descKey }) => (
            <div key={step} className="space-y-6 text-center">
              <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-gray-200 bg-white text-primary-600 shadow-xl dark:border-white/10 dark:bg-surface-raised dark:text-primary-400">
                <span className="absolute -end-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">
                  {step}
                </span>
                <Icon className="h-10 w-10" aria-hidden="true" />
              </div>
              <div>
                <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
                  {t(titleKey)}
                </h3>
                <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                  {t(descKey)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </RevealSection>

      <RevealSection className="below-fold-section rounded-3xl border border-gray-200 bg-white p-8 md:p-12 dark:border-white/5 dark:bg-white/[0.01]">
        <h2 className="mb-14 text-center text-3xl font-black text-gray-900 md:text-4xl dark:text-white">
          {t('home.why.title')}
        </h2>
        <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
          {WHY_ITEMS.map(({ Icon, titleKey, descKey }) => (
            <div key={titleKey} className="space-y-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400">
                <Icon className="h-8 w-8" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t(titleKey)}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t(descKey)}
              </p>
            </div>
          ))}
        </div>
      </RevealSection>

      <RevealSection
        id="faq"
        tabIndex={-1}
        className="below-fold-section mx-auto max-w-3xl scroll-mt-24 pt-4 outline-none"
      >
        <h2 className="mb-10 text-center text-3xl font-black text-gray-900 dark:text-white">
          {t('home.faq.title')}
        </h2>
        <div className="space-y-6">
          {FAQ_ITEMS.map(({ qKey, aKey }) => (
            <div
              key={qKey}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-surface"
            >
              <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">
                {t(qKey)}
              </h3>
              <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                {t(aKey)}
              </p>
            </div>
          ))}
        </div>
      </RevealSection>
    </div>
  );
}

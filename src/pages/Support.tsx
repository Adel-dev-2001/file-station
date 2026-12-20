import { ArrowRight, Info, LifeBuoy, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { ToolHeader } from '@/components/ToolHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Card, CardContent } from '@/components/ui/Card';

export default function Support() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <ToolHeader
        icon={<LifeBuoy className="h-8 w-8" />}
        iconClassName="bg-purple-500/10 text-purple-600 dark:text-purple-400"
        title={t('support.title')}
        description={t('support.desc')}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="h-full">
          <CardContent className="flex h-full flex-col items-center space-y-4 pt-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400">
              <Info className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
              {t('support.faqTitle')}
            </h2>
            <p className="mb-4 flex-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
              {t('support.faqDesc')}
            </p>
            <Link
              to="/#faq"
              className={buttonVariants({
                variant: 'outline',
                className: 'w-full',
              })}
            >
              {t('support.viewFaq')}
              <ArrowRight
                className="ms-2 h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
            </Link>
          </CardContent>
        </Card>

        <Card className="h-full border-primary-500/20 bg-primary-500/5">
          <CardContent className="flex h-full flex-col items-center space-y-4 pt-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400">
              <Mail className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
              {t('support.contactTitle')}
            </h2>
            <p className="mb-4 flex-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
              {t('support.contactDesc')}
            </p>
            <a
              href="https://github.com/Adel-dev-2001/file-station/issues"
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className={buttonVariants({ className: 'w-full' })}
            >
              {t('support.githubIssues')}
            </a>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

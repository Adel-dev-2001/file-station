import { ArrowLeft, FileQuestion } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { ToolHeader } from '@/components/ToolHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center space-y-8 py-12 text-center">
      <ToolHeader
        icon={<FileQuestion className="h-8 w-8" />}
        iconClassName="bg-primary-500/10 text-primary-600 dark:text-primary-400"
        title={t('notFound.heading')}
        description={t('notFound.desc')}
      />
      <Link to="/" className={buttonVariants({ size: 'lg' })}>
        <ArrowLeft className="me-2 h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        {t('notFound.backHome')}
      </Link>
    </div>
  );
}

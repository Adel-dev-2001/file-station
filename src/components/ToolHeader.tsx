import { cn } from '@/lib/utils';

import type { ReactNode } from 'react';

export interface ToolHeaderProps {
  icon: ReactNode;
  iconClassName: string;
  title: string;
  description: string;
}

export function ToolHeader({
  icon,
  iconClassName,
  title,
  description,
}: ToolHeaderProps) {
  return (
    <div className="space-y-3 text-center">
      <div
        className={cn(
          'mx-auto flex h-16 w-16 items-center justify-center rounded-2xl',
          iconClassName,
        )}
        aria-hidden="true"
      >
        {icon}
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
        {title}
      </h1>
      <p className="mx-auto max-w-2xl text-gray-600 dark:text-gray-400">
        {description}
      </p>
    </div>
  );
}

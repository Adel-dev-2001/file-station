import { cn } from '@/lib/utils';

export type ButtonVariant =
  'default' | 'outline' | 'ghost' | 'secondary' | 'danger';
export type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';

export interface ButtonVariantOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function buttonVariants({
  variant = 'default',
  size = 'default',
  className,
}: ButtonVariantOptions = {}): string {
  return cn(
    'inline-flex items-center justify-center rounded-lg text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 dark:focus-visible:ring-offset-surface',
    {
      'bg-primary-600 text-white shadow-sm hover:bg-primary-700':
        variant === 'default',
      'bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/20':
        variant === 'secondary',
      'border border-gray-200 bg-white text-gray-900 hover:bg-gray-50 dark:border-white/5 dark:bg-surface dark:text-white dark:hover:bg-white/5':
        variant === 'outline',
      'text-gray-900 hover:bg-gray-100 dark:text-white dark:hover:bg-white/5':
        variant === 'ghost',
      'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-500/20 dark:text-red-400 dark:hover:bg-red-500/30':
        variant === 'danger',
      'h-10 px-4 py-2': size === 'default',
      'h-9 rounded-md px-3': size === 'sm',
      'h-12 rounded-lg px-8 text-base': size === 'lg',
      'h-10 w-10': size === 'icon',
    },
    className,
  );
}

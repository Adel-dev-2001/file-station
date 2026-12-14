import { cn } from '@/lib/utils';

import type { HTMLAttributes, Ref } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

export interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  ref?: Ref<HTMLHeadingElement>;
}

export interface CardDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  ref?: Ref<HTMLParagraphElement>;
}

export function Card({ ref, className, ...props }: CardProps) {
  return (
    <div
      ref={ref}
      className={cn(
        'overflow-hidden rounded-3xl border border-gray-200 bg-white text-gray-900 shadow-[0_4px_12px_rgba(0,0,0,0.05)] dark:border-white/5 dark:bg-surface dark:text-white dark:shadow-[0_4px_12px_rgba(0,0,0,0.2)]',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ ref, className, ...props }: CardProps) {
  return (
    <div
      ref={ref}
      className={cn('flex flex-col space-y-1.5 p-6', className)}
      {...props}
    />
  );
}

export function CardTitle({
  ref,
  className,
  children,
  ...props
}: CardTitleProps) {
  return (
    <h3
      ref={ref}
      className={cn('text-xl leading-none font-bold tracking-tight', className)}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({
  ref,
  className,
  ...props
}: CardDescriptionProps) {
  return (
    <p
      ref={ref}
      className={cn(
        'text-sm leading-relaxed text-gray-600 dark:text-gray-400',
        className,
      )}
      {...props}
    />
  );
}

export function CardContent({ ref, className, ...props }: CardProps) {
  return <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />;
}

export function CardFooter({ ref, className, ...props }: CardProps) {
  return (
    <div
      ref={ref}
      className={cn('flex items-center p-6 pt-0', className)}
      {...props}
    />
  );
}

import { TEXT_TOOL_LIMITS } from '@/lib/textLimits';
import { cn } from '@/lib/utils';

import type { Ref, TextareaHTMLAttributes } from 'react';

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: Ref<HTMLTextAreaElement>;
  invalid?: boolean;
  focusClassName?: string;
  disableWrapOnLargeInput?: boolean;
}

export function TextArea({
  ref,
  className,
  invalid = false,
  focusClassName = 'focus-visible:border-primary-500 focus-visible:ring-primary-500',
  disableWrapOnLargeInput = false,
  wrap,
  value,
  ...props
}: TextAreaProps) {
  // Disable soft-wrapping on very large inputs to avoid multi-second Blink layout freezes on long unbroken strings.
  const isOversized =
    disableWrapOnLargeInput &&
    typeof value === 'string' &&
    value.length > TEXT_TOOL_LIMITS.maxDisplayChars;

  return (
    <textarea
      ref={ref}
      value={value}
      wrap={
        isOversized
          ? 'off'
          : (wrap ?? (disableWrapOnLargeInput ? 'soft' : undefined))
      }
      aria-invalid={invalid || undefined}
      className={cn(
        'w-full rounded-xl border bg-white px-4 py-3 text-gray-900 transition-shadow placeholder:text-gray-500 focus-visible:ring-2 focus-visible:outline-none dark:bg-surface dark:text-white dark:placeholder:text-gray-400',
        invalid
          ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500'
          : cn('border-gray-200 dark:border-white/10', focusClassName),
        isOversized && 'overflow-x-auto whitespace-pre',
        className,
      )}
      {...props}
    />
  );
}

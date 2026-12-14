import { cn } from '@/lib/utils';

import type { CSSProperties, InputHTMLAttributes } from 'react';

export type SliderAccent = 'primary' | 'red' | 'pink' | 'emerald';

const ACCENT_COLORS: Record<SliderAccent, string> = {
  primary: 'var(--color-primary-600)',
  red: 'var(--color-red-600)',
  pink: 'var(--color-pink-600)',
  emerald: 'var(--color-emerald-600)',
};

export interface RangeSliderProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange' | 'min' | 'max' | 'step'
> {
  min: number;
  max: number;
  step?: number;
  value: number;
  accent?: SliderAccent;
  onChange: (value: number) => void;
}

export function RangeSlider({
  min,
  max,
  step = 1,
  value,
  accent = 'primary',
  onChange,
  className,
  style,
  ...props
}: RangeSliderProps) {
  const clamped = Math.min(max, Math.max(min, value));
  const percent = max > min ? ((clamped - min) / (max - min)) * 100 : 0;

  const sliderStyle = {
    ...style,
    '--value': `${percent}%`,
    '--slider-accent': ACCENT_COLORS[accent],
  } as CSSProperties;

  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={clamped}
      onChange={(e) => onChange(Number(e.target.value))}
      style={sliderStyle}
      className={cn('range-slider', className)}
      {...props}
    />
  );
}

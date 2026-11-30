import type { ButtonHTMLAttributes } from 'react';

import { cn } from '@/utils/cn';

export type TButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger';
export type TButtonSize = 'sm' | 'md' | 'lg';

export interface IButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: TButtonVariant;
  size?: TButtonSize;
}

const VARIANT_CLASSES: Record<TButtonVariant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-700 active:bg-primary-800',
  outline: 'border-2 border-primary text-primary hover:bg-primary/10',
  ghost: 'text-primary hover:bg-primary/10',
  danger: 'bg-error text-white hover:bg-error/90',
};

const SIZE_CLASSES: Record<TButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-base',
  lg: 'px-6 py-3 text-lg font-semibold',
};

/** Button — the single variant-based button for the app. Reuse it; don't hand-roll button classes. */
export default function Button({ variant = 'primary', size = 'md', className, type = 'button', ...rest }: IButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all duration-200 ease-in-out',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        'hover:scale-[1.02] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...rest}
    />
  );
}

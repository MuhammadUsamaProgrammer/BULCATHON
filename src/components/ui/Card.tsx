import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Interactive cards darken their border and lift slightly on hover. */
  interactive?: boolean;
}

export function Card({ interactive = false, className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'relative rounded-[var(--radius-card)] border border-border bg-surface shadow-[var(--shadow-card)]',
        interactive &&
          'transition-[border-color,box-shadow,transform] duration-200 ease-out focus-within:border-ink/40 hover:-translate-y-0.5 hover:border-ink/30 hover:shadow-[var(--shadow-raised)] motion-reduce:hover:translate-y-0',
        className,
      )}
      {...rest}
    />
  );
}

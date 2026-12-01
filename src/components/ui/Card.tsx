import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Adds a restrained glow on hover for interactive cards. */
  interactive?: boolean;
}

export function Card({ interactive = false, className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'relative rounded-[var(--radius-card)] border border-line bg-surface/80 shadow-[var(--shadow-card)]',
        interactive &&
          'transition duration-300 ease-out focus-within:border-violet/60 hover:-translate-y-0.5 hover:border-violet/60 hover:shadow-[var(--shadow-glow-violet)] motion-reduce:hover:translate-y-0',
        className,
      )}
      {...rest}
    />
  );
}

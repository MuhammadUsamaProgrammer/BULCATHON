import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface SectionHeadingProps {
  id?: string;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: 'left' | 'center';
  /** Heading level; sections default to h2. */
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = 'left',
  as: Heading = 'h2',
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn('max-w-3xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow && (
        <p className="mb-3 font-display text-xs font-semibold tracking-[0.25em] text-cyan uppercase">
          {eyebrow}
        </p>
      )}
      <Heading
        id={id}
        className={cn(
          'font-bold text-fg',
          Heading === 'h1' ? 'text-4xl sm:text-5xl lg:text-6xl' : 'text-3xl sm:text-4xl',
        )}
      >
        {title}
      </Heading>
      {description && <div className="mt-4 text-base text-fg-muted sm:text-lg">{description}</div>}
    </div>
  );
}

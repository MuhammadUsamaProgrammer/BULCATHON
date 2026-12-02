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

/** Eyebrow, heading and optional description with consistent rhythm. */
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
      {eyebrow && <Eyebrow className="mb-4">{eyebrow}</Eyebrow>}
      <Heading
        id={id}
        className={cn(
          'font-bold tracking-[-0.03em] text-ink',
          Heading === 'h1'
            ? 'text-[2.5rem] leading-[1.05] sm:text-5xl lg:text-[3.5rem]'
            : 'text-[2rem] leading-[1.08] sm:text-[2.5rem]',
        )}
      >
        {title}
      </Heading>
      {description && (
        <div className="mt-4 text-[1.0625rem] leading-relaxed text-ink-secondary sm:text-lg">
          {description}
        </div>
      )}
    </div>
  );
}

/** Short label above a heading: a small angled mark plus sentence-case text. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'flex items-center gap-2.5 text-sm font-semibold text-ink-secondary',
        className,
      )}
    >
      <span aria-hidden className="h-3 w-5 bg-accent-mark [--notch:0.5rem] notch" />
      {children}
    </p>
  );
}

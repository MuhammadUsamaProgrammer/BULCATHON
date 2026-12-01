import type { ReactNode } from 'react';
import { Container } from '@/components/ui/Container';
import { cn } from '@/lib/cn';

export interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Page-level header holding the page's single H1. */
export function PageHeader({ eyebrow, title, description, children, className }: PageHeaderProps) {
  return (
    <section className={cn('relative overflow-hidden border-b border-line/60', className)}>
      <div aria-hidden className="absolute inset-0 bg-circuit" />
      <div
        aria-hidden
        className="absolute -top-32 right-[-10%] size-[28rem] rounded-full bg-violet/20 blur-3xl"
      />
      <Container className="relative py-14 sm:py-20">
        {eyebrow && (
          <p className="mb-3 font-display text-xs font-semibold tracking-[0.25em] text-cyan uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="max-w-4xl text-4xl font-bold text-fg sm:text-5xl lg:text-6xl">{title}</h1>
        {description && (
          <div className="mt-5 max-w-2xl text-base text-fg-muted sm:text-lg">{description}</div>
        )}
        {children && <div className="mt-8">{children}</div>}
      </Container>
    </section>
  );
}

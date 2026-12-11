import type { ReactNode } from 'react';
import { Container } from '@/components/ui/Container';
import { Eyebrow } from '@/components/ui/SectionHeading';
import { cn } from '@/lib/cn';

export interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Page-level header holding the page's single H1, in the editorial style. */
export function PageHeader({ eyebrow, title, description, children, className }: PageHeaderProps) {
  return (
    <section className={cn('relative overflow-hidden border-b border-border', className)}>
      <Container className="relative py-14 sm:py-20">
        {eyebrow && <Eyebrow className="mb-5">{eyebrow}</Eyebrow>}
        <h1 className="max-w-4xl text-[2.5rem] leading-[1.02] font-extrabold tracking-[-0.04em] text-ink sm:text-6xl lg:text-[4.25rem]">
          {title}
        </h1>
        {description && (
          <div className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-ink-secondary sm:text-lg">
            {description}
          </div>
        )}
        {children && <div className="mt-8">{children}</div>}
      </Container>
    </section>
  );
}

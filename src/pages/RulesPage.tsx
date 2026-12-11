import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Container } from '@/components/ui/Container';
import { resolveContentTokens } from '@/domain/content';
import { useEventContent } from '@/hooks/useEventContent';

/**
 * General rules, verbatim from the official brief, each with a stable anchor
 * (`/rules#integrity`) so competition pages can link to them.
 */
export function RulesPage() {
  const { content } = useEventContent();
  const rules = content.generalRules;

  return (
    <>
      <PageMeta
        title="Rules"
        description="General rules for every BULCATHON 2026 competition: eligibility, entry, fees, integrity, conduct and decisions."
      />
      <PageHeader
        eyebrow="General rules"
        title="Rules"
        description="These rules apply to every competition. Where a competition's own rules differ, its own rules apply."
      />
      <Container className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
        <nav
          aria-label="Rules contents"
          className="lg:sticky lg:top-[calc(var(--header-height)+2rem)] lg:self-start"
        >
          <p className="text-sm font-semibold text-ink-secondary">On this page</p>
          <ol className="mt-3 grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-1">
            {rules.map((rule, index) => (
              <li key={rule.id}>
                <a
                  href={`#${rule.id}`}
                  className="inline-flex min-h-10 items-center gap-2 text-[0.9375rem] text-ink-secondary hover:text-ink"
                >
                  <span className="w-5 text-ink-muted tabular">{index + 1}</span>
                  {rule.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div>
          <ol className="divide-y divide-border border-y border-border">
            {rules.map((rule, index) => (
              <li
                key={rule.id}
                className="grid gap-2 py-7 sm:grid-cols-[4rem_minmax(0,1fr)] sm:gap-6"
              >
                <span
                  aria-hidden
                  className="font-display text-[2rem] leading-none font-extrabold tracking-[-0.04em] text-ink-muted tabular"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <section aria-labelledby={rule.id}>
                  <h2
                    id={rule.id}
                    className="text-[1.375rem] font-bold tracking-[-0.02em] text-ink"
                  >
                    {rule.title}
                  </h2>
                  <p className="mt-2 max-w-[44rem] text-[1.0625rem] leading-relaxed text-ink-secondary">
                    {resolveContentTokens(rule.text, content)}
                  </p>
                </section>
              </li>
            ))}
          </ol>
          <Link
            to="/competitions"
            className="mt-8 inline-flex min-h-11 items-center gap-2 font-semibold text-link hover:text-ink"
          >
            See each competition&apos;s own rules
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </Container>
    </>
  );
}

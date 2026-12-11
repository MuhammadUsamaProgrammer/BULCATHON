import { ArrowRight, Mail } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageMeta } from '@/components/layout/PageMeta';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { Notice } from '@/components/ui/Notice';
import { resolveContentTokens } from '@/domain/content';
import {
  formatLegalDate,
  LEGAL_SCOPE_LABELS,
  type LegalBlock,
  type LegalDocument,
} from '@/domain/legal';
import { useEventContent } from '@/hooks/useEventContent';
import type { EventContent } from '@/domain/types';

const INLINE = /\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`/g;
const linkClass = 'font-medium text-link underline decoration-1 underline-offset-4 hover:text-ink';

/** Renders `[label](href)` links and `` `code` `` inside otherwise plain text. */
function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, label = '', href = '', code] = match;
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = match.index;
    if (code !== undefined) {
      nodes.push(
        <code key={key} className="font-mono text-[0.9em] wrap-anywhere text-ink">
          {code}
        </code>,
      );
    } else if (href.startsWith('/')) {
      nodes.push(
        <Link key={key} to={href} className={linkClass}>
          {label}
        </Link>,
      );
    } else {
      nodes.push(
        <a key={key} href={href} className={linkClass}>
          {label}
        </a>,
      );
    }
    last = match.index + whole.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function Pending({ children }: { children: ReactNode }) {
  return (
    <p className="max-w-[44rem] rounded-[var(--radius-control)] border border-dashed border-warning/40 bg-warning-soft px-4 py-3 text-[0.9375rem] leading-relaxed text-ink-secondary">
      <strong className="font-semibold text-warning">To be confirmed by the organizers: </strong>
      {children}
    </p>
  );
}

function Block({ block, content }: { block: LegalBlock; content: EventContent }) {
  const inline = (text: string) => renderInline(resolveContentTokens(text, content));
  switch (block.kind) {
    case 'paragraph':
      return (
        <p className="max-w-[44rem] text-[1.0625rem] leading-relaxed text-ink-secondary">
          {inline(block.text)}
        </p>
      );
    case 'subheading':
      return <h3 className="pt-3 text-lg font-semibold text-ink">{block.text}</h3>;
    case 'list':
      return (
        <ul className="max-w-[44rem] list-disc space-y-2.5 pl-5 text-[1.0625rem] leading-relaxed text-ink-secondary marker:text-ink-muted">
          {block.items.map((item) => {
            const entry = typeof item === 'string' ? { text: item } : item;
            return (
              <li key={entry.text} className="pl-1">
                {entry.term && <span className="block font-semibold text-ink">{entry.term}</span>}
                {inline(entry.text)}
              </li>
            );
          })}
        </ul>
      );
    case 'pending':
      return <Pending>{inline(block.text)}</Pending>;
    case 'contact': {
      const email = content.event.contact.email;
      if (!email) return <Pending>{block.pendingText}</Pending>;
      return (
        <p className="flex max-w-[44rem] items-center gap-2 text-[1.0625rem] text-ink-secondary">
          <Mail aria-hidden className="size-5 shrink-0 text-accent-mark" />
          <a href={`mailto:${email}`} className={linkClass}>
            {email}
          </a>
        </p>
      );
    }
  }
}

export interface LegalDocumentViewProps {
  document: LegalDocument;
  /** The companion legal page, linked at the end. */
  related: { label: string; to: string };
}

/**
 * A legal document in the editorial style of the rules page: numbered
 * sections, a contents list that sticks beside the text on wide screens, and
 * a measure of about 70 characters. Drafts say so before the first section.
 */
export function LegalDocumentView({ document, related }: LegalDocumentViewProps) {
  const { content } = useEventContent();
  const draft = document.status === 'draft';
  const contentsId = `${document.id}-contents`;

  return (
    <>
      <PageMeta title={document.title} description={document.summary} />
      <PageHeader eyebrow="Legal" title={document.title} description={document.summary}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-secondary">
          {draft ? (
            <>
              <Badge tone="warning">Draft for organizer approval</Badge>
              <span>Prepared {formatLegalDate(document.preparedOn)}</span>
            </>
          ) : (
            document.effectiveDate && (
              <span>Effective {formatLegalDate(document.effectiveDate)}</span>
            )
          )}
        </p>
      </PageHeader>

      <Container className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
        <nav
          aria-labelledby={contentsId}
          className="lg:sticky lg:top-[calc(var(--header-height)+2rem)] lg:self-start"
        >
          <p id={contentsId} className="text-sm font-semibold text-ink-secondary">
            On this page
          </p>
          <ol className="mt-3 grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-1">
            {document.sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="inline-flex min-h-10 items-center gap-2 py-1 text-[0.9375rem] leading-snug text-ink-secondary hover:text-ink"
                >
                  <span className="w-5 shrink-0 text-ink-muted tabular">{index + 1}</span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0">
          {draft && (
            <Notice
              tone="warning"
              title="Draft, not yet approved by the organizers"
              className="mb-8 max-w-[44rem]"
            >
              Text marked “To be confirmed by the organizers” is a decision that has not been made
              yet. This draft takes effect only after the organizers approve it.
            </Notice>
          )}
          <ol className="divide-y divide-border border-y border-border">
            {document.sections.map((section, index) => (
              <li
                key={section.id}
                className="grid gap-2 py-8 sm:grid-cols-[4rem_minmax(0,1fr)] sm:gap-6"
              >
                <span
                  aria-hidden
                  className="font-display text-[2rem] leading-none font-extrabold tracking-[-0.04em] text-ink-muted tabular"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <section aria-labelledby={section.id} className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h2
                      id={section.id}
                      className="text-[1.375rem] font-bold tracking-[-0.02em] text-ink"
                    >
                      {section.title}
                    </h2>
                    {section.scope && (
                      <Badge tone={section.scope === 'now' ? 'success' : 'neutral'}>
                        {LEGAL_SCOPE_LABELS[section.scope]}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-3 space-y-4">
                    {section.blocks.map((block, blockIndex) => (
                      <Block key={blockIndex} block={block} content={content} />
                    ))}
                  </div>
                </section>
              </li>
            ))}
          </ol>
          <Link
            to={related.to}
            className="mt-8 inline-flex min-h-11 items-center gap-2 font-semibold text-link hover:text-ink"
          >
            Read the {related.label}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </Container>
    </>
  );
}

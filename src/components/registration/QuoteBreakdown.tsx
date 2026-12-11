import { formatPKR } from '@/domain/money';
import type { Quote } from '@/domain/registration/types';

/** Line-item fee breakdown with total, as returned by the fee engine. */
export function QuoteBreakdown({ quote }: { quote: Quote }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <table className="w-full text-sm">
        <caption className="sr-only">Fee breakdown</caption>
        <thead className="bg-surface-2/80 text-left text-xs text-fg-subtle">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-medium">
              Item
            </th>
            <th scope="col" className="px-4 py-2.5 text-right font-medium">
              Amount
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {quote.lines.map((line) => (
            <tr key={`${line.kind}-${line.label}`}>
              <td className="px-4 py-3 text-fg-muted">{line.label}</td>
              <td
                className={
                  line.kind === 'discount'
                    ? 'px-4 py-3 text-right font-medium whitespace-nowrap text-success'
                    : 'px-4 py-3 text-right font-medium whitespace-nowrap text-fg'
                }
              >
                {line.kind === 'social_included'
                  ? 'Included'
                  : line.kind === 'discount'
                    ? `−${formatPKR(-line.amount)}`
                    : formatPKR(line.amount)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-line-strong bg-surface-2/60">
          {quote.discount && (
            <tr>
              <th scope="row" className="px-4 pt-3 text-left font-medium text-fg-muted">
                Subtotal before discount
              </th>
              <td className="px-4 pt-3 text-right whitespace-nowrap text-fg-muted">
                {formatPKR(quote.discount.subtotal)}
              </td>
            </tr>
          )}
          <tr>
            <th scope="row" className="px-4 py-3 text-left font-semibold text-fg">
              Total due
            </th>
            <td className="px-4 py-3 text-right font-display text-xl font-bold whitespace-nowrap text-fg">
              {formatPKR(quote.total)}
            </td>
          </tr>
        </tfoot>
      </table>
      {quote.feeBasis && (
        <p className="border-t border-line px-4 py-2 text-xs text-fg-subtle">
          Fee basis: {quote.feeBasis}
        </p>
      )}
    </div>
  );
}

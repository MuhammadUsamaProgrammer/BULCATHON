import type { RegistrationRecord, SenderAccountDetails } from './types';

/** `1234` → `•••• 1234`. Only the last four digits are ever collected. */
export function maskAccountLast4(last4: string): string {
  return last4 ? `•••• ${last4}` : '';
}

/** One-line description of who paid, e.g. "Demo Bank •••• 0042". */
export function describeSender(sender: SenderAccountDetails): string {
  return [sender.provider, maskAccountLast4(sender.accountLast4)].filter(Boolean).join(' ');
}

/**
 * How a record's payment is identified: sender details, or the transaction ID
 * on records made before the revision.
 */
export function paymentReference(payment: RegistrationRecord['payment']): string {
  if (payment.sender) {
    return `${describeSender(payment.sender)} (${payment.sender.accountHolder})`;
  }
  return payment.transactionId ? `Transaction ID ${payment.transactionId} (legacy)` : '';
}

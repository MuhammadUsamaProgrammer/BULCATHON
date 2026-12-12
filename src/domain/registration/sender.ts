import type { RegistrationRecord, SenderAccountDetails } from './types';

/** One-line description of a payment, e.g. "Ali Khan · Txn 123456" (legacy records add the amount typed). */
export function describeSender(sender: SenderAccountDetails): string {
  const paid = sender.paidAmount
    ? `Rs ${Number(sender.paidAmount).toLocaleString('en-PK')} paid`
    : '';
  return [sender.senderName, `Txn ${sender.transactionId}`, paid].filter(Boolean).join(' · ');
}

/** Legacy records only: `true` when the amount the participant typed differs from the total due. */
export function paidAmountMismatch(sender: SenderAccountDetails, total: number): boolean {
  return Boolean(sender.paidAmount) && Number(sender.paidAmount) !== total;
}

/**
 * How a record's payment is identified: sender details, or the transaction ID
 * on records made before the revision.
 */
export function paymentReference(payment: RegistrationRecord['payment']): string {
  if (payment.sender) return describeSender(payment.sender);
  return payment.transactionId ? `Transaction ID ${payment.transactionId} (legacy)` : '';
}

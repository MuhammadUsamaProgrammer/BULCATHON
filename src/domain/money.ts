import type { AmountPKR } from './types';

const groupFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** Formats an integer PKR amount as `Rs 1,000`. Free amounts read `Free`. */
export function formatPKR(amount: AmountPKR, options: { zeroAsFree?: boolean } = {}): string {
  if (!Number.isInteger(amount)) {
    throw new RangeError(`PKR amounts must be integers, received ${amount}`);
  }
  if (amount === 0 && options.zeroAsFree) {
    return 'Free';
  }
  return `Rs ${groupFormatter.format(amount)}`;
}

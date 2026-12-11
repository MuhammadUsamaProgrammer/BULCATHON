import { Check, Copy, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { IS_LIVE_MODE } from '@/app/dataMode';
import { Button } from '@/components/ui/Button';
import { ImageFileField, TextField } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import { formatPKR } from '@/domain/money';
import type { PaymentMethod } from '@/domain/types';
import type { SenderAccountDetails } from '@/domain/registration/types';
import type { StepProps } from './types';

/** Copies an account number, with a visible and announced confirmation. */
function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(
          () => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          },
          () => setCopied(false),
        );
      }}
      leadingIcon={
        copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />
      }
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
    >
      {copied ? 'Copied' : 'Copy'}
    </Button>
  );
}

function AccountCard({ method }: { method: PaymentMethod }) {
  return (
    <li className="rounded-xl border border-line p-4">
      <p className="font-medium text-fg">{method.label}</p>
      <dl className="mt-2 space-y-1.5 text-sm">
        {method.bankName && (
          <div>
            <dt className="text-fg-muted">Bank</dt>
            <dd className="font-medium text-fg">{method.bankName}</dd>
          </div>
        )}
        <div>
          <dt className="text-fg-muted">Account title</dt>
          <dd className="font-medium text-fg">{method.accountTitle}</dd>
        </div>
        <div>
          <dt className="text-fg-muted">Account number</dt>
          <dd className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-base font-semibold tracking-wide wrap-anywhere text-fg">
              {method.accountNumber}
            </span>
            <CopyButton value={method.accountNumber} label="account number" />
          </dd>
        </div>
      </dl>
      {method.instructions && <p className="mt-2 text-sm text-fg-subtle">{method.instructions}</p>}
    </li>
  );
}

/**
 * Payment step. Live mode shows the official receiving account and asks for
 * the D10 payment details; the demo never shows the real account, so nobody
 * pays into a demonstration.
 */
export function PaymentStep({
  content,
  draft,
  errors,
  dispatch,
  amount,
  screenshot,
  onScreenshotChange,
  live = IS_LIVE_MODE,
}: StepProps & {
  amount: number;
  screenshot: File | null;
  onScreenshotChange: (file: File | null) => void;
  live?: boolean;
}) {
  const { methods, evidence, refundPolicy } = content.payment;
  const maxMb = Math.round((evidence.maxFileBytes / (1024 * 1024)) * 10) / 10;
  const setSender = (field: keyof SenderAccountDetails) => (value: string) =>
    dispatch({ type: 'setSender', field, value });

  return (
    <div className="space-y-6">
      {live ? (
        <Notice tone="info" title={`Transfer exactly ${formatPKR(amount)}`}>
          Pay by bank transfer to the account below, then enter your payment details and upload a
          screenshot. Your registration stays Pending verification until an organizer has checked
          the payment.
        </Notice>
      ) : (
        <Notice tone="demo" title="Mock payment — do not transfer money">
          This demo does not accept payments. Use synthetic values below. Nothing is sent to any
          server.
        </Notice>
      )}

      <div className="rounded-xl border border-line bg-surface-2/60 p-5">
        <p className="text-sm text-fg-muted">Amount due</p>
        <p className="font-display text-3xl font-bold text-fg">{formatPKR(amount)}</p>
      </div>

      <section aria-labelledby="payment-methods-heading" className="space-y-3">
        <h3 id="payment-methods-heading" className="font-semibold text-fg">
          Payment details
        </h3>
        {live && methods.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {methods.map((method) => (
              <AccountCard key={`${method.kind}-${method.accountNumber}`} method={method} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-muted">
            The official account is shown here when real registration opens. Do not transfer money
            in this demo.
          </p>
        )}
        {refundPolicy && <p className="text-sm text-fg-subtle">Refunds: {refundPolicy}</p>}
      </section>

      <section aria-labelledby="sender-heading" className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="sender-heading" className="font-semibold text-fg">
              Your payment
            </h3>
            <p className="mt-1 text-sm text-fg-muted">
              So organizers can find your transfer. Never share passwords, PINs, OTPs or card
              numbers.
            </p>
          </div>
          {!live && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => dispatch({ type: 'fillSampleSender', amount })}
              leadingIcon={<Wand2 aria-hidden className="size-4" />}
            >
              Use synthetic payment details
            </Button>
          )}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            path="payment.sender.senderName"
            label="Sender name"
            autoComplete="off"
            value={draft.sender.senderName}
            onValueChange={setSender('senderName')}
            error={errors['payment.sender.senderName']}
            hint="The name on the account the money was sent from."
          />
          <TextField
            path="payment.sender.transactionId"
            label="Transaction ID"
            autoComplete="off"
            value={draft.sender.transactionId}
            onValueChange={setSender('transactionId')}
            error={errors['payment.sender.transactionId']}
            hint="As shown on your transfer receipt."
          />
          <TextField
            path="payment.sender.paidAmount"
            label="Amount paid (PKR)"
            inputMode="numeric"
            autoComplete="off"
            value={draft.sender.paidAmount}
            onValueChange={setSender('paidAmount')}
            error={errors['payment.sender.paidAmount']}
            hint={`The amount due is ${formatPKR(amount)}.`}
          />
        </div>
      </section>

      <div className="space-y-5">
        <ImageFileField
          path="payment.screenshot"
          label="Payment screenshot"
          accept={evidence.allowedMimeTypes.join(',')}
          file={screenshot}
          onChange={onScreenshotChange}
          error={errors['payment.screenshot']}
          hint={
            live
              ? `JPEG, PNG or WebP, up to ${maxMb} MB. It is stored privately and seen only by organizers.`
              : `JPEG, PNG or WebP, up to ${maxMb} MB. Use any non-sensitive test image — it stays on your device.`
          }
        />
      </div>
    </div>
  );
}

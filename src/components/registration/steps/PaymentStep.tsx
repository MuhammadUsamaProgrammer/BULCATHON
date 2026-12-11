import { Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ImageFileField, TextField } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import { formatPKR } from '@/domain/money';
import type { SenderAccountDetails } from '@/domain/registration/types';
import type { StepProps } from './types';

/**
 * Phase 1 mock payment screen. Real account details are rendered only when
 * organizers publish them; until then the screen says so and asks for
 * synthetic values. The screenshot never leaves the browser.
 */
export function PaymentStep({
  content,
  draft,
  errors,
  dispatch,
  amount,
  screenshot,
  onScreenshotChange,
}: StepProps & {
  amount: number;
  screenshot: File | null;
  onScreenshotChange: (file: File | null) => void;
}) {
  const { methods, evidence, refundPolicy } = content.payment;
  const maxMb = Math.round((evidence.maxFileBytes / (1024 * 1024)) * 10) / 10;
  const setSender = (field: keyof SenderAccountDetails) => (value: string) =>
    dispatch({ type: 'setSender', field, value });

  return (
    <div className="space-y-6">
      <Notice tone="demo" title="Mock payment — do not transfer money">
        This demo does not accept payments. Use synthetic values below. Nothing is sent to any
        server.
      </Notice>

      <div className="rounded-xl border border-line bg-surface-2/60 p-5">
        <p className="text-sm text-fg-muted">Amount due</p>
        <p className="font-display text-3xl font-bold text-fg">{formatPKR(amount)}</p>
      </div>

      <section aria-labelledby="payment-methods-heading" className="space-y-3">
        <h3 id="payment-methods-heading" className="font-semibold text-fg">
          Payment details
        </h3>
        {methods.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {methods.map((method) => (
              <li
                key={`${method.kind}-${method.accountNumber}`}
                className="rounded-xl border border-line p-4"
              >
                <p className="font-medium text-fg">{method.label}</p>
                {method.bankName && <p className="text-sm text-fg-muted">{method.bankName}</p>}
                <p className="text-sm text-fg-muted">Account title: {method.accountTitle}</p>
                <p className="text-sm text-fg-muted">Account number: {method.accountNumber}</p>
                {method.instructions && (
                  <p className="mt-2 text-sm text-fg-subtle">{method.instructions}</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-fg-muted">
            Bank, JazzCash or Easypaisa details will be published by the organizers when
            registration opens.
          </p>
        )}
        <p className="text-sm text-fg-subtle">
          Refund policy: {refundPolicy ?? 'to be announced by the organizers.'}
        </p>
      </section>

      <section aria-labelledby="sender-heading" className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="sender-heading" className="font-semibold text-fg">
              Sender account details
            </h3>
            <p className="mt-1 text-sm text-fg-muted">
              The account <strong className="text-fg">you paid from</strong>, so organizers can
              match your payment. Never share passwords, PINs, OTPs or card numbers.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dispatch({ type: 'fillSampleSender' })}
            leadingIcon={<Wand2 aria-hidden className="size-4" />}
          >
            Use synthetic sender details
          </Button>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            path="payment.sender.accountHolder"
            label="Account holder name"
            autoComplete="off"
            value={draft.sender.accountHolder}
            onValueChange={setSender('accountHolder')}
            error={errors['payment.sender.accountHolder']}
            hint="As shown on the paying account."
          />
          <TextField
            path="payment.sender.provider"
            label="Bank or wallet"
            autoComplete="off"
            value={draft.sender.provider}
            onValueChange={setSender('provider')}
            error={errors['payment.sender.provider']}
            hint="e.g. your bank's name, JazzCash or Easypaisa."
          />
          <TextField
            path="payment.sender.accountLast4"
            label="Last 4 digits of the paying account"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={draft.sender.accountLast4}
            onValueChange={setSender('accountLast4')}
            error={errors['payment.sender.accountLast4']}
            hint="Of the account or wallet number you paid from. Only these 4 digits are needed."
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
          hint={`JPEG, PNG or WebP, up to ${maxMb} MB. Use any non-sensitive test image — it stays on your device.`}
        />
      </div>
    </div>
  );
}

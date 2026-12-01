import { Lock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { RegistrationStatus } from '@/domain/registrationStatus';

const LABELS = {
  global_closed: 'Registration closed',
  deadline_passed: 'Deadline passed',
  competition_closed: 'Registration closed',
  sold_out: 'Sold out',
} as const;

/** Shows a closed / sold-out label; renders nothing while registration is open. */
export function RegistrationStatusBadge({ status }: { status: RegistrationStatus }) {
  if (status.open) return null;
  return (
    <Badge tone="danger">
      <Lock aria-hidden className="size-3" />
      {LABELS[status.reason]}
    </Badge>
  );
}

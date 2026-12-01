import { CircleCheck, Clock, CircleX } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import {
  REGISTRATION_STATUS_LABELS,
  type RegistrationStatusValue,
} from '@/domain/registration/types';

const STYLES = {
  pending_verification: { tone: 'warning', Icon: Clock },
  confirmed: { tone: 'success', Icon: CircleCheck },
  rejected: { tone: 'danger', Icon: CircleX },
} as const;

/** Status label with an icon, so status never depends on colour alone. */
export function StatusBadge({ status }: { status: RegistrationStatusValue }) {
  const { tone, Icon } = STYLES[status];
  return (
    <Badge tone={tone}>
      <Icon aria-hidden className="size-3.5" />
      {REGISTRATION_STATUS_LABELS[status]}
    </Badge>
  );
}

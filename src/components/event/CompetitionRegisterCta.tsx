import { ArrowRight, Lock } from 'lucide-react';
import { useId } from 'react';
import { registerPathFor } from '@/app/navigation';
import { Button, ButtonLink } from '@/components/ui/Button';
import type { RegistrationStatus } from '@/domain/registrationStatus';
import type { Competition } from '@/domain/types';

/**
 * "Register for this competition" action. When registration is closed or
 * sold out the action is disabled and the reason is shown next to it.
 */
export function CompetitionRegisterCta({
  competition,
  status,
  fullWidth = false,
}: {
  competition: Competition;
  status: RegistrationStatus;
  fullWidth?: boolean;
}) {
  const reasonId = useId();

  if (status.open) {
    return (
      <ButtonLink
        to={registerPathFor(competition.slug)}
        fullWidth={fullWidth}
        trailingIcon={<ArrowRight aria-hidden className="size-4" />}
      >
        Register for this competition
      </ButtonLink>
    );
  }

  return (
    <div className="space-y-2">
      <Button
        disabled
        fullWidth={fullWidth}
        aria-describedby={reasonId}
        leadingIcon={<Lock aria-hidden className="size-4" />}
      >
        Registration unavailable
      </Button>
      <p id={reasonId} className="text-sm text-danger">
        {status.message}
      </p>
    </div>
  );
}

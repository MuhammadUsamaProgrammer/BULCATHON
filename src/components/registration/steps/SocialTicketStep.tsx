import { PartyPopper } from 'lucide-react';
import { CheckboxField } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import { formatPKR } from '@/domain/money';
import { socialAddOnOffer } from '@/domain/registration/fees';
import type { StepProps } from './types';

export function SocialTicketStep({ content, draft, errors, dispatch }: StepProps) {
  const { djNight } = content;

  if (draft.mode === 'social_only' && draft.affiliation) {
    return (
      <div className="flex items-start gap-4 rounded-xl border border-violet/50 bg-violet/10 p-5">
        <PartyPopper aria-hidden className="mt-0.5 size-6 shrink-0 text-magenta" />
        <div>
          <p className="font-semibold text-fg">Standalone DJ Night ticket</p>
          <p className="mt-1 text-fg-muted">
            {formatPKR(djNight.standalone[draft.affiliation])} per person. No competition is
            included.
          </p>
        </div>
      </div>
    );
  }

  if (!draft.affiliation) return null;
  const offer = socialAddOnOffer(content, {
    mode: 'competition',
    affiliation: draft.affiliation,
    competitionId: draft.competitionId,
  });
  const competition = content.competitions.find((c) => c.id === draft.competitionId);
  const isTeam = competition?.entry.kind === 'team';

  return (
    <div className="space-y-4">
      {offer === 'offer' && (
        <CheckboxField
          path="socialAddOn"
          label={`Add DJ Night ticket — ${formatPKR(djNight.bulcAddOn)}`}
          description={`${djNight.description} Optional for BULC students.`}
          checked={draft.socialAddOn}
          onChange={(value) => dispatch({ type: 'setSocialAddOn', value })}
          error={errors.quote}
        />
      )}
      {offer === 'included' && (
        <Notice tone="success" title="DJ Night ticket included">
          Your registration fee already includes the DJ Night ticket, so there is nothing to add.
          {isTeam &&
            ' Whether it covers every team member has not been confirmed by the organizers yet.'}
        </Notice>
      )}
      {offer === 'unresolved' && (
        <Notice tone="warning" title="Team DJ Night ticket policy TBC">
          The organizers have not yet confirmed whether a BULC team DJ Night ticket covers the
          captain or every member, so it cannot be added here. Your team fee below does not include
          one.
        </Notice>
      )}
    </div>
  );
}

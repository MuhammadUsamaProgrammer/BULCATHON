import { PartyPopper } from 'lucide-react';
import { ChoiceCards } from '@/components/ui/form';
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
        <ChoiceCards<'yes' | 'no'>
          path="socialAddOn"
          legend="Do you want a DJ Night ticket?"
          hint={`${djNight.description} DJ Night is not included in this competition’s fee for BULC students; you can register without it.${
            isTeam ? ' The ticket is for you as team leader.' : ''
          }`}
          columns={2}
          value={draft.socialAddOn ? 'yes' : 'no'}
          onChange={(choice) => dispatch({ type: 'setSocialAddOn', value: choice === 'yes' })}
          error={errors.quote}
          options={[
            {
              value: 'yes',
              label: `Yes, add DJ Night ticket (+${formatPKR(djNight.bulcAddOn)})`,
            },
            { value: 'no', label: 'No, competition registration only' },
          ]}
        />
      )}
      {offer === 'included' && (
        <Notice tone="success" title="DJ Night ticket included">
          DJ Night admission is included in your competition registration fee, at no extra charge.
          {isTeam &&
            ' It is for you as team leader; whether your teammates are also admitted has not been confirmed by the organizers yet.'}
        </Notice>
      )}
      <p className="text-sm text-fg-muted">
        Admission is issued once your payment has been verified.
      </p>
    </div>
  );
}

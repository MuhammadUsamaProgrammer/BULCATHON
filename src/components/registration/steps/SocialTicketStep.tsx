import { PartyPopper } from 'lucide-react';
import { CheckboxField, ChoiceCards } from '@/components/ui/form';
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

  const members = isTeam ? draft.team.members : [];
  const leaderName = draft.participant.fullName.trim() || 'You';
  const price = formatPKR(djNight.bulcAddOn);
  const selected = (draft.socialAddOn ? 1 : 0) + members.filter((m) => m.djNight === true).length;

  return (
    <div className="space-y-4">
      {offer === 'offer' && isTeam && (
        <fieldset id="field-socialAddOn" tabIndex={-1} className="space-y-3 outline-none">
          <legend className="mb-1 text-base font-semibold text-fg">
            Select the team members who want to attend DJ Night.
          </legend>
          <p className="text-sm text-fg-muted">
            {price} per selected person, added to your total. DJ Night is optional; you can register
            without selecting anyone.
          </p>
          <CheckboxField
            path="djNight.leader"
            label={`${leaderName} (team leader) — +${price}`}
            checked={draft.socialAddOn}
            onChange={(value) => dispatch({ type: 'setSocialAddOn', value })}
          />
          {members.map((member, index) => (
            <CheckboxField
              key={index}
              path={`djNight.member.${index}`}
              label={`${member.name.trim() || `Member ${index + 2}`} — +${price}`}
              checked={member.djNight === true}
              onChange={(value) => dispatch({ type: 'setMemberDjNight', index, value })}
            />
          ))}
          <p role="status" className="text-sm font-medium text-fg">
            {selected === 0
              ? 'No DJ Night tickets selected.'
              : `${selected} DJ Night ${selected === 1 ? 'ticket' : 'tickets'}: +${formatPKR(selected * djNight.bulcAddOn)}`}
          </p>
          {errors.quote && <p className="text-sm text-danger">{errors.quote}</p>}
        </fieldset>
      )}
      {offer === 'offer' && !isTeam && (
        <ChoiceCards<'yes' | 'no'>
          path="socialAddOn"
          legend="Do you want a DJ Night ticket?"
          hint={`${djNight.description} DJ Night is not included in this competition’s fee for BULC students; you can register without it.`}
          columns={2}
          value={draft.socialAddOn ? 'yes' : 'no'}
          onChange={(choice) => dispatch({ type: 'setSocialAddOn', value: choice === 'yes' })}
          error={errors.quote}
          options={[
            { value: 'yes', label: `Yes, add DJ Night ticket (+${price})` },
            { value: 'no', label: 'No, competition registration only' },
          ]}
        />
      )}
      {offer === 'included' && (
        <Notice
          tone="success"
          title={isTeam ? 'DJ Night included for every team member' : 'DJ Night ticket included'}
        >
          {isTeam ? (
            <>
              Your team fee includes a DJ Night ticket for each registered member, at no extra
              charge:{' '}
              {[leaderName, ...members.map((m, i) => m.name.trim() || `Member ${i + 2}`)].join(
                ', ',
              )}
              .
            </>
          ) : (
            'DJ Night admission is included in your competition registration fee, at no extra charge.'
          )}
        </Notice>
      )}
      <p className="text-sm text-fg-muted">
        Admission is issued once your payment has been verified.
      </p>
    </div>
  );
}

import { ChoiceCards } from '@/components/ui/form';
import { formatPKR } from '@/domain/money';
import type { RegistrationMode } from '@/domain/registration/types';
import type { Affiliation, CompetitionId } from '@/domain/types';
import type { StepProps } from './types';

/**
 * Two separate choices: what the registration is for (intent) and where the
 * participant studies (fee tier). Prices shown depend on both.
 */
export function ParticipantTypeStep({
  content,
  draft,
  errors,
  dispatch,
  preselectedCompetitionId,
}: StepProps & { preselectedCompetitionId: CompetitionId | null }) {
  const { djNight } = content;
  const djOnly = draft.mode === 'social_only';

  return (
    <div className="space-y-8">
      <ChoiceCards<RegistrationMode>
        path="intent"
        legend="What are you registering for?"
        value={draft.mode}
        error={errors.intent}
        columns={2}
        onChange={(intent) => dispatch({ type: 'setIntent', intent, preselectedCompetitionId })}
        options={[
          {
            value: 'competition',
            label: 'A competition',
            description:
              'Enter one competition. Outsider and MUN fees include the DJ Night ticket.',
          },
          {
            value: 'social_only',
            label: 'DJ Night ticket only',
            description: 'Not competing, just the DJ Night.',
          },
        ]}
      />

      <ChoiceCards<Affiliation>
        path="affiliation"
        legend="Where do you study?"
        hint={
          djOnly
            ? 'Your ticket price depends on this.'
            : 'Your fee and the details we ask for depend on this.'
        }
        value={draft.affiliation}
        error={errors.affiliation}
        columns={2}
        onChange={(affiliation) => dispatch({ type: 'setAffiliation', affiliation })}
        options={[
          {
            value: 'bulc',
            label: 'BULC student',
            description: 'Bahria University Lahore Campus. You will give your enrollment number.',
            aside: djOnly ? (
              <span className="font-semibold text-fg">{formatPKR(djNight.standalone.bulc)}</span>
            ) : undefined,
          },
          {
            value: 'outsider',
            label: 'Student from another university',
            description: 'You will give your CNIC number instead of a student ID.',
            aside: djOnly ? (
              <span className="font-semibold text-fg">
                {formatPKR(djNight.standalone.outsider)}
              </span>
            ) : undefined,
          },
        ]}
      />
    </div>
  );
}

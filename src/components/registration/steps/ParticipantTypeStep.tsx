import { formatPKR } from '@/domain/money';
import { ChoiceCards } from '@/components/ui/form';
import type { CompetitionId } from '@/domain/types';
import { entryChoiceOf, type EntryChoice } from '../wizardModel';
import type { StepProps } from './types';

export function ParticipantTypeStep({
  content,
  draft,
  errors,
  dispatch,
  preselectedCompetitionId,
}: StepProps & { preselectedCompetitionId: CompetitionId | null }) {
  const { socialTicket } = content;
  const entry = entryChoiceOf(draft);

  return (
    <div className="space-y-8">
      <ChoiceCards<EntryChoice>
        path="entry"
        legend="How are you attending BULCATHON?"
        value={entry}
        error={errors.entry}
        onChange={(value) => dispatch({ type: 'setEntry', entry: value, preselectedCompetitionId })}
        options={[
          {
            value: 'bulc',
            label: 'BULC student',
            description: 'Bahria University Lahore Campus student entering a competition.',
          },
          {
            value: 'outsider',
            label: 'Student from another university',
            description: 'Competition entry includes a social ticket.',
          },
          {
            value: 'social',
            label: 'Social ticket only',
            description: `Not competing — just the social. ${formatPKR(socialTicket.standalone.bulc)} for BULC students, ${formatPKR(socialTicket.standalone.outsider)} for other universities.`,
          },
        ]}
      />

      {draft.mode === 'social_only' && (
        <ChoiceCards
          path="affiliation"
          legend="Are you a BULC student?"
          hint="Your ticket price and ID details depend on this."
          value={draft.affiliation}
          error={errors.affiliation}
          columns={2}
          onChange={(affiliation) => dispatch({ type: 'setSocialAffiliation', affiliation })}
          options={[
            {
              value: 'bulc',
              label: 'Yes, BULC student',
              aside: (
                <span className="font-semibold text-fg">
                  {formatPKR(socialTicket.standalone.bulc)}
                </span>
              ),
            },
            {
              value: 'outsider',
              label: 'No, another university',
              aside: (
                <span className="font-semibold text-fg">
                  {formatPKR(socialTicket.standalone.outsider)}
                </span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}

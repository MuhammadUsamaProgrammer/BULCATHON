import { Minus, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ChoiceCards, FileField, TextAreaField, TextField } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import { CATEGORY_LABELS, getVisibleCompetitions } from '@/domain/content';
import { formatPKR } from '@/domain/money';
import { SYNTHETIC_CNIC_PREFIX } from '@/domain/registration/cnic';
import { isDemoRegistration } from '@/domain/registration/request';
import type { RegistrationStatus } from '@/domain/registrationStatus';
import type { Competition, CompetitionId } from '@/domain/types';
import type { StepProps } from './types';

/** Launchpad Live files, held by the wizard; metadata only is submitted. */
export interface PitchFileState {
  deck: File | null;
  visuals: File[];
  onDeckChange: (file: File | null) => void;
  onVisualsChange: (files: File[]) => void;
}

function PitchEditor({
  content,
  competition,
  draft,
  errors,
  dispatch,
  pitchFiles,
}: StepProps & { competition: Competition; pitchFiles: PitchFileState }) {
  const field = (key: string) => competition.extraFields.find((config) => config.key === key);
  const { pitchDeck, productVisuals } = content.registration.uploads;
  const mb = (bytes: number) => Math.round((bytes / (1024 * 1024)) * 10) / 10;
  const description = field('startupDescription');
  const startupName = field('startupName');
  const demoNote = isDemoRegistration(content)
    ? ' Use a non-confidential test file: in this demo it stays on your device.'
    : '';

  return (
    <section aria-labelledby="pitch-heading" className="space-y-5">
      <h3 id="pitch-heading" className="text-lg font-semibold text-fg">
        Your startup
      </h3>
      {startupName && (
        <TextField
          path="team.startupName"
          label={startupName.label}
          optional={!startupName.required}
          value={draft.team.startupName}
          onValueChange={(value) => dispatch({ type: 'setTeamField', field: 'startupName', value })}
          error={errors['team.startupName']}
        />
      )}
      {description && (
        <TextAreaField
          path="team.startupDescription"
          label={description.label}
          hint={description.helpText}
          value={draft.team.startupDescription}
          onValueChange={(value) =>
            dispatch({ type: 'setTeamField', field: 'startupDescription', value })
          }
          error={errors['team.startupDescription']}
        />
      )}
      {field('pitchDeck') && (
        <FileField
          path="pitch.deck"
          label="Pitch deck"
          accept={[...pitchDeck.allowedExtensions, ...pitchDeck.allowedMimeTypes].join(',')}
          files={pitchFiles.deck ? [pitchFiles.deck] : []}
          onChange={(files) => pitchFiles.onDeckChange(files[0] ?? null)}
          error={errors['pitch.deck']}
          hint={`${pitchDeck.label}, up to ${mb(pitchDeck.maxFileBytes)} MB.${demoNote}`}
        />
      )}
      {field('prototypeLink') && (
        <TextField
          path="team.prototypeLink"
          label="Prototype or demo link"
          type="url"
          inputMode="url"
          optional
          value={draft.team.prototypeLink}
          onValueChange={(value) =>
            dispatch({ type: 'setTeamField', field: 'prototypeLink', value })
          }
          error={errors['team.prototypeLink']}
          hint="A full web address, e.g. https://… A working prototype is welcome but not required."
        />
      )}
      {field('productVisuals') && (
        <FileField
          path="pitch.visuals"
          label="Product visuals"
          optional
          maxFiles={productVisuals.maxFiles}
          accept={productVisuals.allowedMimeTypes.join(',')}
          files={pitchFiles.visuals}
          onChange={pitchFiles.onVisualsChange}
          error={errors['pitch.visuals']}
          hint={`Up to ${productVisuals.maxFiles} images: ${productVisuals.label}, ${mb(productVisuals.maxFileBytes)} MB each.${demoNote}`}
        />
      )}
    </section>
  );
}

function TeamEditor({
  content,
  competition,
  draft,
  errors,
  dispatch,
}: StepProps & { competition: Competition }) {
  if (competition.entry.kind !== 'team') return null;
  const { minMembers, maxMembers, unitNoun } = competition.entry;
  const inGameId = competition.extraFields.find((field) => field.key === 'inGameId');
  const isPubg = Boolean(inGameId);
  const hasTeamName = competition.extraFields.some((field) => field.key === 'teamName');
  const fixedSize = minMembers === maxMembers;
  const size = draft.team.members.length + 1;
  const unit = `${unitNoun[0]?.toUpperCase()}${unitNoun.slice(1)}`;
  const demo = isDemoRegistration(content);

  return (
    <section aria-labelledby="team-heading" className="space-y-6">
      <h3 id="team-heading" className="text-lg font-semibold text-fg">
        {unit} details
      </h3>
      {hasTeamName ? (
        <TextField
          path="team.teamName"
          label={`${unit} name`}
          value={draft.team.teamName}
          onValueChange={(value) => dispatch({ type: 'setTeamField', field: 'teamName', value })}
          error={errors['team.teamName']}
        />
      ) : (
        <p className="text-sm text-fg-muted">
          Your {unitNoun} is identified by your name as captain, so no {unitNoun} name is needed.
        </p>
      )}

      <div
        id="field-team-size"
        tabIndex={-1}
        aria-invalid={Boolean(errors['team.size'])}
        className="outline-none"
      >
        <p className="text-sm font-medium text-fg">{unit} size</p>
        {fixedSize ? (
          <p className="mt-1 text-sm text-fg-muted">
            Exactly {maxMembers} members including you, so add {maxMembers - 1} teammates below.
          </p>
        ) : (
          <div className="mt-2 flex items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              aria-label="Remove a team member"
              disabled={size <= minMembers}
              onClick={() => dispatch({ type: 'setTeamSize', size: size - 1 })}
            >
              <Minus aria-hidden className="size-4" />
            </Button>
            <output aria-live="polite" className="min-w-24 text-center font-semibold text-fg">
              {size} {size === 1 ? 'member' : 'members'}
            </output>
            <Button
              variant="secondary"
              size="sm"
              aria-label="Add a team member"
              disabled={size >= maxMembers}
              onClick={() => dispatch({ type: 'setTeamSize', size: size + 1 })}
            >
              <Plus aria-hidden className="size-4" />
            </Button>
            <span className="text-sm text-fg-subtle">
              {minMembers}–{maxMembers}, including you
            </span>
          </div>
        )}
        {errors['team.size'] && <p className="mt-1.5 text-sm text-danger">{errors['team.size']}</p>}
      </div>

      {inGameId && (
        <TextField
          path="team.captainInGameId"
          label="Your in-game name / ID"
          optional={!inGameId.required}
          hint={inGameId.helpText}
          value={draft.team.captainInGameId}
          onValueChange={(value) =>
            dispatch({ type: 'setTeamField', field: 'captainInGameId', value })
          }
          error={errors['team.captainInGameId']}
        />
      )}

      <div className="rounded-xl border border-line bg-surface/50 p-4">
        <p className="text-sm font-semibold text-fg">Member 1 — you (captain)</p>
        <p className="text-sm text-fg-muted">
          {draft.participant.fullName || 'Your name'} · {draft.participant.email || 'your email'} ·
          from your personal details
        </p>
      </div>

      {draft.team.members.map((member, index) => {
        const base = `team.members.${index}`;
        const number = index + 2;
        return (
          <fieldset
            key={index}
            className="space-y-4 rounded-xl border border-line-strong p-4 sm:p-5"
          >
            <legend className="px-1 text-sm font-semibold text-fg">Member {number}</legend>
            <ChoiceCards
              path={`${base}.affiliation`}
              legend={<span className="text-sm font-medium">Member {number} studies at</span>}
              columns={2}
              value={member.affiliation}
              onChange={(affiliation) =>
                dispatch({ type: 'setMemberAffiliation', index, affiliation })
              }
              options={[
                { value: 'bulc', label: 'BULC' },
                { value: 'outsider', label: 'Another university' },
              ]}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                path={`${base}.name`}
                label={`Member ${number} name`}
                value={member.name}
                onValueChange={(value) =>
                  dispatch({ type: 'setMember', index, field: 'name', value })
                }
                error={errors[`${base}.name`]}
              />
              <TextField
                path={`${base}.email`}
                label={`Member ${number} email`}
                type="email"
                optional={isPubg}
                value={member.email}
                onValueChange={(value) =>
                  dispatch({ type: 'setMember', index, field: 'email', value })
                }
                error={errors[`${base}.email`]}
              />
              <TextField
                path={`${base}.phone`}
                label={`Member ${number} WhatsApp number`}
                type="tel"
                value={member.phone}
                onValueChange={(value) =>
                  dispatch({ type: 'setMember', index, field: 'phone', value })
                }
                error={errors[`${base}.phone`]}
              />
              <TextField
                path={`${base}.university`}
                label={`Member ${number} university`}
                value={member.university}
                onValueChange={(value) =>
                  dispatch({ type: 'setMember', index, field: 'university', value })
                }
                error={errors[`${base}.university`]}
              />
              {member.affiliation === 'outsider' && (
                <TextField
                  path={`${base}.cnic`}
                  label={`Member ${number} CNIC number`}
                  inputMode="numeric"
                  autoComplete="off"
                  value={member.cnic}
                  onValueChange={(value) =>
                    dispatch({ type: 'setMember', index, field: 'cnic', value })
                  }
                  error={errors[`${base}.cnic`]}
                  hint={
                    demo
                      ? `Synthetic numbers starting with ${SYNTHETIC_CNIC_PREFIX} only in this demo.`
                      : '13 digits, with or without dashes.'
                  }
                />
              )}
              {inGameId && (
                <TextField
                  path={`${base}.inGameId`}
                  label={`Member ${number} in-game name / ID`}
                  optional={!inGameId.required}
                  value={member.inGameId}
                  onValueChange={(value) =>
                    dispatch({ type: 'setMember', index, field: 'inGameId', value })
                  }
                  error={errors[`${base}.inGameId`]}
                />
              )}
            </div>
          </fieldset>
        );
      })}
    </section>
  );
}

function ExtrasEditor({
  competition,
  draft,
  errors,
  dispatch,
}: StepProps & { competition: Competition }) {
  const fields = competition.extraFields.filter(
    (field) =>
      field.key === 'gamingHandle' ||
      field.key === 'munExperience' ||
      field.key === 'munPortfolioPreference',
  );
  if (fields.length === 0) return null;
  return (
    <section aria-labelledby="extras-heading" className="space-y-4">
      <h3 id="extras-heading" className="text-lg font-semibold text-fg">
        {competition.shortName} details
      </h3>
      {fields.map((field) => {
        const key = field.key as 'gamingHandle' | 'munExperience' | 'munPortfolioPreference';
        const Field = key === 'munExperience' ? TextAreaField : TextField;
        return (
          <Field
            key={key}
            path={`extras.${key}`}
            label={field.label}
            optional={!field.required}
            hint={field.helpText}
            value={draft.extras[key]}
            onValueChange={(value: string) => dispatch({ type: 'setExtra', key, value })}
            error={errors[`extras.${key}`]}
          />
        );
      })}
    </section>
  );
}

export function CompetitionStep(
  props: StepProps & {
    statusFor: (competition: Competition) => RegistrationStatus;
    notice: string | null;
    pitchFiles: PitchFileState;
  },
) {
  const { content, draft, errors, dispatch, statusFor, notice } = props;
  const competitions = getVisibleCompetitions(content);
  const selected = competitions.find((competition) => competition.id === draft.competitionId);
  const affiliation = draft.affiliation ?? 'bulc';

  return (
    <div className="space-y-8">
      <Notice tone="info" title="One competition per registration">
        Competitions run in parallel, so each person can enter one. To attend only the DJ Night, go
        back and choose a DJ Night ticket.
      </Notice>

      <ChoiceCards<CompetitionId>
        path="competitionId"
        legend="Choose your competition"
        value={draft.competitionId}
        error={errors.competitionId}
        columns={2}
        onChange={(id) => {
          const competition = competitions.find((candidate) => candidate.id === id);
          if (competition) dispatch({ type: 'setCompetition', competition });
        }}
        options={competitions.map((competition) => {
          const status = statusFor(competition);
          return {
            value: competition.id,
            disabled: !status.open && competition.id !== draft.competitionId,
            label: competition.name,
            description: (
              <span className="flex flex-wrap items-center gap-1.5">
                <span>{CATEGORY_LABELS[competition.category]}</span>
                <span aria-hidden>·</span>
                <span>{competition.entry.label}</span>
                {!status.open && <Badge tone="neutral">Registration closed</Badge>}
              </span>
            ),
            aside: (
              <span className="font-semibold text-fg">
                {formatPKR(competition.fee[affiliation].amount)}
              </span>
            ),
          };
        })}
      />

      {notice && (
        <Notice tone="warning" role="status">
          {notice}
        </Notice>
      )}

      {errors.quote && (
        <Notice tone="danger" role="alert" title="Team pricing not confirmed">
          {errors.quote}
        </Notice>
      )}

      {selected?.entry.kind === 'team' && <TeamEditor {...props} competition={selected} />}
      {selected?.extraFields.some((field) => field.key === 'pitchDeck') && (
        <PitchEditor {...props} competition={selected} />
      )}
      {selected?.entry.kind === 'individual' && <ExtrasEditor {...props} competition={selected} />}
    </div>
  );
}

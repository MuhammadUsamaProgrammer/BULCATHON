import { Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/form';
import { SYNTHETIC_CNIC_PREFIX } from '@/domain/registration/cnic';
import { isDemoRegistration } from '@/domain/registration/request';
import type { ParticipantDetails } from '@/domain/registration/types';
import { participantFieldsFor } from '@/domain/registration/validation';
import type { StepProps } from './types';

export function PersonalDetailsStep({ content, draft, errors, dispatch }: StepProps) {
  if (!draft.mode || !draft.affiliation) return null;
  const fields = participantFieldsFor(draft.mode, draft.affiliation);
  const demo = isDemoRegistration(content);
  const isTeam =
    draft.mode === 'competition' &&
    content.competitions.find((c) => c.id === draft.competitionId)?.entry.kind === 'team';
  const set = (field: keyof ParticipantDetails) => (value: string) =>
    dispatch({ type: 'setParticipant', field, value });
  const p = draft.participant;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-fg-muted">
          {isTeam
            ? 'As team captain, enter your own details. You count as one team member.'
            : draft.mode === 'social_only'
              ? 'A DJ Night ticket only needs your contact details and an ID check.'
              : 'Tell us about yourself.'}
        </p>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => dispatch({ type: 'fillSample' })}
          leadingIcon={<Wand2 aria-hidden className="size-4" />}
        >
          Fill synthetic sample details
        </Button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          path="participant.fullName"
          label="Full name"
          autoComplete="name"
          value={p.fullName}
          onValueChange={set('fullName')}
          error={errors['participant.fullName']}
          className="sm:col-span-2"
        />
        <TextField
          path="participant.email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={p.email}
          onValueChange={set('email')}
          error={errors['participant.email']}
          hint="Your registration ID and status updates go here."
        />
        <TextField
          path="participant.phone"
          label="WhatsApp number"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          value={p.phone}
          onValueChange={set('phone')}
          error={errors['participant.phone']}
          hint="e.g. 0300 1234567 or +92 300 1234567"
        />
        {fields.university !== 'fixed' && (
          <TextField
            path="participant.university"
            label="University"
            autoComplete="organization"
            optional={fields.university === 'optional'}
            value={p.university}
            onValueChange={set('university')}
            error={errors['participant.university']}
            className="sm:col-span-2"
          />
        )}
        {fields.studyDetails && (
          <>
            <TextField
              path="participant.department"
              label="Department or program"
              value={p.department}
              onValueChange={set('department')}
              error={errors['participant.department']}
            />
            <TextField
              path="participant.semester"
              label="Semester"
              value={p.semester}
              onValueChange={set('semester')}
              error={errors['participant.semester']}
            />
          </>
        )}
        {fields.enrollmentNumber && (
          <TextField
            path="participant.enrollmentNumber"
            label="Enrollment number"
            value={p.enrollmentNumber}
            onValueChange={set('enrollmentNumber')}
            error={errors['participant.enrollmentNumber']}
            hint="Confirms the BULC student fee."
          />
        )}
        {fields.cnic && (
          <TextField
            path="participant.cnic"
            label="CNIC number"
            inputMode="numeric"
            autoComplete="off"
            value={p.cnic}
            onValueChange={set('cnic')}
            error={errors['participant.cnic']}
            hint={
              demo
                ? `13 digits, with or without dashes. This demo only accepts synthetic numbers starting with ${SYNTHETIC_CNIC_PREFIX}; never enter a real CNIC. Use the sample button.`
                : '13 digits, with or without dashes, e.g. 12345-1234567-1. Only the number is needed, never a photo of the card.'
            }
          />
        )}
      </div>
    </div>
  );
}

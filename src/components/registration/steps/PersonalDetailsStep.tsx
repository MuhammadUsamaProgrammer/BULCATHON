import { Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ImageFileField, TextField } from '@/components/ui/form';
import type { ParticipantDetails } from '@/domain/registration/types';
import type { StepProps } from './types';

export function PersonalDetailsStep({
  content,
  draft,
  errors,
  dispatch,
  studentIdFile,
  onStudentIdFileChange,
}: StepProps & {
  studentIdFile: File | null;
  onStudentIdFileChange: (file: File | null) => void;
}) {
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
        <TextField
          path="participant.university"
          label="University"
          autoComplete="organization"
          value={p.university}
          onValueChange={set('university')}
          error={errors['participant.university']}
          className="sm:col-span-2"
        />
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
        {draft.affiliation === 'bulc' && (
          <TextField
            path="participant.enrollmentNumber"
            label="Enrollment number"
            value={p.enrollmentNumber}
            onValueChange={set('enrollmentNumber')}
            error={errors['participant.enrollmentNumber']}
          />
        )}
      </div>

      {draft.affiliation === 'outsider' && (
        <ImageFileField
          path="participant.studentIdFile"
          label="Student ID card"
          optional
          accept={content.payment.evidence.allowedMimeTypes.join(',')}
          file={studentIdFile}
          onChange={onStudentIdFileChange}
          error={errors['participant.studentIdFile']}
          hint="Optional until organizers confirm whether it is needed. JPEG, PNG or WebP. In this demo the image stays on your device."
        />
      )}
    </div>
  );
}

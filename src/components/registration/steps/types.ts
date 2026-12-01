import type { RegistrationDraft } from '@/domain/registration/request';
import type { FieldErrors } from '@/domain/registration/validation';
import type { EventContent } from '@/domain/types';
import type { DraftAction } from '../wizardModel';

export interface StepProps {
  content: EventContent;
  draft: RegistrationDraft;
  errors: FieldErrors;
  dispatch: (action: DraftAction) => void;
}

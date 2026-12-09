import { ApiError, getErrorMessage } from './api';
import type { FormSubmission } from './types';

export const emptySubmission: FormSubmission = {
  isSubmitting: false,
  errorMessage: '',
  fieldErrors: {},
};

export function getFailedSubmission(error: unknown): FormSubmission {
  return {
    isSubmitting: false,
    errorMessage: getErrorMessage(error),
    fieldErrors: error instanceof ApiError ? error.fields : {},
  };
}

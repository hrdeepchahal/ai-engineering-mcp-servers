import type { IApiError } from '@/services/axiosBaseQuery';

const isApiError = (err: unknown): err is IApiError =>
  typeof err === 'object' && err !== null && 'userMessage' in err && typeof err.userMessage === 'string';

/** Extracts a user-friendly message from an RTK Query / unknown error. */
export function getErrorMessage(err: unknown, fallback: string): string {
  if (isApiError(err)) return err.userMessage;
  if (typeof err === 'object' && err !== null && 'error' in err && isApiError(err.error)) return err.error.userMessage;
  return fallback;
}

import type { components } from './schema';

export type ErrorBody = components['schemas']['ErrorBody'];

/** Every failed API call becomes an ApiError carrying the backend's ErrorBody. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;
  readonly requestId: string | null;

  constructor(status: number, body: ErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code;
    this.details = body.details ?? {};
    this.requestId = body.request_id ?? null;
  }
}

function isErrorBody(value: unknown): value is ErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ErrorBody).code === 'string' &&
    typeof (value as ErrorBody).message === 'string'
  );
}

export function toApiError(status: number, body: unknown): ApiError {
  if (isErrorBody(body)) return new ApiError(status, body);
  return new ApiError(status, {
    code: status === 0 ? 'NETWORK_ERROR' : 'UNEXPECTED_RESPONSE',
    message:
      status === 0
        ? 'Could not reach the server. Check your connection and EXPO_PUBLIC_API_URL.'
        : `Unexpected response from the server (HTTP ${status}).`,
  });
}

/** Message suitable for a toast, whatever was thrown. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong';
}

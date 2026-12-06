import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from './models';

/**
 * Normalised API failure: every service throws this so components can show
 * a readable message and forms can map server-side field errors.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function toApiError(response: HttpErrorResponse): ApiError {
  if (response.status === 0) {
    return new ApiError(
      0,
      'Cannot reach the API. Check that the Spring Boot backend is running on port 8080.',
    );
  }
  const body = response.error as ApiErrorBody | string | null;
  if (body && typeof body === 'object' && typeof body.message === 'string') {
    return new ApiError(response.status, body.message, body.fieldErrors ?? {});
  }
  return new ApiError(response.status, `Request failed (HTTP ${response.status}).`);
}

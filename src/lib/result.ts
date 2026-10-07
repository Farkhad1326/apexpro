export const errorCodes = [
  "VALIDATION_FAILED",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "DEPENDENCY_UNAVAILABLE",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof errorCodes)[number];

/** Public, serializable error details. Never put raw exceptions or secrets here. */
export type AppError = Readonly<{
  code: ErrorCode;
  fieldErrors?: Readonly<Record<string, readonly string[]>>;
  requestId?: string;
}>;

export type Result<T> =
  Readonly<{ ok: true; data: T }> | Readonly<{ ok: false; error: AppError }>;

export function success<T>(data: T): Result<T> {
  return { ok: true, data };
}

/** Only allowlisted fields cross the application boundary. */
export function failure(
  code: ErrorCode,
  details: Omit<AppError, "code"> = {},
): Result<never> {
  return {
    ok: false,
    error: {
      code,
      ...(details.fieldErrors === undefined
        ? {}
        : { fieldErrors: details.fieldErrors }),
      ...(details.requestId === undefined
        ? {}
        : { requestId: details.requestId }),
    },
  };
}

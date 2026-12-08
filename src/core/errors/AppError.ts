/**
 * One error type for the whole app.
 * Repositories and services throw AppError with a code; ViewModels turn it into a
 * user-friendly message with toUserMessage() so screens never show raw technical errors.
 */
export type AppErrorCode =
  | 'VALIDATION'
  | 'NOT_FOUND'
  | 'DUPLICATE'
  | 'AUTH_FAILED'
  | 'DATABASE'
  | 'LOCATION_PERMISSION_DENIED'
  | 'LOCATION_SERVICES_OFF'
  | 'LOCATION_UNAVAILABLE'
  | 'MAPS_UNAVAILABLE'
  | 'UNKNOWN';

const DEFAULT_MESSAGES: Record<AppErrorCode, string> = {
  VALIDATION: 'Please check the highlighted fields.',
  NOT_FOUND: 'We could not find what you were looking for.',
  DUPLICATE: 'This already exists.',
  AUTH_FAILED: 'Email or password is incorrect.',
  DATABASE: 'Something went wrong while saving your data. Please try again.',
  LOCATION_PERMISSION_DENIED: 'Location permission was denied. You can still pin your address on the map.',
  LOCATION_SERVICES_OFF: 'Location services are turned off. Turn on GPS and try again.',
  LOCATION_UNAVAILABLE: 'We could not get your current location. Please try again.',
  MAPS_UNAVAILABLE: 'The map could not be loaded. Check your connection.',
  UNKNOWN: 'Something unexpected happened. Please try again.',
};

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly cause?: unknown;

  constructor(code: AppErrorCode, message?: string, cause?: unknown) {
    super(message ?? DEFAULT_MESSAGES[code]);
    this.name = 'AppError';
    this.code = code;
    this.cause = cause;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/** Converts any thrown value into a message that is safe to show to the user. */
export function toUserMessage(error: unknown, fallback = DEFAULT_MESSAGES.UNKNOWN): string {
  if (isAppError(error)) return error.message;
  return fallback;
}

/** Logs the technical details (developer console only) and returns the user-facing message. */
export function reportError(context: string, error: unknown, fallback?: string): string {
  if (__DEV__) console.warn(`[Teraz] ${context}:`, error);
  return toUserMessage(error, fallback);
}

/**
 * Wraps a database call so any SQLite failure becomes an AppError('DATABASE').
 * AppErrors thrown on purpose inside the call (e.g. DUPLICATE) pass through unchanged.
 */
export async function withDbErrors<T>(operation: string, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (isAppError(error)) throw error;
    throw new AppError('DATABASE', undefined, { operation, error });
  }
}

declare const __DEV__: boolean;

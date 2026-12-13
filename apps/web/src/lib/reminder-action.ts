export type ReminderActionErrorCode =
  | 'INVALID_REQUEST'
  | 'EMPTY'
  | 'UNRECOGNIZED'
  | 'PAST'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'INSERT_FAILED';

export type ReminderActionState =
  | { status: 'idle' }
  | { status: 'success' }
  | { status: 'error'; code: ReminderActionErrorCode };

export const MIN_SNOOZE_MINUTES = 15;
export const MAX_SNOOZE_MINUTES = 7 * 24 * 60;

export function normalizeSnoozeMinutes(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }

  const minutes = Math.round(value);
  if (minutes < MIN_SNOOZE_MINUTES || minutes > MAX_SNOOZE_MINUTES) {
    return null;
  }

  return minutes;
}

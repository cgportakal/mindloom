export interface ReminderNoticeRow {
  id: string;
  nodeId: string;
  title: string;
  remindAt: string;
}

export interface PlannedNotification extends ReminderNoticeRow {
  identifier: string;
  date: Date;
}

const IDENTIFIER_PREFIX = 'reminder:';
export const MAX_SCHEDULED_REMINDERS = 50;

export function reminderIdentifier(id: string): string {
  return `${IDENTIFIER_PREFIX}${id}`;
}

export function isReminderIdentifier(identifier: string): boolean {
  return identifier.startsWith(IDENTIFIER_PREFIX);
}

/**
 * Keeps only future reminders, sorts by time and caps the schedule size.
 */
export function planReminderNotifications(
  rows: ReminderNoticeRow[],
  now: Date,
  limit: number = MAX_SCHEDULED_REMINDERS,
): PlannedNotification[] {
  return rows
    .map((row) => ({ ...row, date: new Date(row.remindAt) }))
    .filter((row) => !Number.isNaN(row.date.getTime()) && row.date.getTime() > now.getTime())
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, Math.max(0, limit))
    .map((row) => ({ ...row, identifier: reminderIdentifier(row.id) }));
}

/**
 * Existing reminder notifications that are no longer part of the plan.
 */
export function staleReminderIdentifiers(
  existingIdentifiers: string[],
  planned: PlannedNotification[],
): string[] {
  const keep = new Set(planned.map((item) => item.identifier));
  return existingIdentifiers.filter(
    (identifier) => isReminderIdentifier(identifier) && !keep.has(identifier),
  );
}

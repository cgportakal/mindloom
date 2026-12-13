import { describe, expect, it } from 'vitest';
import {
  isReminderIdentifier,
  planReminderNotifications,
  reminderIdentifier,
  staleReminderIdentifiers,
} from './reminder-plan';

const NOW = new Date('2026-12-13T10:00:00.000Z');

function row(id: string, remindAt: string) {
  return { id, nodeId: `node-${id}`, title: `Idea ${id}`, remindAt };
}

describe('reminderIdentifier', () => {
  it('prefixes and recognises identifiers', () => {
    expect(reminderIdentifier('abc')).toBe('reminder:abc');
    expect(isReminderIdentifier('reminder:abc')).toBe(true);
    expect(isReminderIdentifier('other:abc')).toBe(false);
  });
});

describe('planReminderNotifications', () => {
  it('keeps future reminders sorted by time', () => {
    const planned = planReminderNotifications(
      [row('b', '2026-12-13T12:00:00.000Z'), row('a', '2026-12-13T11:00:00.000Z')],
      NOW,
    );

    expect(planned.map((item) => item.id)).toEqual(['a', 'b']);
    expect(planned[0].identifier).toBe('reminder:a');
  });

  it('drops past, invalid and over-limit items', () => {
    const rows = [
      row('past', '2026-12-13T09:00:00.000Z'),
      row('bad', 'not-a-date'),
      row('ok1', '2026-12-13T11:00:00.000Z'),
      row('ok2', '2026-12-13T12:00:00.000Z'),
    ];

    expect(planReminderNotifications(rows, NOW, 1).map((item) => item.id)).toEqual(['ok1']);
  });
});

describe('staleReminderIdentifiers', () => {
  it('returns reminder identifiers missing from the plan', () => {
    const planned = planReminderNotifications([row('a', '2026-12-13T11:00:00.000Z')], NOW);

    expect(
      staleReminderIdentifiers(
        ['reminder:a', 'reminder:b', 'other:1'],
        planned,
      ),
    ).toEqual(['reminder:b']);
  });
});

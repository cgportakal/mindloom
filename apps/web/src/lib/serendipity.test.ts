import { describe, expect, it } from 'vitest';
import {
  SEED_STALE_DAYS,
  SNOOZE_DAYS,
  decisionTransition,
  parseSerendipityDecision,
  selectWeeklySeeds,
  snoozeUntil,
  staleCutoff,
  weekStart,
  type SeedCandidate,
  type SerendipityOfferSnapshot,
} from './serendipity';

const now = new Date('2026-12-14T09:00:00.000Z'); // Pazartesi

function candidate(overrides: Partial<SeedCandidate> = {}): SeedCandidate {
  return {
    id: '0190a3b4-5c6d-7e8f-9012-3456789abc01',
    title: 'Kafe fikri',
    contentMd: 'Kadıköy’de küçük bir kafe.',
    stage: 'seed',
    updatedAt: '2026-11-01T09:00:00.000Z',
    ...overrides,
  };
}

describe('weekStart', () => {
  it('returns the Monday of the week in UTC', () => {
    expect(weekStart(now)).toBe('2026-12-14');
    expect(weekStart(new Date('2026-12-20T23:59:00.000Z'))).toBe('2026-12-14');
    expect(weekStart(new Date('2026-12-13T00:00:00.000Z'))).toBe('2026-12-07');
  });
});

describe('staleCutoff and snoozeUntil', () => {
  it('shifts by the configured day counts', () => {
    expect(staleCutoff(now).toISOString()).toBe(
      new Date(now.getTime() - SEED_STALE_DAYS * 86_400_000).toISOString(),
    );
    expect(snoozeUntil(now).toISOString()).toBe(
      new Date(now.getTime() + SNOOZE_DAYS * 86_400_000).toISOString(),
    );
  });
});

describe('selectWeeklySeeds', () => {
  const currentWeekStart = '2026-12-14';

  it('returns stale seeds ordered by staleness', () => {
    const older = candidate({
      id: '0190a3b4-5c6d-7e8f-9012-3456789abc02',
      updatedAt: '2026-10-01T09:00:00.000Z',
    });
    const newer = candidate({ updatedAt: '2026-11-20T09:00:00.000Z' });

    const seeds = selectWeeklySeeds([newer, older], {
      now,
      currentWeekStart,
      offers: [],
    });

    expect(seeds.map((seed) => seed.id)).toEqual([older.id, newer.id]);
  });

  it('excludes fresh, non-seed, empty and already offered seeds', () => {
    const seeds = selectWeeklySeeds(
      [
        candidate({ id: 'fresh', updatedAt: '2026-12-10T09:00:00.000Z' }),
        candidate({ id: 'sprout', stage: 'sprout' }),
        candidate({ id: 'empty', title: '', contentMd: '   ' }),
        candidate({ id: 'offered' }),
        candidate({ id: 'snoozed' }),
      ],
      {
        now,
        currentWeekStart,
        offers: [
          { nodeId: 'offered', status: 'pending', weekStart: currentWeekStart, snoozeUntil: null },
          {
            nodeId: 'snoozed',
            status: 'snoozed',
            weekStart: '2026-12-07',
            snoozeUntil: '2026-12-20T09:00:00.000Z',
          },
        ],
      },
    );

    expect(seeds).toEqual([]);
  });

  it('keeps snoozed seeds after the snooze expires and limits the result', () => {
    const expired: SerendipityOfferSnapshot = {
      nodeId: 'again',
      status: 'snoozed',
      weekStart: '2026-11-30',
      snoozeUntil: '2026-12-01T09:00:00.000Z',
    };
    const items = [
      candidate({ id: 'again' }),
      candidate({ id: 'b' }),
      candidate({ id: 'c' }),
      candidate({ id: 'd' }),
    ];

    const seeds = selectWeeklySeeds(items, {
      now,
      currentWeekStart,
      offers: [expired],
      limit: 2,
    });

    expect(seeds).toHaveLength(2);
    expect(seeds[0].id).toBe('again');
  });
});

describe('decisionTransition', () => {
  it('promotes to sprout and archives to archived', () => {
    expect(decisionTransition('promote', now)).toMatchObject({
      status: 'promoted',
      nodeStage: 'sprout',
      snoozeUntil: null,
    });
    expect(decisionTransition('archive', now)).toMatchObject({
      status: 'archived',
      nodeStage: 'archived',
    });
  });

  it('snoozes for a week without changing the stage', () => {
    const transition = decisionTransition('snooze', now);
    expect(transition.status).toBe('snoozed');
    expect(transition.nodeStage).toBeNull();
    expect(transition.snoozeUntil).toBe(snoozeUntil(now).toISOString());
  });

  it('parses known decisions only', () => {
    expect(parseSerendipityDecision('promote')).toBe('promote');
    expect(parseSerendipityDecision('snooze')).toBe('snooze');
    expect(parseSerendipityDecision('delete')).toBeNull();
    expect(parseSerendipityDecision(undefined)).toBeNull();
  });
});

/** Haftada en fazla kaç tohum fikri sunulur. */
export const WEEKLY_SEED_LIMIT = 3;

/** Bu süreden uzun süredir dokunulmayan tohumlar "unutulmuş" sayılır. */
export const SEED_STALE_DAYS = 14;

/** "Sonraya ertele" kararı bu kadar gün erteler. */
export const SNOOZE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SeedCandidate {
  id: string;
  title: string;
  contentMd: string;
  stage: string;
  updatedAt: string;
}

export interface SerendipityOfferSnapshot {
  nodeId: string;
  status: 'pending' | 'promoted' | 'snoozed' | 'archived';
  weekStart: string;
  snoozeUntil: string | null;
}

export type SerendipityDecision = 'promote' | 'snooze' | 'archive';

export interface SerendipityTransition {
  status: 'promoted' | 'snoozed' | 'archived';
  nodeStage: 'sprout' | 'archived' | null;
  snoozeUntil: string | null;
  decidedAt: string;
}

/** Haftanın pazartesi gününü `YYYY-MM-DD` (UTC) olarak döndürür. */
export function weekStart(date: Date): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay();
  const sinceMonday = (day + 6) % 7;
  utc.setUTCDate(utc.getUTCDate() - sinceMonday);
  return utc.toISOString().slice(0, 10);
}

export function staleCutoff(now: Date, days: number = SEED_STALE_DAYS): Date {
  return new Date(now.getTime() - days * DAY_MS);
}

export function snoozeUntil(now: Date, days: number = SNOOZE_DAYS): Date {
  return new Date(now.getTime() + days * DAY_MS);
}

/**
 * Haftalık tohum seçimi: yalnızca `seed` aşamasında, yeterince eski ve içeriği
 * olan fikirler; bu hafta zaten sunulmuş veya ertelenmiş olanlar hariç.
 */
export function selectWeeklySeeds(
  candidates: SeedCandidate[],
  options: {
    now: Date;
    currentWeekStart: string;
    offers: SerendipityOfferSnapshot[];
    limit?: number;
  },
): SeedCandidate[] {
  const limit = options.limit ?? WEEKLY_SEED_LIMIT;
  const cutoff = staleCutoff(options.now).getTime();
  const offeringThisWeek = new Set(
    options.offers
      .filter((offer) => offer.weekStart === options.currentWeekStart)
      .map((offer) => offer.nodeId),
  );
  const snoozed = new Set(
    options.offers
      .filter(
        (offer) =>
          offer.status === 'snoozed' &&
          offer.snoozeUntil !== null &&
          new Date(offer.snoozeUntil).getTime() > options.now.getTime(),
      )
      .map((offer) => offer.nodeId),
  );

  return candidates
    .filter((candidate) => {
      if (candidate.stage !== 'seed') {
        return false;
      }
      if (offeringThisWeek.has(candidate.id) || snoozed.has(candidate.id)) {
        return false;
      }
      if (candidate.title.trim().length === 0 && candidate.contentMd.trim().length === 0) {
        return false;
      }
      const updated = new Date(candidate.updatedAt).getTime();
      return Number.isFinite(updated) && updated <= cutoff;
    })
    .sort((a, b) => {
      const byStaleness = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      if (byStaleness !== 0) {
        return byStaleness;
      }
      return b.contentMd.trim().length - a.contentMd.trim().length;
    })
    .slice(0, Math.max(0, limit));
}

/** Hızlı kararın veritabanı geçişini üretir; aşama değişimi de burada belirlenir. */
export function decisionTransition(
  decision: SerendipityDecision,
  now: Date,
): SerendipityTransition {
  if (decision === 'promote') {
    return {
      status: 'promoted',
      nodeStage: 'sprout',
      snoozeUntil: null,
      decidedAt: now.toISOString(),
    };
  }

  if (decision === 'archive') {
    return {
      status: 'archived',
      nodeStage: 'archived',
      snoozeUntil: null,
      decidedAt: now.toISOString(),
    };
  }

  return {
    status: 'snoozed',
    nodeStage: null,
    snoozeUntil: snoozeUntil(now).toISOString(),
    decidedAt: now.toISOString(),
  };
}

export function parseSerendipityDecision(value: unknown): SerendipityDecision | null {
  return value === 'promote' || value === 'snooze' || value === 'archive' ? value : null;
}

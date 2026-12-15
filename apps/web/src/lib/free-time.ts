import { getMessages, type Locale } from '@mindloom/shared';
import type {
  FreeTimeCandidate,
  FreeTimeMode,
  FreeTimeRecommendation,
} from './free-time-types';

export const FREE_TIME_MODES: FreeTimeMode[] = [
  'focus',
  'read',
  'watch',
  'evening_movie',
];

export const FREE_TIME_MINUTE_PRESETS = [10, 30, 45] as const;
export const DEFAULT_FREE_TIME_MODE: FreeTimeMode = 'focus';
export const DEFAULT_FREE_TIME_MINUTES = 10;
export const FREE_TIME_MIN_MINUTES = 5;
export const FREE_TIME_MAX_MINUTES = 240;
export const FREE_TIME_RESULT_LIMIT = 3;

const MODE_SUBTYPES: Record<FreeTimeMode, string[]> = {
  focus: ['article', 'book', 'video', 'podcast'],
  read: ['article', 'book'],
  watch: ['video', 'podcast', 'music', 'movie', 'series'],
  evening_movie: ['movie', 'series'],
};

const SUBTYPE_WEIGHTS: Record<FreeTimeMode, Record<string, number>> = {
  focus: { article: 3.2, book: 3, video: 2.4, podcast: 1.8 },
  read: { article: 3.6, book: 2.8 },
  watch: { video: 3, podcast: 2.6, music: 2.3, series: 2, movie: 2 },
  evening_movie: { movie: 3.2, series: 2.9 },
};

export function isFreeTimeMode(value: unknown): value is FreeTimeMode {
  return (
    value === 'focus' ||
    value === 'read' ||
    value === 'watch' ||
    value === 'evening_movie'
  );
}

export function parseFreeTimeMinutes(
  value: unknown,
  mode: FreeTimeMode,
): number | null | 'invalid' {
  if (mode === 'evening_movie') {
    return null;
  }

  const numeric =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : Number.NaN;

  if (
    !Number.isInteger(numeric) ||
    numeric < FREE_TIME_MIN_MINUTES ||
    numeric > FREE_TIME_MAX_MINUTES
  ) {
    return 'invalid';
  }

  return numeric;
}

function progressValue(raw: number | string | null): number {
  const numeric = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : Number.NaN;
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round(numeric)));
}

function durationValue(raw: number | null): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
    return null;
  }
  return Math.round(raw);
}

export function recommendFreeTime(params: {
  candidates: FreeTimeCandidate[];
  mode: FreeTimeMode;
  availableMinutes: number | null;
  locale?: Locale;
  limit?: number;
}): FreeTimeRecommendation[] {
  const messages = getMessages(params.locale ?? 'tr');
  const limit = params.limit ?? FREE_TIME_RESULT_LIMIT;
  const allowedSubtypes = new Set(MODE_SUBTYPES[params.mode]);
  const weights = SUBTYPE_WEIGHTS[params.mode];
  const budget = params.mode === 'evening_movie' ? null : params.availableMinutes;

  const scored: Array<{
    candidate: FreeTimeCandidate;
    duration: number | null;
    progress: number;
    score: number;
  }> = [];

  for (const candidate of params.candidates) {
    if (!allowedSubtypes.has(candidate.media_subtype)) {
      continue;
    }
    if (
      candidate.consumption_status !== 'queued' &&
      candidate.consumption_status !== 'in_progress'
    ) {
      continue;
    }
    if (!candidate.node_id || typeof candidate.title !== 'string') {
      continue;
    }

    const duration = durationValue(candidate.estimated_duration_minutes);
    if (budget !== null) {
      if (duration === null || duration > budget) {
        continue;
      }
    }

    const progress = progressValue(candidate.progress_percent);
    let score = weights[candidate.media_subtype] ?? 2;

    if (budget !== null && duration !== null) {
      const fitRatio = Math.min(1, duration / budget);
      score += 1.6 * fitRatio;
    }

    if (candidate.consumption_status === 'in_progress') {
      score += 1.75 + (progress / 100) * 0.5;
    }

    scored.push({ candidate, duration, progress, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    const aInProgress = a.candidate.consumption_status === 'in_progress' ? 1 : 0;
    const bInProgress = b.candidate.consumption_status === 'in_progress' ? 1 : 0;
    if (bInProgress !== aInProgress) {
      return bInProgress - aInProgress;
    }
    const byCreated = b.candidate.created_at.localeCompare(a.candidate.created_at);
    if (byCreated !== 0) {
      return byCreated;
    }
    return a.candidate.node_id.localeCompare(b.candidate.node_id);
  });

  return scored.slice(0, Math.max(0, limit)).map(({ candidate, duration, progress }) => {
    let reason: string;
    if (candidate.consumption_status === 'in_progress' && progress > 0) {
      reason = messages.freeTimeReasonContinue.replace('{progress}', String(progress));
    } else if (params.mode === 'evening_movie') {
      reason = messages.freeTimeReasonEvening;
    } else if (budget !== null && duration !== null) {
      reason = messages.freeTimeReasonFits
        .replace('{minutes}', String(duration))
        .replace('{available}', String(budget));
    } else {
      reason = messages.freeTimeReasonPick;
    }

    return {
      ...candidate,
      reason,
      actionHref:
        candidate.media_subtype === 'article'
          ? `/reader/${candidate.node_id}`
          : `/ideas/${candidate.node_id}`,
    };
  });
}

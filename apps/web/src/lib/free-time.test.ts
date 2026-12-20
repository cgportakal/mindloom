import { describe, expect, it } from 'vitest';
import {
  FREE_TIME_MAX_MINUTES,
  FREE_TIME_MIN_MINUTES,
  isFreeTimeMode,
  parseFreeTimeMinutes,
  recommendFreeTime,
} from './free-time';
import type { FreeTimeCandidate } from './free-time-types';

function candidate(overrides: Partial<FreeTimeCandidate>): FreeTimeCandidate {
  return {
    node_id: 'node-1',
    title: 'Örnek içerik',
    summary: null,
    tags: null,
    media_subtype: 'article',
    consumption_status: 'queued',
    estimated_duration_minutes: 10,
    progress_percent: 0,
    cover_image_url: null,
    created_at: '2026-12-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('free time parsing', () => {
  it('validates modes and minute windows', () => {
    expect(isFreeTimeMode('focus')).toBe(true);
    expect(isFreeTimeMode('evening_movie')).toBe(true);
    expect(isFreeTimeMode('sleep')).toBe(false);

    expect(parseFreeTimeMinutes(10, 'read')).toBe(10);
    expect(parseFreeTimeMinutes('30', 'watch')).toBe(30);
    expect(parseFreeTimeMinutes(FREE_TIME_MIN_MINUTES - 1, 'read')).toBe('invalid');
    expect(parseFreeTimeMinutes(FREE_TIME_MAX_MINUTES + 1, 'read')).toBe('invalid');
    expect(parseFreeTimeMinutes(10.5, 'read')).toBe('invalid');
    expect(parseFreeTimeMinutes(999, 'evening_movie')).toBeNull();
  });
});

describe('recommendFreeTime', () => {
  it('filters by mode, subtype and available duration', () => {
    const candidates = [
      candidate({ node_id: 'short-article', title: 'Kısa makale', estimated_duration_minutes: 7 }),
      candidate({ node_id: 'long-article', title: 'Uzun makale', estimated_duration_minutes: 25 }),
      candidate({ node_id: 'movie', title: 'Film', media_subtype: 'movie', estimated_duration_minutes: null }),
      candidate({ node_id: 'book', title: 'Kitap', media_subtype: 'book', estimated_duration_minutes: 10 }),
    ];

    const readTen = recommendFreeTime({
      candidates,
      mode: 'read',
      availableMinutes: 10,
      locale: 'tr',
    });
    expect(readTen.map((item) => item.node_id)).toEqual(['short-article', 'book']);
    expect(readTen[0]?.actionHref).toBe('/reader/short-article');
    expect(readTen[1]?.actionHref).toBe('/ideas/book');
    expect(readTen[0]?.reason).toBe('7 dakikalık boşluğuna uygun.');

    const readThirty = recommendFreeTime({
      candidates,
      mode: 'read',
      availableMinutes: 30,
      locale: 'tr',
    });
    expect(readThirty.map((item) => item.node_id)).toEqual(['long-article', 'short-article', 'book']);
  });

  it('prioritizes in-progress content and explains why', () => {
    const candidates = [
      candidate({ node_id: 'fresh', title: 'Yeni makale', estimated_duration_minutes: 10 }),
      candidate({
        node_id: 'unfinished',
        title: 'Yarım makale',
        consumption_status: 'in_progress',
        progress_percent: '42.4',
        estimated_duration_minutes: 9,
      }),
    ];

    const result = recommendFreeTime({
      candidates,
      mode: 'focus',
      availableMinutes: 10,
      locale: 'tr',
    });
    expect(result[0]?.node_id).toBe('unfinished');
    expect(result[0]?.reason).toBe('Devam et: 42% tamamlandı.');

    const english = recommendFreeTime({
      candidates,
      mode: 'focus',
      availableMinutes: 10,
      locale: 'en',
    });
    expect(english[0]?.reason).toBe('Continue: 42% complete.');
  });

  it('supports evening movie mode without a duration cap', () => {
    const candidates = [
      candidate({ node_id: 'movie-null', title: 'Akşam filmi', media_subtype: 'movie', estimated_duration_minutes: null }),
      candidate({ node_id: 'series', title: 'Dizi', media_subtype: 'series', estimated_duration_minutes: 50 }),
      candidate({ node_id: 'article', title: 'Makale', estimated_duration_minutes: 10 }),
      candidate({ node_id: 'completed-movie', title: 'Bitmiş film', media_subtype: 'movie', consumption_status: 'completed' }),
    ];

    const result = recommendFreeTime({
      candidates,
      mode: 'evening_movie',
      availableMinutes: null,
      locale: 'tr',
    });
    expect(result.map((item) => item.node_id)).toEqual(['movie-null', 'series']);
    expect(result.every((item) => item.reason === 'Akşam filmi için hazır.')).toBe(true);
  });

  it('keeps the result list at three items and handles empty pools', () => {
    const candidates = Array.from({ length: 5 }, (_, index) =>
      candidate({
        node_id: `node-${index}`,
        estimated_duration_minutes: 10,
        created_at: `2026-12-15T10:0${index}:00.000Z`,
      }),
    );
    expect(recommendFreeTime({ candidates, mode: 'read', availableMinutes: 10 })).toHaveLength(3);
    expect(
      recommendFreeTime({ candidates: [], mode: 'watch', availableMinutes: 10 }),
    ).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { parseReminderText } from './reminder-nlp';

const NOW = new Date(2026, 11, 13, 10, 0, 0, 0); // Sunday 13 Dec 2026, 10:00 local

function parsed(input: string) {
  const result = parseReminderText(input, NOW);
  return result.ok ? result.date : result;
}

describe('parseReminderText', () => {
  it('parses relative day and explicit time', () => {
    expect(parsed('yarın 21:00')).toEqual(new Date(2026, 11, 14, 21, 0, 0, 0));
    expect(parsed('tomorrow 09:30')).toEqual(new Date(2026, 11, 14, 9, 30, 0, 0));
    expect(parsed('saat 8')).toEqual(new Date(2026, 11, 14, 8, 0, 0, 0));
  });

  it('uses day-part defaults', () => {
    expect(parsed('bu akşam')).toEqual(new Date(2026, 11, 13, 19, 0, 0, 0));
    expect(parsed('tomorrow morning')).toEqual(new Date(2026, 11, 14, 9, 0, 0, 0));
  });

  it('handles relative hours, days and weeks', () => {
    expect(parsed('3 saat sonra')).toEqual(new Date(2026, 11, 13, 13, 0, 0, 0));
    expect(parsed('in 2 days')).toEqual(new Date(2026, 11, 15, 10, 0, 0, 0));
    expect(parsed('2 hafta sonra')).toEqual(new Date(2026, 11, 27, 10, 0, 0, 0));
  });

  it('finds the next weekday occurrence', () => {
    expect(parsed('cumartesi 14:30')).toEqual(new Date(2026, 11, 19, 14, 30, 0, 0));
    expect(parsed('pazar 11:00')).toEqual(new Date(2026, 11, 20, 11, 0, 0, 0));
    expect(parsed('monday')).toEqual(new Date(2026, 11, 14, 9, 0, 0, 0));
  });

  it('rolls a past bare time to tomorrow', () => {
    expect(parsed('09:00')).toEqual(new Date(2026, 11, 14, 9, 0, 0, 0));
  });

  it('rejects empty, unrecognized and past expressions', () => {
    expect(parseReminderText('', NOW)).toEqual({ ok: false, code: 'EMPTY' });
    expect(parseReminderText('bir ara', NOW)).toEqual({ ok: false, code: 'UNRECOGNIZED' });
    expect(parseReminderText('bugün 09:00', NOW)).toEqual({ ok: false, code: 'PAST' });
  });
});

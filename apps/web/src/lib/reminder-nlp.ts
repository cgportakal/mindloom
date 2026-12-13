export type ReminderParseError = 'EMPTY' | 'UNRECOGNIZED' | 'PAST';

export type ReminderParseResult =
  | { ok: true; date: Date }
  | { ok: false; code: ReminderParseError };

const WEEKDAYS: Record<string, number> = {
  pazar: 0,
  pazartesi: 1,
  salı: 2,
  sali: 2,
  çarşamba: 3,
  carsamba: 3,
  perşembe: 4,
  persembe: 4,
  cuma: 5,
  cumartesi: 6,
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const DAYPART_HOURS: Record<string, number> = {
  sabah: 9,
  morning: 9,
  öğlen: 12,
  ogle: 12,
  noon: 12,
  afternoon: 14,
  'öğleden sonra': 14,
  akşam: 19,
  aksam: 19,
  evening: 19,
  gece: 21,
  night: 21,
};

function atTime(base: Date, hours: number, minutes: number): Date {
  const date = new Date(base);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

function parseClock(text: string): { hours: number; minutes: number } | null {
  const colon = /(\d{1,2})[:.](\d{2})/.exec(text);
  if (colon) {
    const hours = Number(colon[1]);
    const minutes = Number(colon[2]);
    if (hours <= 23 && minutes <= 59) {
      return { hours, minutes };
    }
  }

  const saat = /saat\s*(\d{1,2})(?:\s*[:.]\s*(\d{2}))?/.exec(text);
  if (saat) {
    const hours = Number(saat[1]);
    const minutes = saat[2] ? Number(saat[2]) : 0;
    if (hours <= 23 && minutes <= 59) {
      return { hours, minutes };
    }
  }

  return null;
}

function dayPart(text: string): number | null {
  for (const [key, hour] of Object.entries(DAYPART_HOURS)) {
    if (text.includes(key)) {
      return hour;
    }
  }

  return null;
}

function normalize(text: string): string {
  return text.toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
}

function relativeAmount(text: string, units: string): number | null {
  const trailing = new RegExp(`(\\d{1,3})\\s*(?:${units})s?\\s*(?:sonra|later)`).exec(text);
  if (trailing) {
    return Number(trailing[1]);
  }

  const leading = new RegExp(`\\bin\\s*(\\d{1,3})\\s*(?:${units})s?`).exec(text);
  return leading ? Number(leading[1]) : null;
}

/**
 * Parses deterministic Turkish/English reminder phrases such as
 * "yarın 21:00", "bu akşam", "2 hafta sonra", "cumartesi 14:30", "in 3 days".
 * Returns a Date on success; ambiguous or past expressions are rejected.
 */
export function parseReminderText(input: unknown, now: Date = new Date()): ReminderParseResult {
  if (typeof input !== 'string' || !input.trim()) {
    return { ok: false, code: 'EMPTY' };
  }

  const text = normalize(input);
  const clock = parseClock(text);
  const partHour = dayPart(text);
  let target: Date | null = null;
  let explicitDay = false;

  const relativeHours = relativeAmount(text, 'saat|hour');
  const relativeDays = relativeAmount(text, 'gün|gun|day');
  const relativeWeeks = relativeAmount(text, 'hafta|week');

  if (relativeHours !== null) {
    target = new Date(now.getTime() + relativeHours * 60 * 60 * 1000);
  } else if (relativeDays !== null) {
    target = new Date(now.getTime() + relativeDays * 24 * 60 * 60 * 1000);
  } else if (relativeWeeks !== null) {
    target = new Date(now.getTime() + relativeWeeks * 7 * 24 * 60 * 60 * 1000);
  } else if (/\b(bugün|bugun|today)\b/.test(text)) {
    target = new Date(now);
    explicitDay = true;
  } else if (/\b(yarın|yarin|tomorrow)\b/.test(text)) {
    target = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    explicitDay = true;
  } else if (/\b(gelecek hafta|haftaya|next week)\b/.test(text)) {
    target = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    explicitDay = true;
  } else {
    for (const [name, weekday] of Object.entries(WEEKDAYS)) {
      if (new RegExp(`\\b${name}\\b`).test(text)) {
        const base = new Date(now);
        let delta = (weekday - base.getDay() + 7) % 7;
        if (delta === 0) {
          delta = 7;
        }
        target = new Date(now.getTime() + delta * 24 * 60 * 60 * 1000);
        explicitDay = true;
        break;
      }
    }
  }

  if (!target) {
    if (clock || partHour !== null) {
      target = new Date(now);
    } else {
      return { ok: false, code: 'UNRECOGNIZED' };
    }
  }

  if (relativeHours === null) {
    if (clock) {
      target = atTime(target, clock.hours, clock.minutes);
    } else if (partHour !== null) {
      target = atTime(target, partHour, 0);
    } else if (explicitDay) {
      target = atTime(target, 9, 0);
    }
  }

  // A bare clock in the past means "tomorrow at that time".
  if (!explicitDay && relativeHours === null && target.getTime() <= now.getTime()) {
    target = new Date(target.getTime() + 24 * 60 * 60 * 1000);
  }

  if (target.getTime() <= now.getTime()) {
    return { ok: false, code: 'PAST' };
  }

  return { ok: true, date: target };
}

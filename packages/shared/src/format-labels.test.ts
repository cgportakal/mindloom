import { describe, expect, it } from 'vitest';
import { formatMoney } from './format';
import { entryTypeLabel, entryTypeLabelKey } from './labels';
import { getMessages } from './i18n';

describe('formatMoney', () => {
  it('formats TRY in Turkish locale without decimals', () => {
    expect(formatMoney(15000, 'TRY', 'tr')).toContain('15.000');
  });

  it('formats USD in English locale without decimals', () => {
    expect(formatMoney(1250, 'USD', 'en')).toContain('$1,250');
  });

  it('falls back safely for invalid currency codes', () => {
    expect(formatMoney(42.6, 'TL', 'en')).toBe('43 TL');
  });
});

describe('entryTypeLabel', () => {
  const messages = getMessages('tr');

  it('maps known entry types to localized labels', () => {
    expect(entryTypeLabelKey('voice_memo')).toBe('entryVoiceMemo');
    expect(entryTypeLabelKey('video_capture')).toBe('entryVideo');
    expect(entryTypeLabel('document_capture', messages)).toBe(messages.entryDocument);
  });

  it('returns unknown entry types unchanged', () => {
    expect(entryTypeLabelKey('custom_event')).toBeNull();
    expect(entryTypeLabel('custom_event', messages)).toBe('custom_event');
  });
});

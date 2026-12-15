import { describe, expect, it } from 'vitest';
import { getMessages } from '@mindloom/shared';
import { buildCaptureWidgetProps } from './capture-widget-props';
import {
  WIDGET_CAPTURE_TEXT_URL,
  WIDGET_CAPTURE_VOICE_URL,
  isDuplicateWidgetIntent,
  parseWidgetCaptureMode,
} from './capture-intent';

describe('parseWidgetCaptureMode', () => {
  it('accepts voice and text modes, including array params', () => {
    expect(parseWidgetCaptureMode('voice')).toBe('voice');
    expect(parseWidgetCaptureMode(['text'])).toBe('text');
    expect(parseWidgetCaptureMode(' VOICE ')).toBe('voice');
  });

  it('rejects missing or unknown modes', () => {
    expect(parseWidgetCaptureMode(undefined)).toBeNull();
    expect(parseWidgetCaptureMode('camera')).toBeNull();
  });
});

describe('isDuplicateWidgetIntent', () => {
  it('deduplicates the same mode arriving twice from one tap', () => {
    expect(isDuplicateWidgetIntent({ mode: 'voice', at: 1000 }, 'voice', 1400)).toBe(true);
  });

  it('accepts a different mode or a later tap', () => {
    expect(isDuplicateWidgetIntent({ mode: 'voice', at: 1000 }, 'text', 1200)).toBe(false);
    expect(isDuplicateWidgetIntent({ mode: 'voice', at: 1000 }, 'voice', 2600)).toBe(false);
    expect(isDuplicateWidgetIntent(null, 'voice', 1000)).toBe(false);
  });
});

describe('capture widget props', () => {
  it('uses localized labels and deep links for both locales', () => {
    expect(buildCaptureWidgetProps(getMessages('tr'))).toMatchObject({
      title: 'MindLoom',
      voiceLabel: 'Sesli Not',
      textLabel: 'Hızlı Metin',
      hint: 'Tek dokunuşla yakala',
      voiceUrl: WIDGET_CAPTURE_VOICE_URL,
      textUrl: WIDGET_CAPTURE_TEXT_URL,
    });

    expect(buildCaptureWidgetProps(getMessages('en'))).toMatchObject({
      voiceLabel: 'Voice Note',
      textLabel: 'Quick Text',
      hint: 'Capture in one tap',
    });
  });

  it('routes the two buttons to the capture route with distinct modes', () => {
    expect(WIDGET_CAPTURE_VOICE_URL).toBe('mindloom://capture?mode=voice');
    expect(WIDGET_CAPTURE_TEXT_URL).toBe('mindloom://capture?mode=text');
  });
});

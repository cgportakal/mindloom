export type WidgetCaptureMode = 'voice' | 'text';

export const WIDGET_CAPTURE_VOICE_URL = 'mindloom://capture?mode=voice';
export const WIDGET_CAPTURE_TEXT_URL = 'mindloom://capture?mode=text';
export const WIDGET_INTENT_DEDUPE_MS = 1500;

export interface WidgetIntentStamp {
  mode: WidgetCaptureMode;
  at: number;
}

export function parseWidgetCaptureMode(
  value: string | string[] | null | undefined,
): WidgetCaptureMode | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const normalized = raw?.trim().toLowerCase();

  if (normalized === 'voice' || normalized === 'text') {
    return normalized;
  }

  return null;
}

/**
 * A single widget tap can reach the capture route twice on Android: once via
 * the route `mode` param and once via the `Linking` URL event. Treat an
 * identical mode inside the dedupe window as the same tap so voice recording
 * is not started twice (the second start would fail with "Medya eklenemedi").
 */
export function isDuplicateWidgetIntent(
  previous: WidgetIntentStamp | null,
  mode: WidgetCaptureMode,
  nowMs: number,
): boolean {
  if (!previous || previous.mode !== mode) {
    return false;
  }

  return nowMs - previous.at < WIDGET_INTENT_DEDUPE_MS;
}

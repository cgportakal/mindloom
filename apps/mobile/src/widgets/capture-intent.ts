export type WidgetCaptureMode = 'voice' | 'text';

export const WIDGET_CAPTURE_VOICE_URL = 'mindloom://capture?mode=voice';
export const WIDGET_CAPTURE_TEXT_URL = 'mindloom://capture?mode=text';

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

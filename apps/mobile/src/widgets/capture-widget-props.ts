import type { Messages } from '@mindloom/shared';
import { colors } from '@mindloom/ui-tokens';
import { WIDGET_CAPTURE_TEXT_URL, WIDGET_CAPTURE_VOICE_URL } from './capture-intent';

export interface CaptureWidgetProps {
  title: string;
  voiceLabel: string;
  textLabel: string;
  hint: string;
  voiceUrl: string;
  textUrl: string;
  backgroundColor: string;
  surfaceColor: string;
  accentColor: string;
  textColor: string;
  mutedColor: string;
}

export function buildCaptureWidgetProps(messages: Messages): CaptureWidgetProps {
  return {
    title: messages.appName,
    voiceLabel: messages.mobileWidgetVoice,
    textLabel: messages.mobileWidgetText,
    hint: messages.mobileWidgetHint,
    voiceUrl: WIDGET_CAPTURE_VOICE_URL,
    textUrl: WIDGET_CAPTURE_TEXT_URL,
    backgroundColor: colors.background,
    surfaceColor: colors.surface,
    accentColor: colors.primary,
    textColor: colors.text,
    mutedColor: colors.mutedText,
  };
}

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@mindloom/ui-tokens';

export type StatusTone = 'success' | 'error' | 'warning' | 'info';

export interface StatusBannerProps {
  message: string;
  tone?: StatusTone;
  retryLabel?: string;
  onRetry?: () => void;
  retryDisabled?: boolean;
}

const toneColor: Record<StatusTone, string> = {
  success: colors.success,
  error: colors.danger,
  warning: colors.mutedText,
  info: colors.primary,
};

export function StatusBanner({
  message,
  tone = 'info',
  retryLabel,
  onRetry,
  retryDisabled = false,
}: StatusBannerProps) {
  const accent = toneColor[tone];
  return (
    <View
      style={[styles.banner, { borderColor: accent }]}
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
    >
      <Text style={[styles.message, { color: accent }]}>{message}</Text>
      {onRetry && retryLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={retryLabel}
          accessibilityState={{ disabled: retryDisabled }}
          disabled={retryDisabled}
          hitSlop={8}
          onPress={onRetry}
        >
          <Text style={[styles.retry, retryDisabled ? styles.retryDisabled : null]}>
            {retryLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    backgroundColor: colors.surface,
  },
  message: {
    flex: 1,
    fontSize: 13,
  },
  retry: {
    color: colors.primary,
    fontWeight: '700',
  },
  retryDisabled: {
    opacity: 0.5,
  },
});

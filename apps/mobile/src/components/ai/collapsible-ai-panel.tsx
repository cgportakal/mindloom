import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@mindloom/ui-tokens';

export function CollapsibleAiPanel({
  title,
  expanded,
  onToggle,
  openLabel,
  closeLabel,
  children,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  openLabel: string;
  closeLabel: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${title}, ${expanded ? closeLabel : openLabel}`}
        onPress={onToggle}
        style={styles.header}
        hitSlop={6}
      >
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.toggle}>{expanded ? '−' : '+'}</Text>
      </Pressable>
      {expanded ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  header: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  toggle: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
});

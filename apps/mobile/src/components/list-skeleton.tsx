import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@mindloom/ui-tokens';

export function ListSkeleton({ label, count = 4 }: { label: string; count?: number }) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={styles.list}
    >
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={styles.row} accessible={false}>
          <View style={styles.title} />
          <View style={styles.meta} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  row: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
    padding: spacing.md,
    gap: spacing.sm,
  },
  title: {
    width: '68%',
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.border,
    opacity: 0.8,
  },
  meta: {
    width: '38%',
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
    opacity: 0.55,
  },
});

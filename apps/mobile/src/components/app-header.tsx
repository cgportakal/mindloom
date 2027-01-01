import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing } from '@mindloom/ui-tokens';
import { useMessages } from '../i18n/locale-context';
import { appDestinationLabel, type AppDestination } from '../lib/navigation';

export type AppHeaderDestination = AppDestination;

interface AppHeaderProps {
  backTo?: AppHeaderDestination;
  links?: AppHeaderDestination[];
  title?: string;
  subtitle?: string;
  right?: ReactNode;
}

export function AppHeader({ backTo, links = [], title, subtitle, right }: AppHeaderProps) {
  const router = useRouter();
  const messages = useMessages();

  function goBack() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    if (backTo) {
      router.replace(backTo);
    }
  }

  function goTo(destination: AppHeaderDestination) {
    router.replace(destination);
  }

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {backTo ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileBack}
            hitSlop={8}
            onPress={goBack}
          >
            <Text style={styles.link}>{messages.mobileBack}</Text>
          </Pressable>
        ) : null}
        {title || subtitle ? (
          <View style={styles.titles}>
            {title ? (
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
            ) : null}
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        ) : null}
      </View>
      <View style={styles.right}>
        {links.map((destination) => (
          <Pressable
            key={destination}
            accessibilityRole="button"
            accessibilityLabel={appDestinationLabel(destination, messages)}
            hitSlop={8}
            onPress={() => goTo(destination)}
          >
            <Text style={styles.link}>{appDestinationLabel(destination, messages)}</Text>
          </Pressable>
        ))}
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
    flexShrink: 1,
  },
  titles: {
    flexShrink: 1,
    gap: 2,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.mutedText,
    fontSize: 12,
    flexShrink: 1,
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
  },
});

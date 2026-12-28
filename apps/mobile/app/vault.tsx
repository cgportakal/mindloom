import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { colors, spacing } from '@mindloom/ui-tokens';
import { MobileLogin } from '../src/components/mobile-login';
import { MobileVaultUnlock } from '../src/components/mobile-vault-unlock';
import { ideaDisplayTitle, listVaultIdeas, type MobileIdeaRow } from '../src/db/ideas';
import { useSession } from '../src/hooks/use-session';
import { useLocale, useMessages } from '../src/i18n/locale-context';
import {
  hasMoreIdeaPage,
  MOBILE_IDEA_PAGE_SIZE,
  normalizeIdeaSearchQuery,
} from '../src/lib/ideas-query';
import { formatMobileDateTime } from '../src/lib/locale';
import { getSupabaseClient } from '../src/lib/supabase';
import { isVaultUnlocked, lockVault } from '../src/vault/vault-access';
import { hasVaultPin } from '../src/vault/vault-api';

const VaultIdeaRow = memo(function VaultIdeaRow({
  item,
  onOpen,
}: {
  item: MobileIdeaRow;
  onOpen: (id: string) => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const title = ideaDisplayTitle(item, messages.untitledIdea);
  const updatedAt = formatMobileDateTime(item.updated_at, locale);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${updatedAt}`}
      hitSlop={4}
      style={styles.card}
      onPress={() => onOpen(item.id)}
    >
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.muted}>{updatedAt}</Text>
    </Pressable>
  );
});

export default function VaultScreen() {
  const { session, loading } = useSession();
  const router = useRouter();
  const messages = useMessages();
  const [busy, setBusy] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [ideas, setIdeas] = useState<MobileIdeaRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const requestSeq = useRef(0);

  const loadFirstPage = useCallback(
    async (query: string) => {
      if (!session) {
        return;
      }

      const token = ++requestSeq.current;
      setBusy(true);
      setError(null);
      try {
        const supabase = getSupabaseClient();
        const pinConfigured = await hasVaultPin(supabase);
        if (token !== requestSeq.current) {
          return;
        }
        setHasPin(pinConfigured);
        const unlockedNow = isVaultUnlocked(session.user.id);
        if (token !== requestSeq.current) {
          return;
        }
        setUnlocked(unlockedNow);
        if (!unlockedNow) {
          setIdeas([]);
          setHasMore(false);
          return;
        }
        const rows = await listVaultIdeas(supabase, session.user.id, {
          limit: MOBILE_IDEA_PAGE_SIZE,
          offset: 0,
          search: query,
        });
        if (token !== requestSeq.current) {
          return;
        }
        setIdeas(rows);
        setHasMore(hasMoreIdeaPage(rows.length));
      } catch {
        if (token === requestSeq.current) {
          setError(messages.mobileVaultFailed);
        }
      } finally {
        if (token === requestSeq.current) {
          setBusy(false);
        }
      }
    },
    [messages.mobileVaultFailed, session],
  );

  useFocusEffect(
    useCallback(() => {
      void loadFirstPage(searchQuery);
    }, [loadFirstPage, searchQuery]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        requestSeq.current += 1;
        lockVault();
        setUnlocked(false);
        setIdeas([]);
        setHasMore(false);
        setBusy(false);
        setLoadingMore(false);
      }
    });
    return () => subscription.remove();
  }, []);

  const lock = () => {
    requestSeq.current += 1;
    lockVault();
    setUnlocked(false);
    setIdeas([]);
    setHasMore(false);
    setBusy(false);
    setLoadingMore(false);
  };

  const loadMore = useCallback(async () => {
    if (!session || busy || loadingMore || !hasMore || !unlocked) {
      return;
    }

    const token = requestSeq.current;
    setLoadingMore(true);
    try {
      const rows = await listVaultIdeas(getSupabaseClient(), session.user.id, {
        limit: MOBILE_IDEA_PAGE_SIZE,
        offset: ideas.length,
        search: searchQuery,
      });
      if (token !== requestSeq.current) {
        return;
      }
      setIdeas((current) => [...current, ...rows]);
      setHasMore(hasMoreIdeaPage(rows.length));
    } catch {
      if (token === requestSeq.current) {
        setError(messages.mobileVaultFailed);
      }
    } finally {
      setLoadingMore(false);
    }
  }, [busy, hasMore, ideas.length, loadingMore, messages.mobileVaultFailed, searchQuery, session, unlocked]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!session) {
    return <MobileLogin messages={messages} />;
  }

  const headerTop = (
    <>
      <View style={styles.topbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.mobileBack}
          hitSlop={8}
          onPress={() => router.push('/ideas')}
        >
          <Text style={styles.link}>{messages.mobileBack}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.mobileCaptureLink}
          hitSlop={8}
          onPress={() => router.push('/')}
        >
          <Text style={styles.link}>{messages.mobileCaptureLink}</Text>
        </Pressable>
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {messages.mobileVaultTitle}
      </Text>
      {busy ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </>
  );

  if (!unlocked) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        {headerTop}
        <MobileVaultUnlock
          supabase={getSupabaseClient()}
          userId={session.user.id}
          hasPin={hasPin}
          messages={messages}
          onUnlocked={() => void loadFirstPage(searchQuery)}
        />
      </ScrollView>
    );
  }

  const applySearch = () => {
    setSearchQuery(normalizeIdeaSearchQuery(searchInput));
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearchQuery('');
  };

  const openIdea = useCallback((id: string) => {
    router.push(`/ideas/${id}`);
  }, [router]);

  const renderIdea = useCallback(
    ({ item }: { item: MobileIdeaRow }) => <VaultIdeaRow item={item} onOpen={openIdea} />,
    [openIdea],
  );

  return (
    <FlatList
      data={ideas}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={busy && ideas.length > 0}
          onRefresh={() => void loadFirstPage(searchQuery)}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={
        <View style={styles.header}>
          {headerTop}
          <View style={styles.toolbar}>
            <Text style={styles.muted}>{messages.vaultUnlockedNote}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={messages.mobileVaultLockButton}
              hitSlop={8}
              onPress={lock}
            >
              <Text style={styles.link}>{messages.mobileVaultLockButton}</Text>
            </Pressable>
          </View>

          <View style={styles.searchRow}>
            <TextInput
              style={styles.searchInput}
              value={searchInput}
              onChangeText={setSearchInput}
              onSubmitEditing={applySearch}
              placeholder={messages.mobileSearchPlaceholder}
              placeholderTextColor={colors.mutedText}
              accessibilityLabel={messages.mobileSearchPlaceholder}
              returnKeyType="search"
              autoCapitalize="none"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={messages.mobileSearchAction}
              hitSlop={8}
              style={styles.searchButton}
              onPress={applySearch}
            >
              <Text style={styles.searchButtonText}>{messages.mobileSearchAction}</Text>
            </Pressable>
            {searchInput || searchQuery ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={messages.mobileSearchClear}
                hitSlop={8}
                style={styles.clearButton}
                onPress={clearSearch}
              >
                <Text style={styles.clearButtonText}>{messages.mobileSearchClear}</Text>
              </Pressable>
            ) : null}
          </View>

          <Text style={styles.sectionTitle}>{messages.vaultListTitle}</Text>
        </View>
      }
      ListEmptyComponent={
        !busy && !error ? (
          <Text style={styles.muted} accessibilityLiveRegion="polite">
            {searchQuery ? messages.mobileSearchEmpty : messages.mobileVaultEmpty}
          </Text>
        ) : undefined
      }
      ListFooterComponent={
        loadingMore ? (
          <View style={styles.footer}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.muted}>{messages.mobileLoadingMore}</Text>
          </View>
        ) : hasMore && ideas.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileLoadMore}
            style={styles.loadMoreButton}
            onPress={() => void loadMore()}
          >
            <Text style={styles.link}>{messages.mobileLoadMore}</Text>
          </Pressable>
        ) : undefined
      }
      renderItem={renderIdea}
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingTop: 64,
    paddingBottom: spacing.xl,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  header: {
    gap: spacing.md,
  },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  searchInput: {
    flexGrow: 1,
    minWidth: 140,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  searchButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  searchButtonText: {
    color: colors.primaryText,
    fontWeight: '700',
  },
  clearButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  clearButtonText: {
    color: colors.mutedText,
    fontSize: 12,
  },
  muted: {
    color: colors.mutedText,
    fontSize: 12,
    flexShrink: 1,
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    backgroundColor: colors.surface,
    gap: 4,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  loadMoreButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

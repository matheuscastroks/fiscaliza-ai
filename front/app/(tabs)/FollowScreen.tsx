import {
  FlatList,
  View,
  RefreshControl,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';
import type { OfficialCall } from '@/shared/contracts';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen } from '@/components/ui/AppScreen';
import { AppHeader } from '@/components/ui/AppHeader';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { SlidingTabs } from '@/components/ui/SlidingTabs';
import { AppSelect } from '@/components/ui/AppSelect';
import { OfficialCallRow } from '@/components/official/OfficialCallRow';
import { IllustratedEmptyState } from '@/features/onboarding/IllustratedEmptyState';
import { useAuthStore } from '@/stores/authStore';
import { hasPendingSavedChanges, useFollowStore, type FollowStatusFilter } from '@/stores/followStore';
import { useSavedRefresh } from '@/features/city/useSavedRefresh';
import { useTheme, spacing, layout } from '@/theme';
import { useTabBarInset } from '@/hooks/useTabBarInset';
import { isOfficialCallClosed } from '@/shared/official-call-state';
import { useShallow } from 'zustand/react/shallow';

const getOnlineStatus = () => onlineManager.isOnline();

export default function FollowScreen() {
  const { contentInset } = useTabBarInset();
  const { colors, elevation, isDark } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const compactFilters = width < 390 || fontScale > 1.15;
  const user = useAuthStore((s) => s.user);
  const {
    savedCalls,
    hydrated,
    persistenceError,
    statusFilter,
    setStatusFilter,
  } = useFollowStore(useShallow((s) => ({ savedCalls: s.savedCalls, hydrated: s.hydrated, persistenceError: s.persistenceError, statusFilter: s.statusFilter, setStatusFilter: s.setStatusFilter })));
  const { refresh, refreshing, error } = useSavedRefresh();
  const online = useSyncExternalStore(onlineManager.subscribe, getOnlineStatus, getOnlineStatus);
  const { hasAccountChanges, accountSyncStatus, syncWithAccount } = useFollowStore(useShallow((s) => ({
    hasAccountChanges: !!user && user.id === s.userId && s.hydrated && hasPendingSavedChanges(s.pending),
    accountSyncStatus: s.accountSyncStatus,
    syncWithAccount: s.syncWithAccount,
  })));
  const canRetry = online && (accountSyncStatus === 'error' || accountSyncStatus === 'limit');
  const syncMessage = !online
    ? 'Aguardando conexão para guardar as alterações na sua conta.'
    : accountSyncStatus === 'limit'
      ? 'Sua conta atingiu o limite de salvos. Libere espaço para guardar na conta os chamados que ficaram neste celular.'
      : accountSyncStatus === 'error'
        ? 'Não foi possível atualizar os salvos na sua conta.'
        : 'Atualizando os salvos na sua conta…';

  const openCount = useMemo(
    () => savedCalls.filter((c) => !isOfficialCallClosed(c)).length,
    [savedCalls],
  );
  const closedCount = useMemo(
    () => savedCalls.filter((c) => isOfficialCallClosed(c)).length,
    [savedCalls],
  );
  const statusOptions = [
    { value: 'all', label: `Todos (${savedCalls.length})` },
    { value: 'open', label: `Em aberto (${openCount})` },
    { value: 'resolved', label: `Encerrados (${closedCount})` },
  ] satisfies { value: FollowStatusFilter; label: string }[];
  const filterValue = statusFilter === 'saved' ? 'all' : statusFilter;
  const changeFilter = (value: string) => setStatusFilter(value as FollowStatusFilter);

  const calls = useMemo(
    () =>
      savedCalls.filter(
        (c) =>
          statusFilter === 'all' ||
          statusFilter === 'saved' ||
          (statusFilter === 'resolved'
            ? isOfficialCallClosed(c)
            : !isOfficialCallClosed(c)),
      ),
    [savedCalls, statusFilter],
  );

  const renderCall = useCallback(
    ({ item }: { item: OfficialCall }) => (
      <OfficialCallRow
        call={item}
        onPress={() =>
          router.push({ pathname: '/calls/[id]', params: { id: item.id } })
        }
      />
    ),
    [],
  );

  return (
    <AppScreen>
      <AppHeader
        title="Salvos"
        context={
          user?.name
            ? `Conta de ${user.name.split(' ')[0]}`
            : 'Neste celular'
        }
      />
      <FlatList
        data={hydrated ? calls : []}
        keyExtractor={(c) => c.id}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        contentContainerStyle={{
          padding: spacing.contentPadding,
          paddingBottom: contentInset,
          gap: spacing.md,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void refresh();
            }}
            tintColor={colors.ink}
            colors={[colors.ink]}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {hasAccountChanges && (
              <View style={[styles.syncNotice, { backgroundColor: colors.surfaceRaised }]}>
                <AppText variant="caption" accessibilityLiveRegion="polite">{syncMessage}</AppText>
                {canRetry && (
                  <AppButton
                    title="Tentar novamente"
                    variant="quiet"
                    style={styles.syncButton}
                    onPress={() => { void syncWithAccount(); }}
                  />
                )}
              </View>
            )}
            {hydrated && savedCalls.length > 0 && (
              <View style={styles.summaryTopRow}>
                <AppText variant="meta" color="muted" style={styles.flex}>
                  {savedCalls.length}{' '}
                  {savedCalls.length === 1 ? 'salvo' : 'salvos'} · {openCount}{' '}
                  em aberto · {closedCount}{' '}
                  {closedCount === 1 ? 'encerrado' : 'encerrados'}
                </AppText>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Atualizar situação dos chamados salvos"
                  disabled={refreshing}
                  onPress={() => {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    void refresh();
                  }}
                  style={({ pressed }) => [
                    styles.refreshPill,
                    elevation.subtle,
                    {
                      backgroundColor: isDark
                        ? colors.surfaceRaised
                        : colors.surface,
                      opacity: refreshing ? 0.6 : pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Ionicons name="refresh" size={layout.iconSize.sm} color={colors.ink} />
                  <AppText variant="caption" style={{ fontWeight: '600' }}>
                    {refreshing ? 'Atualizando…' : 'Atualizar'}
                  </AppText>
                </Pressable>
              </View>
            )}

            {savedCalls.length > 0 && (
              <>
                {compactFilters ? (
                  <AppSelect
                    label="Filtrar meus salvos"
                    options={statusOptions}
                    value={filterValue}
                    onChange={changeFilter}
                    clearable={false}
                  />
                ) : (
                  <SlidingTabs
                    label="Filtrar meus salvos"
                    scroll={false}
                    options={statusOptions}
                    value={filterValue}
                    onChange={changeFilter}
                  />
                )}

                <AppText variant="caption" color="muted">
                  “Encerrado” não garante que o problema foi resolvido.
                </AppText>

              </>
            )}

            {!hydrated && (
              <AppText color="muted">Carregando seus salvos…</AppText>
            )}
            {(persistenceError || error) && (
              <AppText color="risk" accessibilityRole="alert">
                {persistenceError || error}
              </AppText>
            )}
          </View>
        }
        ListEmptyComponent={
          hydrated ? (
            <IllustratedEmptyState
              kind="territory"
              title={
                savedCalls.length
                  ? 'Nenhum chamado neste filtro'
                  : 'Nenhum chamado salvo'
              }
              description={
                savedCalls.length
                  ? 'Seus outros salvos estão em Todos.'
                  : 'Os chamados que você salvar aparecem aqui.'
              }
              action={{
                title: savedCalls.length
                  ? 'Ver todos os salvos'
                  : 'Explorar chamados no mapa',
                onPress: () =>
                  savedCalls.length
                    ? setStatusFilter('all')
                    : router.push('/(tabs)/TerritoryScreen'),
              }}
            />
          ) : undefined
        }
        renderItem={renderCall}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    gap: spacing.sm,
  },
  syncNotice: {
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: layout.radius.control,
  },
  syncButton: {
    alignSelf: 'flex-start',
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  refreshPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: layout.radius.control,
  },
  flex: {
    flex: 1,
  },
});

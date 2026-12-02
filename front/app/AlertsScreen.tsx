import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Pressable, StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { router, useFocusEffect } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useShallow } from 'zustand/react/shallow';
import { AppScreen } from '@/components/ui/AppScreen';
import { AppHeader } from '@/components/ui/AppHeader';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { AppToast } from '@/components/ui/AppToast';
import { InsetGroup, ListRow } from '@/components/ui/ListRow';
import { KeyboardAwareScrollView } from '@/components/ui/KeyboardAwareScrollView';
import { PostalCodeSheet } from '@/components/profile/PostalCodeSheet';
import { isPushConfigured } from '@/features/notifications/notificationService';
import { useMunicipalityId } from '@/features/city/municipality';
import { notificationPreferencesApi } from '@/services/notificationPreferences';
import { useAuthStore } from '@/stores/authStore';
import { useNotificationStore } from '@/stores/notificationStore';
import { useTheme, useThemedStyles } from '@/theme/useTheme';
import type { ThemeColors } from '@/theme/colors';
import { layout, spacing } from '@/theme';
import { goBack } from '@/utils/navigation';
import type {
  NotificationPreferences,
  NotificationPreferencesUpdate,
  SavedCallsAlert,
} from '@/shared/contracts';

const SAVED_OPTIONS: { value: SavedCallsAlert; title: string; subtitle: string }[] = [
  { value: 'all', title: 'Toda mudança', subtitle: 'Cada nova situação publicada pelo 1746' },
  { value: 'closed', title: 'Só quando encerrar', subtitle: 'Um aviso quando o chamado for encerrado' },
  { value: 'off', title: 'Desligado', subtitle: 'Nenhum aviso dos chamados salvos' },
];

/**
 * Escolha do que o app avisa. O servidor guarda as escolhas por conta e
 * município; a tela só mostra o que ele confirmou.
 */
export default function AlertsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const municipalityId = useMunicipalityId();
  const pushAvailable = isPushConfigured();
  const {
    pushToken,
    permissionGranted,
    isLoading: enabling,
    error: pushError,
    requestPermissions,
    initialize,
  } = useNotificationStore(useShallow((s) => ({
    pushToken: s.pushToken,
    permissionGranted: s.permissionGranted,
    isLoading: s.isLoading,
    error: s.error,
    requestPermissions: s.requestPermissions,
    initialize: s.initialize,
  })));
  const [blocked, setBlocked] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [cepOpen, setCepOpen] = useState(false);

  // Permissão negada de vez: só os ajustes do celular podem ligar de novo.
  const checkPermission = useCallback(() => {
    if (!pushAvailable) return;
    void Notifications.getPermissionsAsync()
      .then((p) => setBlocked(p.status === 'denied' && !p.canAskAgain))
      .catch(() => undefined);
  }, [pushAvailable]);
  useFocusEffect(checkPermission);
  useEffect(() => {
    if (!pushAvailable || !user?.municipality) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkPermission();
        void initialize(municipalityId);
      }
    });
    return () => subscription.remove();
  }, [checkPermission, initialize, municipalityId, pushAvailable, user?.municipality]);

  const queryKey = ['notificationPreferences', user?.id, municipalityId];
  const preferences = useQuery({
    queryKey,
    queryFn: notificationPreferencesApi.get,
    enabled: Boolean(user?.municipality),
  });
  const save = useMutation({
    mutationFn: notificationPreferencesApi.save,
    onSuccess: (data) => queryClient.setQueryData(queryKey, data),
    onError: () => setToast('Não conseguimos salvar sua escolha. Tente de novo.'),
  });

  const current = preferences.data;
  const busy = save.isPending || !current;
  const update = (change: Partial<NotificationPreferencesUpdate>) => {
    if (!current || save.isPending) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const { savedCalls, deadline, neighborhoodDigest } = current;
    save.mutate({ savedCalls, deadline, neighborhoodDigest, ...change });
  };

  const phoneActive = permissionGranted && Boolean(pushToken);

  if (!user) {
    return (
      <AppScreen>
        <AppHeader title="Avisos" onBack={() => goBack()} />
        <View style={styles.empty}>
          <Ionicons name="notifications-outline" size={layout.iconSize.lg} color={colors.muted} />
          <AppText variant="sectionTitle" style={styles.center}>Entre para escolher seus avisos</AppText>
          <AppText color="muted" style={styles.center}>
            Os avisos ficam ligados à sua conta, para os chamados que você salvar.
          </AppText>
          <AppButton title="Entrar na conta" onPress={() => router.push('/LoginScreen')} />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <AppHeader title="Avisos" onBack={() => goBack()} />
      <KeyboardAwareScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <AppText variant="sectionTitle" accessibilityRole="header">Neste celular</AppText>
          <InsetGroup>
            <ListRow
              icon={phoneActive ? 'notifications' : 'notifications-off-outline'}
              title="Avisos no celular"
              subtitle={
                !pushAvailable
                  ? 'Indisponível nesta versão do app'
                  : !user.municipality
                    ? 'Confirme seu CEP residencial para ligar os avisos'
                    : phoneActive
                    ? 'Ligados'
                    : blocked
                      ? 'Bloqueados nos ajustes do celular'
                      : 'Desligados'
              }
              trailing={
                !pushAvailable || !user.municipality ? undefined : phoneActive || blocked ? (
                  <AppButton
                    title="Abrir ajustes"
                    variant="secondary"
                    onPress={() => { void Linking.openSettings(); }}
                  />
                ) : (
                  <AppButton
                    title="Ligar"
                    loading={enabling}
                    disabled={enabling}
                    onPress={() => {
                      void requestPermissions(municipalityId).then(checkPermission);
                    }}
                  />
                )
              }
            />
          </InsetGroup>
          {blocked && !phoneActive && (
            <AppText variant="caption" color="muted" style={styles.footer}>
              Você bloqueou os avisos do app. Libere em Ajustes › Notificações e volte aqui.
            </AppText>
          )}
          {pushError && !phoneActive && (
            <AppText variant="caption" color="risk" accessibilityRole="alert" style={styles.footer}>
              {pushError}
            </AppText>
          )}
        </View>

        {!user.municipality ? (
          <View style={styles.section}>
            <AppText variant="sectionTitle" accessibilityRole="header">CEP residencial</AppText>
            <AppText color="muted">Confirme seu CEP para configurar avisos do 1746 no Rio de Janeiro.</AppText>
            <AppButton title="Informar CEP" onPress={() => setCepOpen(true)} />
          </View>
        ) : preferences.isError ? (
          <View style={styles.section}>
            <AppText color="risk" accessibilityRole="alert">Não conseguimos carregar suas escolhas.</AppText>
            <AppButton title="Tentar de novo" variant="secondary" onPress={() => { void preferences.refetch(); }} />
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <AppText variant="sectionTitle" accessibilityRole="header">Chamados salvos</AppText>
              <View accessibilityRole="radiogroup">
                <InsetGroup>
                  {SAVED_OPTIONS.map((option) => {
                    const selected = current?.savedCalls === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected, disabled: busy }}
                        accessibilityLabel={`${option.title}. ${option.subtitle}`}
                        disabled={busy}
                        onPress={() => { if (!selected) update({ savedCalls: option.value }); }}
                        style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                      >
                        <View style={styles.optionText}>
                          <AppText variant="label">{option.title}</AppText>
                          <AppText variant="meta" color="muted">{option.subtitle}</AppText>
                        </View>
                        <Ionicons
                          name={selected ? 'radio-button-on' : 'radio-button-off'}
                          size={layout.iconSize.lg}
                          color={selected ? colors.primary : colors.subtle}
                        />
                      </Pressable>
                    );
                  })}
                </InsetGroup>
              </View>
            </View>

            <View style={styles.section}>
              <AppText variant="sectionTitle" accessibilityRole="header">Outros avisos</AppText>
              <InsetGroup>
                <ToggleRow
                  title="Prazo estimado dos salvos"
                  subtitle="3 dias antes de vencer e quando vencer"
                  value={Boolean(current?.deadline)}
                  disabled={busy}
                  onChange={(deadline) => update({ deadline })}
                />
                <NeighborhoodRow
                  preferences={current}
                  disabled={busy}
                  onChange={(neighborhoodDigest) => update({ neighborhoodDigest })}
                  onAddPostalCode={() => setCepOpen(true)}
                />
              </InsetGroup>
              <AppText variant="caption" color="muted" style={styles.footer}>
                Os avisos são verificados diariamente, por volta das 8h, após a atualização dos dados do 1746.
              </AppText>
            </View>
          </>
        )}
      </KeyboardAwareScrollView>

      <PostalCodeSheet
        visible={cepOpen}
        onClose={() => {
          setCepOpen(false);
          // O bairro vem do servidor junto com as escolhas.
          void queryClient.invalidateQueries({ queryKey });
        }}
        currentPostalCode={user.postalCode}
        currentNeighborhood={user.neighborhood}
      />
      <AppToast message={toast} type="error" onDismiss={() => setToast(null)} />
    </AppScreen>
  );
}

function ToggleRow({ title, subtitle, value, disabled, onChange }: {
  title: string;
  subtitle: string;
  value: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.option}>
      <View style={styles.optionText}>
        <AppText variant="label">{title}</AppText>
        <AppText variant="meta" color="muted">{subtitle}</AppText>
      </View>
      <Switch
        accessibilityLabel={`${title}. ${subtitle}`}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: colors.surfaceRecessed, true: colors.primary }}
        thumbColor={colors.surface}
      />
    </View>
  );
}

function NeighborhoodRow({ preferences, disabled, onChange, onAddPostalCode }: {
  preferences: NotificationPreferences | undefined;
  disabled: boolean;
  onChange: (next: boolean) => void;
  onAddPostalCode: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const neighborhood = preferences?.neighborhood;
  if (preferences && !neighborhood) {
    return (
      <View style={styles.option}>
        <View style={styles.optionText}>
          <AppText variant="label">Novos no meu bairro</AppText>
          <AppText variant="meta" color="muted">Informe seu CEP para saber qual é o seu bairro</AppText>
        </View>
        <AppButton title="Informar CEP" variant="secondary" onPress={onAddPostalCode} />
      </View>
    );
  }
  return (
    <ToggleRow
      title="Novos no meu bairro"
      subtitle={neighborhood ? `Resumo diário de chamados novos em ${neighborhood}` : 'Resumo diário de chamados novos'}
      value={Boolean(preferences?.neighborhoodDigest)}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    content: { padding: spacing.contentPadding, gap: spacing.xl, paddingBottom: spacing.xxl },
    section: { gap: spacing.sm },
    footer: { paddingHorizontal: spacing.xs },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      minHeight: layout.touchTarget.minHeight + spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    optionText: { flex: 1, gap: spacing.xxs / 2 },
    pressed: { backgroundColor: colors.surfaceSubdued },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
    center: { textAlign: 'center' },
  });

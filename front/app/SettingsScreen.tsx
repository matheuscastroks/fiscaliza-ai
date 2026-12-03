import React, { useRef, useState } from 'react';

import { View, StyleSheet } from 'react-native';

import { router } from 'expo-router';
import { goBack } from '@/utils/navigation';

import { AppScreen } from '@/components/ui/AppScreen';

import { AppHeader } from '@/components/ui/AppHeader';

import { AppText } from '@/components/ui/AppText';

import { KeyboardAwareScrollView } from '@/components/ui/KeyboardAwareScrollView';


import { useAuthStore } from '@/stores/authStore';

import { useFollowStore } from '@/stores/followStore';

import { InsetGroup, ListRow } from '@/components/ui/ListRow';

import { AppToast } from '@/components/ui/AppToast';
import { AppConfirmationSheet } from '@/components/ui/AppConfirmationSheet';

import { spacing } from '@/theme';



export default function SettingsScreen() {
  const signedIn = useAuthStore((s) => Boolean(s.user));

  const savedCount = useFollowStore((s) => s.savedCalls.length);
  const clearSavedCalls = useFollowStore((s) => s.clearSavedCalls);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearFailed, setClearFailed] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const pendingClear = useRef(false);
  const confirmClearSaved = () => {
    setClearFailed(false);
    setConfirmClear(true);
  };
  const clear = async () => {
    if (pendingClear.current) return;
    pendingClear.current = true;
    setClearing(true);
    setClearFailed(false);
    try {
      const ok = await clearSavedCalls();
      if (!ok) {
        setClearFailed(true);
        return;
      }
      setConfirmClear(false);
      setToastMessage('Chamados salvos apagados.');
    } catch {
      setClearFailed(true);
    } finally {
      pendingClear.current = false;
      setClearing(false);
    }
  };

  return (
    <AppScreen>
      <AppHeader title="Preferências" onBack={() => goBack()} />

      <KeyboardAwareScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sectionBlock}>
          <AppText variant="sectionTitle" accessibilityRole="header">Notificações</AppText>
          <InsetGroup>
            <ListRow
              icon="notifications-outline"
              title="Avisos"
              onPress={() => router.push('/AlertsScreen')}
            />
          </InsetGroup>
        </View>

        {/* Dados guardados: apagar chamados salvos (com confirmação) */}
        <View style={styles.sectionBlock}>
          <AppText variant="sectionTitle" accessibilityRole="header">
            {signedIn ? 'Seus dados' : 'Dados neste celular'}
          </AppText>
          <InsetGroup>
            <ListRow
              icon={savedCount > 0 ? 'trash-outline' : 'bookmark-outline'}
              tone={savedCount > 0 ? 'risk' : 'neutral'}
              title={savedCount > 0 ? 'Apagar chamados salvos' : 'Chamados salvos'}
              subtitle={
                savedCount > 0
                  ? `${savedCount} ${savedCount === 1 ? 'chamado salvo' : 'chamados salvos'} ${signedIn ? 'na sua conta' : 'neste celular'}`
                  : signedIn
                    ? 'Nenhum chamado salvo na sua conta'
                    : 'Nenhum chamado salvo neste celular'
              }
              onPress={savedCount > 0 ? confirmClearSaved : undefined}
            />
          </InsetGroup>
        </View>
      </KeyboardAwareScrollView>

      <AppConfirmationSheet
        visible={confirmClear}
        title="Apagar chamados salvos?"
        description={signedIn
          ? 'Eles saem da sua conta em todos os celulares. Os chamados continuam no 1746.'
          : 'Eles saem deste celular. Os chamados continuam no 1746.'}
        confirmLabel="Apagar salvos"
        cancelLabel="Cancelar"
        destructive
        busy={clearing}
        onConfirm={() => { void clear(); }}
        onClose={() => { if (!pendingClear.current) setConfirmClear(false); }}
      >
        {clearFailed && <AppText variant="caption" color="risk" accessibilityRole="alert">
          Não conseguimos apagar seus salvos. Tente de novo.
        </AppText>}
      </AppConfirmationSheet>
      <AppToast
        message={toastMessage}
        onDismiss={() => setToastMessage(null)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: spacing.contentPadding,
    paddingTop: spacing.contentPadding,
    paddingBottom: 140,
    gap: spacing.lg,
  },
  sectionBlock: {
    gap: 8,
  },
});

import React, { useState } from 'react';

import { Alert, View, StyleSheet } from 'react-native';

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

import { spacing } from '@/theme';



export default function SettingsScreen() {
  const signedIn = useAuthStore((s) => Boolean(s.user));

  const savedCount = useFollowStore((s) => s.savedCalls.length);
  const clearSavedCalls = useFollowStore((s) => s.clearSavedCalls);
  const confirmClearSaved = () => {
    Alert.alert(
      'Apagar chamados salvos?',
      signedIn
        ? 'Eles saem da sua conta em todos os aparelhos. Os chamados continuam no 1746.'
        : 'Eles saem deste aparelho. Os chamados continuam no 1746.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar',
          style: 'destructive',
          onPress: () => {
            void clearSavedCalls().then((ok) =>
              setToastMessage(ok ? 'Chamados salvos apagados.' : 'Não conseguimos apagar. Tente de novo.'),
            );
          },
        },
      ],
    );
  };
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
              subtitle="Escolher o que receber no celular"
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
    paddingTop: spacing.xs,
    paddingBottom: 140,
    gap: spacing.lg,
  },
  sectionBlock: {
    gap: 8,
  },
});

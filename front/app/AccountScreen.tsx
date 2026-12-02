import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useShallow } from 'zustand/react/shallow';
import { AppScreen } from '@/components/ui/AppScreen';
import { AppHeader } from '@/components/ui/AppHeader';
import { AppText } from '@/components/ui/AppText';
import { AppInput } from '@/components/ui/AppInput';
import { InsetGroup, ListRow } from '@/components/ui/ListRow';
import { useSignOutSheet } from '@/components/ui/SignOutSheet';
import { BottomSheetTextInput } from '@/components/ui/AppBottomSheetModal';
import { AppConfirmationSheet } from '@/components/ui/AppConfirmationSheet';
import { useAuthStore } from '@/stores/authStore';
import { spacing } from '@/theme/spacing';
import { goBack } from '@/utils/navigation';

/** Sair, apagar conta e entrar: decisões raras, fora do Perfil para ele ficar leve. */
export default function AccountScreen() {
  const { user, deleteAccount } = useAuthStore(
    useShallow((s) => ({ user: s.user, deleteAccount: s.deleteAccount })),
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [password, setPassword] = useState('');
  const pendingDelete = useRef(false);

  const handleDeleteAccount = async () => {
    if (pendingDelete.current) return;
    if (!password) {
      setDeleteError('Digite sua senha para confirmar.');
      return;
    }
    pendingDelete.current = true;
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await deleteAccount(password);
      if (!res.success) {
        setDeleteError(res.error || 'Não conseguimos apagar a conta. Tente de novo.');
        return;
      }
      setConfirmDelete(false);
      router.replace('/LoginScreen');
    } catch {
      setDeleteError('Não conseguimos apagar a conta. Tente de novo.');
    } finally {
      pendingDelete.current = false;
      setDeleting(false);
    }
  };

  return (
    <AppScreen>
      <AppHeader title="Conta e privacidade" onBack={() => goBack()} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {user ? (
          <>
            <AppText variant="meta" color="muted">
              {user.email}
            </AppText>
            <InsetGroup>
              <ListRow
                icon="log-out-outline"
                tone="neutral"
                title="Sair da conta"
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  useSignOutSheet.getState().setOpen(true);
                }}
              />
              <ListRow
                icon="phone-portrait-outline"
                tone="neutral"
                title="Sair em todos os celulares"
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  useSignOutSheet.getState().openForAll();
                }}
              />
            </InsetGroup>
            <InsetGroup>
              <ListRow icon="trash-outline" tone="risk" title="Apagar minha conta"
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setDeleteError('');
                  setPassword('');
                  setConfirmDelete(true);
                }} />
            </InsetGroup>
          </>
        ) : (
          <>
            <AppText variant="meta" color="muted">
              Sem conta, seus chamados salvos ficam neste celular.
            </AppText>
            <InsetGroup>
              <ListRow
                icon="person-add-outline"
                title="Entrar ou criar conta"
                subtitle="Seus salvos em qualquer aparelho"
                onPress={() => router.push('/LoginScreen')}
              />
            </InsetGroup>
          </>
        )}
      </ScrollView>

      <AppConfirmationSheet
        visible={confirmDelete}
        title="Apagar sua conta?"
        description="Isso apaga sua conta, seus salvos e suas preferências, inclusive neste celular. Não dá para desfazer."
        confirmLabel="Apagar conta"
        cancelLabel="Cancelar"
        destructive
        busy={deleting}
        onConfirm={() => { void handleDeleteAccount(); }}
        onClose={() => { if (!pendingDelete.current) setConfirmDelete(false); }}
      >
        <AppInput
          inputComponent={BottomSheetTextInput}
          label="Sua senha"
          showLabel
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          value={password}
          onChangeText={setPassword}
          editable={!deleting}
          onSubmitEditing={handleDeleteAccount}
        />
        {deleteError !== '' && (
          <AppText variant="caption" color="risk" accessibilityRole="alert">{deleteError}</AppText>
        )}
      </AppConfirmationSheet>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.contentPadding, paddingBottom: spacing.xxxl, gap: spacing.lg },
});

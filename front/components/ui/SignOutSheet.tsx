import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { create } from 'zustand';
import { useAuthStore } from '@/stores/authStore';
import { AppConfirmationSheet } from './AppConfirmationSheet';

export const useSignOutSheet = create<{
  mode: 'device' | 'all' | null;
  setOpen: (open: boolean) => void;
  openForAll: () => void;
}>((set) => ({
  mode: null,
  setOpen: (open) => set({ mode: open ? 'device' : null }),
  openForAll: () => set({ mode: 'all' }),
}));

export function SignOutSheet() {
  const { mode, setOpen } = useSignOutSheet();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const all = mode === 'all';
  const finish = () => {
    if (useSignOutSheet.getState().mode === null) return;
    setFailed(false);
    setOpen(false);
    if (all) router.replace('/LoginScreen');
  };
  const signOut = async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    const { logout, logoutAll } = useAuthStore.getState();
    try {
      await (all ? logoutAll() : logout());
      finish();
    } catch {
      if (all) setFailed(true);
      else finish();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <AppConfirmationSheet
      visible={mode !== null}
      title={failed ? 'Não conseguimos sair em todos os celulares'
        : all ? 'Sair em todos os celulares?' : 'Sair da conta?'}
      description={failed ? 'Confira a internet e tente de novo ao entrar na conta.'
        : 'Seus chamados salvos continuam na sua conta.'}
      confirmLabel={failed ? 'Entendi' : all ? 'Sair em todos' : 'Sair da conta'}
      cancelLabel={failed ? undefined : 'Cancelar'}
      onConfirm={failed ? finish : () => { void signOut(); }}
      onClose={() => {
        if (pending.current) return;
        if (failed) finish();
        else setOpen(false);
      }}
      destructive={!failed}
      busy={busy}
    />
  );
}

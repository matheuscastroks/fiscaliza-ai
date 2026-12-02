import { useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { AppConfirmationSheet } from '@/components/ui/AppConfirmationSheet';
import { useAuthStore } from '@/stores/authStore';
import { useAlertsInviteStore } from '@/stores/alertsInviteStore';
import { useFollowStore } from '@/stores/followStore';

/**
 * Depois do primeiro chamado salvo sem conta, explica o que a conta acrescenta
 * (avisos no celular e salvos em outro aparelho). Aparece uma vez por aparelho.
 */
export function AlertsInviteSheet() {
  const [visible, setVisible] = useState(false);
  const lastSaved = useFollowStore((s) => s.lastSaved);
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  const { hydrated, shown, initialize, markShown } = useAlertsInviteStore();
  const handled = useRef<number | null>(null);

  useEffect(() => { void initialize(); }, [initialize]);

  useEffect(() => {
    if (!lastSaved || handled.current === lastSaved.at) return;
    handled.current = lastSaved.at;
    if (!hydrated || shown || authenticated) return;
    markShown();
    setVisible(true);
  }, [lastSaved, hydrated, shown, authenticated, markShown]);

  return (
    <AppConfirmationSheet
      visible={visible}
      title="Chamado salvo. Quer saber quando ele mudar?"
      description="Com uma conta, o app avisa no celular quando a Prefeitura atualizar a situação deste chamado ou quando o prazo estiver perto de vencer. Seus salvos também ficam guardados se você trocar de celular."
      confirmLabel="Criar conta e receber avisos"
      cancelLabel="Agora não"
      onConfirm={() => {
        setVisible(false);
        router.push({ pathname: '/RegisterScreen', params: { next: 'alerts' } });
      }}
      onClose={() => setVisible(false)}
    />
  );
}

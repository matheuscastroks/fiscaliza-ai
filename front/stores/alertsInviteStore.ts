import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export const ALERTS_INVITE_STORAGE_KEY = 'fiscaliza-ai:alerts-invite:v1';

interface AlertsInviteState {
  hydrated: boolean;
  shown: boolean;
  initialize: () => Promise<void>;
  markShown: () => void;
}

let initialization: Promise<void> | undefined;

/** Convite para avisos depois do primeiro salvo sem conta: aparece uma vez por aparelho. */
export const useAlertsInviteStore = create<AlertsInviteState>((set, get) => ({
  hydrated: false,
  shown: false,
  initialize: () => {
    if (initialization) return initialization;
    initialization = (async () => {
      try {
        const saved = await AsyncStorage.getItem(ALERTS_INVITE_STORAGE_KEY);
        if (!get().shown) set({ shown: saved === 'shown' });
      } catch {
        // Sem leitura, o convite pode aparecer; é um aviso, não um bloqueio.
      } finally {
        set({ hydrated: true });
      }
    })();
    return initialization;
  },
  markShown: () => {
    set({ shown: true });
    void AsyncStorage.setItem(ALERTS_INVITE_STORAGE_KEY, 'shown').catch(() => undefined);
  },
}));

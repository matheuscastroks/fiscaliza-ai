import type { ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AlertsInviteSheet } from '@/features/onboarding/AlertsInviteSheet';
import { useAlertsInviteStore } from '@/stores/alertsInviteStore';
import { useAuthStore } from '@/stores/authStore';
import { useFollowStore } from '@/stores/followStore';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 20, bottom: 16, left: 0, right: 0 }),
}));
jest.mock('@/components/ui/AppBottomSheetModal', () => ({
  AppBottomSheetModal: ({ visible, children }: { visible: boolean; children: ReactNode }) => {
    const { View } = jest.requireActual<typeof import('react-native')>('react-native');
    return visible ? <View>{children}</View> : null;
  },
  BottomSheetView: jest.requireActual<typeof import('react-native')>('react-native').View,
}));

const TITLE = 'Chamado salvo. Quer saber quando ele mudar?';
const save = (at: number) => act(() => { useFollowStore.setState({ lastSaved: { id: `c${at}`, at } }); });

beforeEach(() => {
  (router.push as jest.Mock).mockReset();
  useAlertsInviteStore.setState({ hydrated: true, shown: false, initialize: async () => {} });
  useAuthStore.setState({ isAuthenticated: false });
  useFollowStore.setState({ lastSaved: null });
});

it('aparece uma vez depois do primeiro salvo sem conta e leva ao cadastro', async () => {
  await render(<AlertsInviteSheet />);
  expect(screen.queryByText(TITLE)).toBeNull();
  await save(1);
  expect(screen.getByText(TITLE)).toBeTruthy();
  expect(useAlertsInviteStore.getState().shown).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Criar conta e receber avisos' }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/RegisterScreen', params: { next: 'alerts' } });
  expect(screen.queryByText(TITLE)).toBeNull();
  await save(2);
  expect(screen.queryByText(TITLE)).toBeNull();
});

it('não aparece para quem tem conta', async () => {
  useAuthStore.setState({ isAuthenticated: true });
  await render(<AlertsInviteSheet />);
  await save(3);
  expect(screen.queryByText(TITLE)).toBeNull();
  expect(useAlertsInviteStore.getState().shown).toBe(false);
});

it('Agora não fecha sem navegar', async () => {
  await render(<AlertsInviteSheet />);
  await save(4);
  await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
  expect(screen.queryByText(TITLE)).toBeNull();
  expect(router.push).not.toHaveBeenCalled();
});

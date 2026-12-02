import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppConfirmationSheet } from '@/components/ui/AppConfirmationSheet';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 20, bottom: 16, left: 0, right: 0 }),
}));

jest.mock('@/components/ui/AppBottomSheetModal', () => ({
  AppBottomSheetModal: ({ visible, children, onClose }: {
    visible: boolean; children: ReactNode; onClose: () => void;
  }) => {
    const { Pressable, View } = jest.requireActual<typeof import('react-native')>('react-native');
    return visible ? <View>
      <Pressable accessibilityRole="button" accessibilityLabel="Fechar painel" onPress={onClose} />
      {children}
    </View> : null;
  },
  BottomSheetView: jest.requireActual<typeof import('react-native')>('react-native').View,
}));

it('só confirma ao tocar na ação e bloqueia os botões enquanto ela está em andamento', async () => {
  const onConfirm = jest.fn();
  const onClose = jest.fn();
  const props = { visible: true, title: 'Apagar salvos?', confirmLabel: 'Apagar salvos',
    cancelLabel: 'Cancelar', destructive: true, onConfirm, onClose };
  const view = await render(<AppConfirmationSheet {...props} />);

  await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(onConfirm).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: 'Apagar salvos' }));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  await view.rerender(<AppConfirmationSheet {...props} busy />);
  expect(screen.getByRole('button', { name: 'Apagar salvos' }).props.accessibilityState)
    .toMatchObject({ busy: true, disabled: true });
  expect(screen.getByRole('button', { name: 'Cancelar' }).props.accessibilityState)
    .toMatchObject({ disabled: true });
  await fireEvent.press(screen.getByRole('button', { name: 'Fechar painel' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

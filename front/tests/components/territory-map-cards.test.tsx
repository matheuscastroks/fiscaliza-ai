import { fireEvent, render, screen } from '@testing-library/react-native';
import { TerritoryClusterCarousel } from '@/components/territory/TerritoryClusterCarousel';
import type { Entry } from '@/components/territory/TerritoryPreviewCard';

jest.mock('react-native-reanimated', () => ({
  useSharedValue: (value: number) => ({ value }),
  useAnimatedScrollHandler: () => jest.fn(),
}));

jest.mock('@/components/territory/TerritoryPreviewCard', () => ({
  TerritoryCardContent: ({ entry, onOpen }: { entry: Entry; onOpen: (value: Entry) => void }) => {
    const { Pressable } = jest.requireActual<typeof import('react-native')>('react-native');
    return <Pressable accessibilityRole="button" accessibilityLabel="Ver detalhes" onPress={() => onOpen(entry)} />;
  },
}));

it('mostra um chamado em cartão único com ações de detalhe, fechar e voltar ao grupo', async () => {
  const entry = { type: 'official', item: { id: 'chamado' } } as Entry;
  const props = {
    entries: [entry], total: 1, loading: false, error: false, offline: false, bottomOffset: 80,
    onHeightChange: jest.fn(), onOpen: jest.fn(), onClose: jest.fn(), onBack: jest.fn(), onRetry: jest.fn(),
  };
  await render(<TerritoryClusterCarousel {...props} />);

  expect(screen.queryByLabelText(/Arraste para o lado/)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Ver detalhes' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Voltar para a lista deste ponto' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Fechar cartão do chamado' }));

  expect(props.onOpen).toHaveBeenCalledWith(entry);
  expect(props.onBack).toHaveBeenCalledTimes(1);
  expect(props.onClose).toHaveBeenCalledTimes(1);
});

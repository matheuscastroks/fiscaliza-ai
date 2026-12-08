import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { TerritoryFilterModal, type TerritoryFilterModalProps } from '@/components/territory/TerritoryFilterModal';
import { clearedFilters, type FilterArea, type FilterLocation } from '@/features/territory/filterDraft';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('react-native-gesture-handler', () => ({ ScrollView: jest.requireActual<typeof import('react-native')>('react-native').ScrollView }));
jest.mock('@/components/ui/AppBottomSheetModal', () => ({
  AppBottomSheetModal: ({ children, onClose, footerComponent: Footer }: {
    children: React.ReactNode; onClose: () => void; footerComponent?: React.ComponentType;
  }) => {
    const { Pressable } = jest.requireActual<typeof import('react-native')>('react-native');
    return <><Pressable accessibilityRole="button" accessibilityLabel="Fechar painel" onPress={onClose} />
      {children}{Footer && <Footer />}</>;
  },
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  BottomSheetScrollView: jest.requireActual<typeof import('react-native')>('react-native').ScrollView,
}));
// O seletor é uma fronteira independente; aqui verificamos as opções e os efeitos do filtro.
jest.mock('@/components/ui/AppSelect', () => ({ AppSelect: ({ label, options, onChange }: {
  label: string; options: { value: string; label: string }[]; onChange: (value: string) => void;
}) => {
  const { Pressable, Text, View } = jest.requireActual<typeof import('react-native')>('react-native');
  return <View>{options.map(option => <Pressable key={option.value} accessibilityRole="button"
    accessibilityLabel={`${label}: ${option.label}`} onPress={() => onChange(option.value)}>
    <Text>{option.label}</Text></Pressable>)}</View>;
} }));

jest.mock('@/features/location/MapAreaFilterFields', () => ({
  MapAreaFilterFields: ({ onChange }: { onChange: (area: FilterArea) => void }) => {
    const { Pressable } = jest.requireActual<typeof import('react-native')>('react-native');
    return <>
      <Pressable accessibilityRole="button" accessibilityLabel="Tijuca"
        onPress={() => onChange({ kind: 'neighborhood', name: 'Tijuca' })} />
      <Pressable accessibilityRole="button" accessibilityLabel="Perto de mim"
        onPress={() => onChange({ kind: 'radius', radiusMeters: 1000 })} />
    </>;
  },
}));

const props = (): TerritoryFilterModalProps => ({
  initial: { ...clearedFilters, serviceType: 'Tapa-buraco' },
  canUseViewport: true, onClose: jest.fn(), onApply: jest.fn(), onLocate: jest.fn(async () => null), locationError: null,
  serviceTypeOptions: [{ value: 'all', label: 'Todos os serviços' },
    { value: 'Tapa-buraco', label: 'Tapa-buraco' }, { value: 'Iluminação Pública', label: 'Iluminação Pública' }],
  periodOptions: [{ value: 'all', label: 'Qualquer data' }, { value: '30', label: 'Últimos 30 dias' }],
});

it('mantém área, categoria e período no rascunho até confirmar', async () => {
  const p = props();
  await render(<TerritoryFilterModal {...p} />);
  expect(screen.queryByText('Quando foi aberto')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Área. Rio de Janeiro inteiro' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Tijuca' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Categoria: Iluminação' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Mais filtros' }));
  expect(screen.queryByRole('button', { name: 'Tipo de serviço 1746: Tapa-buraco' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Últimos 30 dias' }));
  expect(p.onApply).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Ver chamados' }));
  expect(p.onApply).toHaveBeenCalledWith({
    ...clearedFilters, area: { kind: 'neighborhood', name: 'Tijuca' }, macroTheme: 'lighting', period: '30',
  });
});

it('limpar age no rascunho e fechar descarta as escolhas', async () => {
  const p = props();
  await render(<TerritoryFilterModal {...p} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Em aberto' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Limpar todos os filtros' }));
  expect(screen.getByRole('button', { name: 'Todos' }).props.accessibilityState.selected).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Fechar painel' }));
  expect(p.onClose).toHaveBeenCalledTimes(1);
  expect(p.onApply).not.toHaveBeenCalled();
});

it('ignora uma posição que chega depois de fechar o painel', async () => {
  const p = props();
  let resolveLocation!: (location: FilterLocation) => void;
  p.onLocate = () => new Promise((resolve) => { resolveLocation = resolve; });
  await render(<TerritoryFilterModal {...p} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Área. Rio de Janeiro inteiro' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Perto de mim' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ver chamados' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Fechar painel' }));
  await act(async () => {
    resolveLocation({ latitude: -22.9, longitude: -43.2, capturedAt: 1, accuracyMeters: 10, neighborhood: null });
  });
  expect(p.onApply).not.toHaveBeenCalled();
});

it('aplica o bairro no toque e mantém a categoria selecionada', async () => {
  const p = props();
  p.initial = { ...p.initial, macroTheme: 'lighting' };
  await render(<TerritoryFilterModal {...p} panel="area" />);
  expect(screen.queryByRole('button', { name: 'Ver chamados' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Tijuca' }));
  expect(p.onApply).toHaveBeenCalledWith({ ...p.initial, area: { kind: 'neighborhood', name: 'Tijuca' } });
});

it('aplica a categoria no toque e mantém o bairro selecionado', async () => {
  const p = props();
  p.initial = { ...p.initial, area: { kind: 'neighborhood', name: 'Tijuca' } };
  await render(<TerritoryFilterModal {...p} panel="category" />);
  await fireEvent.press(screen.getByRole('button', { name: 'Iluminação' }));
  expect(p.onApply).toHaveBeenCalledWith({ ...p.initial, macroTheme: 'lighting', serviceType: 'all' });
});

it('mantém a área atual quando a localização falha e permite escolher um bairro', async () => {
  const p = props();
  await render(<TerritoryFilterModal {...p} panel="area" />);
  await fireEvent.press(screen.getByRole('button', { name: 'Perto de mim' }));
  expect(p.onLocate).toHaveBeenCalledTimes(1);
  expect(p.onApply).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Tijuca' }));
  expect(p.onApply).toHaveBeenCalledTimes(1);
});

it('aplica Perto de mim depois de obter a localização', async () => {
  const p = props();
  const location = { latitude: -22.9, longitude: -43.2, capturedAt: 1, accuracyMeters: 10, neighborhood: null };
  p.onLocate = async () => location;
  await render(<TerritoryFilterModal {...p} panel="area" />);
  await fireEvent.press(screen.getByRole('button', { name: 'Perto de mim' }));
  expect(p.onApply).toHaveBeenCalledWith({ ...p.initial, area: { kind: 'radius', radiusMeters: 1000 } }, location);
});

it('oferece apenas as etapas disponíveis e troca o desfecho ao mudar de situação', async () => {
  const p = props();
  p.initial = { ...p.initial, status: 'Não Encerrado' };
  p.situationDetails = ['aberto', 'em-andamento', 'atendido-parcialmente'];
  await render(<TerritoryFilterModal {...p} />);
  expect(screen.queryByRole('button', { name: 'Pendente' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Em andamento' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Encerrados' }));
  expect(screen.queryByRole('button', { name: 'Em andamento' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Qualquer desfecho' }).props.accessibilityState.selected).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Atendido parcialmente' }));
  expect(p.onApply).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Ver chamados' }));
  expect(p.onApply).toHaveBeenCalledWith({
    ...p.initial, status: 'Encerrado', statusDetail: 'atendido-parcialmente',
  });
});

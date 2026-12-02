jest.mock('react-native-keyboard-controller', () => require('react-native-keyboard-controller/jest'));
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { OnboardingFlow } from '@/features/onboarding/OnboardingFlow';
import { OnboardingGate } from '@/features/onboarding/OnboardingGate';
import { useOnboardingStore } from '@/stores/onboardingStore';
import { useMapAreaStore } from '@/stores/mapAreaStore';

const mockCaptureLocation = jest.fn();
jest.mock('@/components/ui/AppBrandGlyph', () => ({ AppBrandGlyph: () => null }));
jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' } }));
jest.mock('@/features/location/useDeviceLocation', () => ({
  useDeviceLocation: () => ({ captureLocation: mockCaptureLocation, busy: false, error: null }),
}));
jest.mock('@/features/city/NeighborhoodPicker', () => ({
  useNeighborhoodChoices: () => ({
    currentValue: '',
    selectOptions: [{ value: '', label: 'A cidade toda' }, { value: 'Copacabana', label: 'Copacabana' }, { value: 'Tijuca', label: 'Tijuca' }],
  }),
}));

beforeEach(() => {
  mockCaptureLocation.mockReset();
  useMapAreaStore.setState({ selection: { kind: 'municipality' } });
});

const goToAreaStep = async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
  expect(screen.getByRole('header', { name: 'Onde você quer olhar primeiro?' })).toBeTruthy();
};

it('explica o app com um exemplo, mostra os limites e permite voltar', async () => {
  const finish = jest.fn();
  await render(<OnboardingFlow onFinish={finish} />);
  expect(screen.getByText('Etapa 1 de 3')).toBeTruthy();
  expect(screen.getByRole('header', { name: 'Veja o que já foi pedido à Prefeitura perto de você' })).toBeTruthy();
  expect(screen.getByText(/Poste apagado, buraco, lixo na calçada/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
  expect(screen.getByText(/não é da Prefeitura e não envia pedidos/)).toBeTruthy();
  expect(screen.getByText(/Chamado encerrado nem sempre quer dizer problema resolvido/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Etapa anterior' }));
  expect(screen.getByText('Etapa 1 de 3')).toBeTruthy();
  expect(finish).not.toHaveBeenCalled();
});

it('Pular conclui sem mudar a área do mapa', async () => {
  const finish = jest.fn();
  await render(<OnboardingFlow onFinish={finish} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Pular apresentação' }));
  expect(finish).toHaveBeenCalledTimes(1);
  expect(mockCaptureLocation).not.toHaveBeenCalled();
  expect(useMapAreaStore.getState().selection).toEqual({ kind: 'municipality' });
});

it('Perto de mim usa a localização e conclui', async () => {
  mockCaptureLocation.mockResolvedValue({ latitude: -22.97, longitude: -43.18 });
  const finish = jest.fn();
  await render(<OnboardingFlow onFinish={finish} />);
  await goToAreaStep();
  await fireEvent.press(screen.getByRole('button', { name: 'Ver chamados' }));
  expect(mockCaptureLocation).toHaveBeenCalledWith(true);
  expect(finish).toHaveBeenCalledTimes(1);
});

it('sem localização, mantém a tela e oferece as outras opções', async () => {
  mockCaptureLocation.mockResolvedValue(null);
  const finish = jest.fn();
  await render(<OnboardingFlow onFinish={finish} />);
  await goToAreaStep();
  await fireEvent.press(screen.getByRole('button', { name: 'Ver chamados' }));
  expect(finish).not.toHaveBeenCalled();
  expect(screen.getByText(/Escolha um bairro ou veja a cidade toda/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: /A cidade toda/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ver chamados' }));
  expect(finish).toHaveBeenCalledTimes(1);
  expect(useMapAreaStore.getState().selection).toEqual({ kind: 'municipality' });
});

it('bairro exige uma escolha e abre o mapa nele', async () => {
  const finish = jest.fn();
  await render(<OnboardingFlow onFinish={finish} />);
  await goToAreaStep();
  await fireEvent.press(screen.getByRole('radio', { name: /Escolher um bairro/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ver chamados' }));
  expect(finish).not.toHaveBeenCalled();
  expect(screen.getByText(/Escolha um bairro na lista/)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Nome do bairro'), 'copa');
  await fireEvent.press(screen.getByRole('button', { name: 'Copacabana' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ver chamados' }));
  expect(useMapAreaStore.getState().selection).toMatchObject({ kind: 'neighborhood', name: 'Copacabana' });
  expect(finish).toHaveBeenCalledTimes(1);
  expect(mockCaptureLocation).not.toHaveBeenCalled();
});

it('rever pela Ajuda mostra só as duas telas de explicação', async () => {
  const finish = jest.fn();
  await render(<OnboardingFlow replay onFinish={finish} />);
  expect(screen.getByText('Etapa 1 de 2')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Voltar ao app' }));
  expect(finish).toHaveBeenCalledTimes(1);
  expect(mockCaptureLocation).not.toHaveBeenCalled();
});

it('o botão Voltar do sistema mantém a apresentação inicial aberta', async () => {
  const previous = useOnboardingStore.getState();
  const complete = jest.fn(async () => true);
  useOnboardingStore.setState({ hydrated: true, completed: false, complete });
  try {
    const { container } = await render(<OnboardingGate />);
    const [modal] = container.queryAll((node) => typeof node.props.onRequestClose === 'function');
    expect(modal).toBeDefined();
    await fireEvent(modal, 'requestClose');
    expect(complete).not.toHaveBeenCalled();
    expect(screen.getByText('Etapa 1 de 3')).toBeTruthy();
  } finally {
    await act(() => { useOnboardingStore.setState(previous); });
  }
});

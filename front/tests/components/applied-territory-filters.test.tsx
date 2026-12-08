import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppliedTerritoryFilters } from '@/components/territory/AppliedTerritoryFilters';
import { clearedFilters } from '@/features/territory/filterDraft';

it('expõe Área, Categoria e Filtros na ordem de navegação', async () => {
  const open = jest.fn();
  await render(<AppliedTerritoryFilters filters={clearedFilters} onOpen={open} />);
  const buttons = screen.getAllByRole('button');
  expect(buttons.map((button) => button.props.accessibilityLabel))
    .toEqual(['Área. Rio inteiro', 'Categoria. Todas', 'Filtros']);
  for (const button of buttons) await fireEvent.press(button);
  expect(open.mock.calls).toEqual([['area'], ['category'], ['filters']]);
});

it('mostra bairro, categoria e os filtros adicionais ativos', async () => {
  await render(<AppliedTerritoryFilters onOpen={jest.fn()} filters={{
    ...clearedFilters, area: { kind: 'neighborhood', name: 'Tijuca' }, macroTheme: 'lighting', period: '30',
  }} />);
  expect(screen.getByRole('button', { name: 'Área. Tijuca' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Categoria. Iluminação' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Filtros. 1' })).toBeTruthy();
});

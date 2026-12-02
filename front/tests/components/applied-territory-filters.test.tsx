import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppliedTerritoryFilters } from '@/components/territory/AppliedTerritoryFilters';
import type { FilterDraft } from '@/features/territory/filterDraft';

const none: FilterDraft = { area: { kind: 'municipality' }, status: 'all', macroTheme: 'all', serviceType: 'all', period: 'all' };

it('mostra o chip Filtros mesmo sem filtro aplicado e abre os filtros', async () => {
  const open = jest.fn();
  await render(<AppliedTerritoryFilters filters={none} onRemove={jest.fn()} onOpenFilters={open} />);
  expect(screen.queryByRole('button', { name: /Remover filtro/ })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Filtros de chamados' }));
  expect(open).toHaveBeenCalledTimes(1);
});

it('mantém as etiquetas removíveis depois do chip Filtros', async () => {
  const remove = jest.fn();
  await render(<AppliedTerritoryFilters filters={{ ...none, status: 'open' }} onRemove={remove} onOpenFilters={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: /Remover filtro/ }));
  expect(remove).toHaveBeenCalledWith('status');
});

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

it('atalhos rápidos ligam e desligam Perto de mim e as categorias principais', async () => {
  const quick = { onToggleNearby: jest.fn(), onToggleTheme: jest.fn() };
  await render(<AppliedTerritoryFilters filters={none} onRemove={jest.fn()} quick={quick} />);
  for (const label of ['Perto de mim', 'Iluminação', 'Vias e Asfalto', 'Limpeza e Lixo', 'Drenagem e Esgoto'])
    expect(screen.getByRole('button', { name: `Filtro rápido ${label}` })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Filtro rápido Perto de mim' }));
  expect(quick.onToggleNearby).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Filtro rápido Limpeza e Lixo' }));
  expect(quick.onToggleTheme).toHaveBeenCalledWith('cleaning');
});

it('atalho ligado aparece marcado e não repete a etiqueta removível', async () => {
  const filters: FilterDraft = { ...none, area: { kind: 'radius', radiusMeters: 1000 }, macroTheme: 'lighting' };
  await render(<AppliedTerritoryFilters filters={filters} onRemove={jest.fn()} quick={{ onToggleNearby: jest.fn(), onToggleTheme: jest.fn() }} />);
  expect(screen.queryByRole('button', { name: /Remover filtro/ })).toBeNull();
  expect(screen.getByRole('button', { name: 'Filtro rápido Perto de mim · 1 km' }).props.accessibilityState).toMatchObject({ selected: true });
  expect(screen.getByRole('button', { name: 'Filtro rápido Iluminação' }).props.accessibilityState).toMatchObject({ selected: true });
  expect(screen.getByRole('button', { name: 'Filtro rápido Vias e Asfalto' }).props.accessibilityState).toMatchObject({ selected: false });
});

it('categoria sem atalho continua como etiqueta removível', async () => {
  await render(<AppliedTerritoryFilters filters={{ ...none, macroTheme: 'nature' }} onRemove={jest.fn()} quick={{ onToggleNearby: jest.fn(), onToggleTheme: jest.fn() }} />);
  expect(screen.getByRole('button', { name: 'Remover filtro Árvores e Praças' })).toBeTruthy();
});

import type { OfficialMapCell } from '@/shared/official-map';
import { resolveServiceThemeId, type ServiceThemeId } from '@/shared/service-themes';

/**
 * Ícone do marcador de um chamado no mapa: sempre o da categoria geral do tipo.
 * A regra de categoria fica só em `resolveServiceThemeId`; aqui apenas nomeamos a
 * imagem registrada no mapa (subtipos herdam a categoria; o resto cai em `general`).
 */
export function markerIconName(themeId: ServiceThemeId): string {
  return `call-theme-${themeId}`;
}

export function callMarkerIcon(call: { serviceType?: string | null; serviceSubtype?: string | null }): string {
  return markerIconName(resolveServiceThemeId(call.serviceType, call.serviceSubtype));
}

/** Célula do mapa que pode trazer o tipo do chamado quando representa um só registro. */
export type TypedMapCell = OfficialMapCell & {
  serviceType?: string | null;
  serviceSubtype?: string | null;
};

/**
 * Ícone de uma célula unitária. Usa o tipo enviado pelo servidor, se houver; senão,
 * o do chamado já carregado no aparelho. Sem tipo conhecido, a célula continua como
 * ponto simples, sem inventar uma categoria.
 */
export function spatialCellIcon(cell: TypedMapCell, knownIcons: ReadonlyMap<string, string>): string | undefined {
  if (cell.count !== 1 || !cell.id) return undefined;
  if (cell.serviceType) return callMarkerIcon(cell);
  return knownIcons.get(cell.id);
}

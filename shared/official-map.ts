import type { OfficialCallsQueryParams } from './contracts.js';

export type MapViewport = { north: number; south: number; east: number; west: number };
/** Células com até este número de chamados listam os pontos, e o mapa não os agrupa. */
export const MAP_CELL_POINTS_MAX = 5;
export type OfficialMapPoint = {
  id: string;
  latitude: number;
  longitude: number;
  serviceType: string;
  serviceSubtype: string;
};
export type OfficialMapCell = {
  key: string;
  /** Only singleton cells expose a call id; aggregate cells are opened by zooming. */
  id: string | null;
  count: number;
  latitude: number;
  longitude: number;
  north: number;
  south: number;
  east: number;
  west: number;
  /** Chamados da célula quando são até MAP_CELL_POINTS_MAX; nulo acima disso.
   * Ausente em servidores anteriores a este campo. */
  points?: OfficialMapPoint[] | null;
};
export type OfficialMapSnapshot = {
  /** All matching records, independent of the camera and list pagination. */
  total: number;
  locatedTotal: number;
  unlocatedTotal: number;
  /** Matching records inside this viewport; equals the sum of cell counts. */
  visibleTotal: number;
  /** Extent of all located matches, independent of the viewport. */
  bounds: MapViewport | null;
  cells: OfficialMapCell[];
};
export type OfficialCallMapQueryParams = Omit<OfficialCallsQueryParams,
  'page' | 'limit' | 'cursor' | 'includeTotal' | 'hasCoordinates'> & {
  viewNorth: number;
  viewSouth: number;
  viewEast: number;
  viewWest: number;
};

import type { SyncCoverage } from './contracts.js';

export type PublicationState =
  | 'available'
  | 'stale'
  | 'unavailable'
  | 'restricted';
export type TerritorialGeometry =
  | { type: 'Point'; coordinates: number[] }
  | { type: 'Polygon'; coordinates: number[][][] }
  | { type: 'MultiPolygon'; coordinates: number[][][][] };
export interface SourceCoverage {
  /** Identifies the published cadastral snapshot, when the source uses snapshots. */
  publicationId?: string | null;
  /** Imported records whose neighborhood could not be confirmed. */
  unresolvedCount?: number | null;
  sourceId: string;
  state: PublicationState;
  coverage: SyncCoverage;
  referenceDate: string | null;
  publishedAt: string | null;
}
export interface PublicSource extends SourceCoverage {
  name: string;
  provider: string;
  officialUrl: string;
  attribution: string | null;
  usage: 'individual' | 'aggregate' | 'unknown';
  usageEvidenceUrl: string | null;
  sourceUpdatedAt: string | null;
}
export interface NeighborhoodSummary {
  id: string;
  municipalityId: string;
  name: string;
}
export interface NeighborhoodBoundary extends NeighborhoodSummary {
  geometry: Exclude<TerritorialGeometry, { type: 'Point' }>;
  provenance: PublicSource;
}
export interface NeighborhoodOverview {
  neighborhood: NeighborhoodSummary;
  sources: SourceCoverage[];
  calls: {
    total: number | null;
    topServices: { type: string; count: number }[];
    requestedStart: string;
    requestedEnd: string;
    availableStart: string | null;
    availableEnd: string | null;
    coverage: SyncCoverage;
  };
}
export interface TerritoryLocationResolution {
  municipalityId: string;
  insideMunicipality: boolean;
  neighborhood: { id: string; name: string } | null;
}


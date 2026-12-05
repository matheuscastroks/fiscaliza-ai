import { RIO_MUNICIPALITY_ID } from '../../constants.js';
import type { territorialBoundaries } from '../../territorial-schema.js';
import { SIURB_NEIGHBORHOOD_LAYER } from './catalog.js';
import { parseTerritorialGeometry } from './geometry.js';

export type MappingResult =
  | { kind: 'rejected'; reason: string }
  | { kind: 'valid'; value: typeof territorialBoundaries.$inferInsert };
const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;
export const normalizedName = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ');
const neighborhoodCode = (value: unknown): string | null =>
  /^\d{1,3}$/.test(String(value ?? '')) && Number(value) > 0
    ? String(value).padStart(3, '0')
    : null;

export function mapNeighborhoodBoundary(feature: unknown): MappingResult {
  const layer = SIURB_NEIGHBORHOOD_LAYER;
  try {
    const raw = feature as {
      type?: unknown;
      properties?: Record<string, unknown>;
      geometry?: unknown;
    };
    if (raw?.type !== 'Feature' || !raw.properties)
      throw new Error('Feature inválida.');
    const p = raw.properties;
    const name = text(p[layer.nameField]);
    const geometry = parseTerritorialGeometry(raw.geometry);
    if (!name) throw new Error('Nome cadastral do bairro ausente.');
    const code = neighborhoodCode(p.codbairro);
    if (
      !code ||
      !geometry ||
      geometry.type === 'Point' ||
      neighborhoodCode(p.codbnum) !== code
    )
      throw new Error('Limite ou código de bairro inválido.');
    return {
      kind: 'valid',
      value: {
        id: `rio-neighborhood:${code}`,
        municipalityId: RIO_MUNICIPALITY_ID,
        sourceId: layer.sourceId,
        externalId: code,
        name,
        geometry,
        originalData: raw,
      },
    };
  } catch (error) {
    return {
      kind: 'rejected',
      reason: error instanceof Error ? error.message : 'Cadastro inválido.',
    };
  }
}

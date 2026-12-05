import { RIO_MUNICIPALITY_ID } from './constants.js';
import { and, eq } from 'drizzle-orm';
import type { ReadDatabase } from './db.js';
import { municipalities, territorialBoundaries, dataSources } from './schema.js';
import { containsPoint, territorialError, type Geometry } from './municipality.js';
import { activeBoundaries, publishedSource } from './public-data-repository.js';
import type { TerritoryLocationResolution } from '../../shared/public-data.js';
import { SIURB_NEIGHBORHOOD_LAYER } from './integrations/siurb/catalog.js';

// As geometrias dos bairros mudam só quando uma camada nova é publicada: ficam
// em memória por versão de dados, em vez de serem lidas a cada requisição.
type BoundaryRow = { id: string; name: string; geometry: Geometry };
let boundaryCache: { version: string; rows: Promise<BoundaryRow[]> } | undefined;
// O contorno do município (grande) não muda em operação: lido uma vez.
let municipalityGeometry: Promise<Geometry | undefined> | undefined;

function rioGeometry(db: ReadDatabase): Promise<Geometry | undefined> {
  municipalityGeometry ??= db
    .select({ geometry: municipalities.geometry })
    .from(municipalities)
    .where(eq(municipalities.id, RIO_MUNICIPALITY_ID))
    .then(([row]) => {
      // Sem malha ainda (instalação nova): tenta de novo na próxima chamada.
      if (!row) municipalityGeometry = undefined;
      return row?.geometry;
    });
  municipalityGeometry.catch(() => {
    municipalityGeometry = undefined;
  });
  return municipalityGeometry;
}

export function resolvePointNeighborhood(point: { latitude: number; longitude: number }, boundaries: { id: string; name: string; geometry: Geometry }[]) {
  const matches = boundaries.filter((row) => containsPoint(row.geometry, point.latitude, point.longitude));
  return matches.length === 1 ? { id: matches[0].id, name: matches[0].name } : null;
}

export async function isInsideRioMunicipality(db: ReadDatabase, point: { latitude: number; longitude: number }): Promise<boolean> {
  const geometry = await rioGeometry(db);
  if (!geometry) throw territorialError(503, 'Malha municipal indisponível. Tente novamente.');
  return containsPoint(geometry, point.latitude, point.longitude);
}

export async function resolveTerritoryLocation(db: ReadDatabase, point: { latitude: number; longitude: number }): Promise<TerritoryLocationResolution> {
  const insideMunicipality = await isInsideRioMunicipality(db, point);
  const empty = { municipalityId: RIO_MUNICIPALITY_ID, insideMunicipality, neighborhood: null };
  if (!insideMunicipality) return empty;
  const [source] = await db
    .select({ version: dataSources.publishedRunId })
    .from(dataSources)
    .where(and(eq(dataSources.id, SIURB_NEIGHBORHOOD_LAYER.sourceId), publishedSource()));
  const version = source?.version;
  if (!version) {
    boundaryCache = undefined;
    return empty;
  }
  if (boundaryCache?.version !== version) {
    const rows = db
      .select({ id: territorialBoundaries.id, name: territorialBoundaries.name, geometry: territorialBoundaries.geometry })
      .from(territorialBoundaries).innerJoin(dataSources, eq(dataSources.id, territorialBoundaries.sourceId)).where(activeBoundaries());
    const pending = Promise.resolve(rows);
    boundaryCache = { version, rows: pending };
    pending.catch(() => { if (boundaryCache?.rows === pending) boundaryCache = undefined; });
  }
  const boundaries = await boundaryCache!.rows;
  return { municipalityId: RIO_MUNICIPALITY_ID, insideMunicipality, neighborhood: resolvePointNeighborhood(point, boundaries) };
}

import { and, eq, inArray, notInArray, sql, type SQL } from 'drizzle-orm';
import { RIO_MUNICIPALITY_ID } from './constants.js';
import type { ReadDatabase } from './db.js';
import { officialCalls } from './schema.js';
import {
  isExcludedZeladoriaSubtype,
  isZeladoriaCall,
  isZeladoriaServiceType,
  normalizeServiceType,
} from '../../shared/zeladoria.js';

// O catálogo vale para o processo inteiro: rotas que leem dentro de uma
// transação passam um objeto novo a cada pedido e não podem guardar cache nele.
const CATALOG_TTL_MS = 60 * 1000;

type Pair = { type: string; subtype: string };
type Catalog = {
  at: number;
  /** Tipos da base que têm ao menos um subtipo de zeladoria. */
  types: string[];
  /** Subtipos administrativos ou informativos publicados dentro desses tipos. */
  excludedSubtypes: string[];
};
let catalogCache: Catalog | null = null;
let pending: Promise<Catalog> | null = null;

async function distinctPairs(db: ReadDatabase): Promise<Pair[]> {
  const rows = await db
    .selectDistinct({ type: officialCalls.serviceType, subtype: officialCalls.serviceSubtype })
    .from(officialCalls)
    .where(eq(officialCalls.municipalityId, RIO_MUNICIPALITY_ID));
  return rows.filter((r): r is Pair => Boolean(r.type));
}

/**
 * Grafias exatas da base que entram no Explorar, com cache curto no processo.
 * A classificação (shared/zeladoria.ts) roda em JavaScript; o SQL recebe a
 * grafia exata, o que mantém o uso do índice de service_type.
 */
async function zeladoriaCatalog(db: ReadDatabase): Promise<Catalog> {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) return catalogCache;
  // Pedidos simultâneos compartilham a mesma leitura.
  pending ??= buildCatalog(db).finally(() => {
    pending = null;
  });
  return pending;
}

async function buildCatalog(db: ReadDatabase): Promise<Catalog> {
  const pairs = await distinctPairs(db);
  const types = new Set<string>();
  const excluded = new Set<string>();
  for (const { type, subtype } of pairs) {
    if (!isZeladoriaServiceType(type)) continue;
    if (isZeladoriaCall(type, subtype)) types.add(type);
    else if (isExcludedZeladoriaSubtype(subtype)) excluded.add(subtype);
  }
  const catalog = { at: Date.now(), types: [...types], excludedSubtypes: [...excluded] };
  // Base vazia (antes da primeira sincronização) não fica em cache.
  catalogCache = types.size > 0 ? catalog : null;
  return catalog;
}

/** Tipos da base que o Explorar mostra. */
export async function zeladoriaServiceTypes(db: ReadDatabase): Promise<string[]> {
  return (await zeladoriaCatalog(db)).types;
}

/**
 * Opções do filtro de tipo: uma por tipo, mesmo que a fonte publique o mesmo
 * nome com espaços ou caixa diferentes. Fica a grafia sem espaços sobrando.
 */
export async function zeladoriaTypeOptions(db: ReadDatabase): Promise<string[]> {
  const byKey = new Map<string, string>();
  for (const type of await zeladoriaServiceTypes(db)) {
    const key = normalizeServiceType(type);
    const current = byKey.get(key);
    if (!current || (current !== current.trim() && type === type.trim())) byKey.set(key, type);
  }
  return [...byKey.values()].map((t) => t.trim()).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/** Todas as grafias da base para o tipo escolhido no filtro. */
export async function serviceTypeSpellings(db: ReadDatabase, tipo: string): Promise<string[]> {
  const key = normalizeServiceType(tipo);
  const spellings = (await zeladoriaServiceTypes(db)).filter((t) => normalizeServiceType(t) === key);
  return spellings.length > 0 ? spellings : [tipo.trim()];
}

/**
 * Restringe consultas de descoberta (lista, mapa, panoramas, filtros) à
 * zeladoria: tipo da lista e subtipo que não seja administrativo.
 */
export async function zeladoriaCondition(db: ReadDatabase): Promise<SQL> {
  const { types, excludedSubtypes } = await zeladoriaCatalog(db);
  if (types.length === 0) return sql`false`;
  const byType = inArray(officialCalls.serviceType, types);
  if (excludedSubtypes.length === 0) return byType;
  return and(byType, notInArray(officialCalls.serviceSubtype, excludedSubtypes))!;
}

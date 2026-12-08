import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { database } from '../../../back/dist/back/src/db.js';
import { RESTRICTED_LOCATION_SUBTYPES, normalizeServiceType } from '../../../shared/zeladoria.ts';

const api = new URL(process.env.ARTIGO_API_URL || 'http://127.0.0.1:43136/api/');
const databaseUrl = new URL(process.env.ARTIGO_DATABASE_URL);
assert.equal(api.hostname, '127.0.0.1');
assert.equal(databaseUrl.hostname, '127.0.0.1');
assert.equal(databaseUrl.pathname, '/fiscaliza_artigo');
const { pool } = database(databaseUrl.href);
const directory = new URL('../../../.validation/artigo-v2/', import.meta.url);
const extraction = JSON.parse(readFileSync(new URL('./extracao.json', directory)));
const archive = JSON.parse(readFileSync(new URL('../dados/limites-siurb.geojson', import.meta.url)));
const focus = ['Santa Cruz', 'Campo Grande', 'Tijuca', 'Copacabana'];
const view = { viewNorth: -22.69, viewSouth: -23.16, viewEast: -43.09, viewWest: -43.81 };
const output = new URL('./api.json', directory);
const stage = new URL('./api-bairros.json', directory);
let token;

async function request(path, params = {}, method = 'GET', body) {
  const target = new URL(path, api);
  target.search = new URLSearchParams(params);
  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await fetch(target, {
      method, headers: {
        'X-Fiscaliza-Client': 'citizen-native',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      }, body: body ? JSON.stringify(body) : undefined,
    });
    if (response.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * (Number(response.headers.get('retry-after')) || 2)));
      continue;
    }
    assert(response.ok, `${method} ${path.split('/').slice(0, 2).join('/')} HTTP ${response.status}`);
    return (await response.json()).data;
  }
  throw new Error('Limite de requisições atingido.');
}

async function coverage(params, exhaust = false) {
  const limit = exhaust ? 1000 : 50;
  const first = await request('rio1746/calls', { ...params, limit });
  const second = first.nextCursor ? await request('rio1746/calls', {
    ...params, limit, cursor: first.nextCursor, includeTotal: false,
  }) : null;
  const ids = new Set(first.calls.map(({ id }) => id));
  let scanned = first.calls.length;
  let pages = 1;
  for (let page = second; page;) {
    for (const { id } of page.calls) ids.add(id);
    scanned += page.calls.length;
    pages++;
    page = exhaust && page.nextCursor ? await request('rio1746/calls', {
      ...params, limit, cursor: page.nextCursor, includeTotal: false,
    }) : null;
  }
  const [map, spatialList] = await Promise.all([
    request('rio1746/map', { ...params, ...view }),
    request('rio1746/calls', { ...params, hasCoordinates: true, limit: 1 }),
  ]);
  return {
    listTotal: first.total, mapTotal: map.total, mapped: map.locatedTotal,
    visible: map.visibleTotal, spatialList: spatialList.total,
    sumCells: map.cells.reduce((sum, cell) => sum + cell.count, 0),
    cells: map.cells.length, aggregatedCells: map.cells.filter((cell) => !cell.points).length,
    pages, pageSize: limit, scanned, duplicated: scanned - ids.size, exhaust,
    territoryConfirmed: first.territoryConfirmed,
  };
}

function protectedFields(call) {
  return ['latitude', 'longitude', 'streetName', 'statusJustification']
    .every((field) => call[field] === null);
}

try {
  const password = randomBytes(20).toString('hex');
  const auth = await request('auth/register', {}, 'POST', {
    name: 'Avaliação Artigo', email: `artigo-${randomBytes(8).toString('hex')}@example.invalid`, password,
  });
  token = auth.sessionToken || auth.token;
  assert(token, 'A conta descartável deve receber um token nativo.');
  const municipality = await pool.query(
    "UPDATE users SET municipality_id = '3304557' WHERE id = $1 AND email LIKE '%@example.invalid'",
    [auth.user.id],
  );
  assert.equal(municipality.rowCount, 1, 'A conta descartável precisa ter município válido.');
  const result = { city: {}, neighborhoods: {}, protected: {}, examples: {} };
  let filters;
  const periods = { startDate: '2025-09-21', endDate: '2026-09-20' };
  const reused = process.env.ARTIGO_REUSE_BAIRROS === '1';
  if (reused) Object.assign(result.neighborhoods, JSON.parse(readFileSync(stage)).neighborhoods);
  for (const bairro of reused ? [] : focus) {
    const feature = archive.features.find(({ properties }) => properties.nome === bairro);
    assert(feature, 'Bairro ausente na malha arquivada.');
    const neighborhoodId = `rio-neighborhood:${String(feature.properties.codbairro).padStart(3, '0')}`;
    const exactName = await request('rio1746/calls', { bairro, limit: 1 });
    const [dated, datedMap] = await Promise.all([
      request('rio1746/calls', { neighborhoodId, ...periods, limit: 1 }),
      request('rio1746/map', { neighborhoodId, ...periods, ...view }),
    ]);
    result.neighborhoods[bairro] = {
      ...await coverage({ neighborhoodId }, true), exactNameTotal: exactName.total,
      openedDateTotal: dated.total, openedDateMapped: datedMap.locatedTotal,
    };
    console.log(`Paginação concluída: ${bairro}`);
  }
  writeFileSync(stage, JSON.stringify({ neighborhoods: result.neighborhoods }, null, 2));
  const hiddenText = await request('rio1746/calls', {
    bairro: 'Santa Cruz', search: 'Rua de controle da avaliação', limit: 1,
  });
  result.hiddenTextMatches = hiddenText.total;
  const candidates = await pool.query(`SELECT DISTINCT ON (service_subtype)
    service_type, service_subtype, id, external_id, neighborhood_name
    FROM official_calls WHERE street_name = 'Rua de controle da avaliação'
    AND latitude IS NOT NULL AND neighborhood_name IS NOT NULL
    ORDER BY service_subtype, external_id`);
  for (const restricted of RESTRICTED_LOCATION_SUBTYPES) {
    const row = candidates.rows.find((candidate) =>
      normalizeServiceType(candidate.service_subtype).normalize('NFD').replace(/[\u0300-\u036f]/g, '') === restricted);
    assert(row, 'A projeção deve conter um controle por subtipo protegido.');
    const params = { tipo: row.service_type, subtipo: row.service_subtype };
    const list = await request('rio1746/calls', { ...params, limit: 20 });
    const map = await request('rio1746/map', { ...params, ...view });
    const byBox = await request('rio1746/calls', {
      ...params, north: -22.89, south: -22.91, east: -43.29, west: -43.31, limit: 1,
    });
    const byRadius = await request('rio1746/calls', {
      ...params, centerLatitude: -22.9, centerLongitude: -43.3, radiusMeters: 1000, limit: 1,
    });
    const protocol = await request('rio1746/calls', { search: row.external_id, limit: 1 });
    const detail = await request(`rio1746/calls/${row.id}`);
    await request(`v1/saved-calls/${row.id}`, {}, 'PUT');
    const saved = (await request('v1/saved-calls')).items.find(({ call }) => call.id === row.id)?.call;
    result.protected[row.service_subtype] = {
      thematicTotal: list.total,
      expectedTotal: extraction.protected[row.service_subtype]?.importable,
      filterAvailable: null,
      listMasked: list.calls.length > 0 && list.calls.every(protectedFields),
      withCoordinates: map.locatedTotal, boxMatches: byBox.total, radiusMatches: byRadius.total,
      protocolMasked: protocol.calls[0]?.id === row.id && protectedFields(protocol.calls[0]),
      detailMasked: protectedFields(detail), savedMasked: Boolean(saved && protectedFields(saved)),
      neighborhoodPreserved: [detail, saved, protocol.calls[0]]
        .every((call) => call?.neighborhoodName === row.neighborhood_name),
    };
  }
  const examples = await pool.query(`SELECT service_type, service_subtype, min(external_id) AS protocol
    FROM official_calls WHERE service_type IN ('Alvará', 'Danos ao meio ambiente', 'Arborização')
    GROUP BY service_type, service_subtype`);
  const pairs = Object.entries(extraction.categoryPairs);
  const alvara = examples.rows.filter((row) => row.service_type === 'Alvará');
  const exampleRows = [
    alvara.find((row) => row.service_subtype.includes('ocupação irregular')),
    ...alvara.filter((row) => !row.service_subtype.includes('ocupação irregular'))
      .sort((a, b) => a.service_subtype.localeCompare(b.service_subtype, 'pt-BR')).slice(0, 2),
    ...examples.rows.filter((row) => row.service_subtype === 'Resgate de animais silvestres'
      || row.service_subtype === 'Autorização de poda ou remoção de árvore em área particular'),
  ].filter(Boolean);
  for (const row of exampleRows) {
    const params = { tipo: row.service_type, subtipo: row.service_subtype };
    const thematic = await request('rio1746/calls', { ...params, limit: 1 });
    const protocol = await request('rio1746/calls', { search: row.protocol, limit: 1 });
    result.examples[row.service_subtype] = {
      type: row.service_type, thematic: thematic.total,
      source: pairs.filter(([pair]) => {
        const [, , type, subtype] = JSON.parse(pair);
        return type === row.service_type && subtype === row.service_subtype;
      }).reduce((sum, [, count]) => sum + count, 0),
      exactProtocol: protocol.calls[0]?.externalId === row.protocol,
    };
  }
  try {
    filters = await request('rio1746/filters');
  } catch (error) {
    result.city.filterOptions = { failure: error.message };
  }
  if (filters) {
    result.city.filterOptions = { types: filters.tipos.length, subtypes: filters.subtipos.length };
    for (const [subtype, checks] of Object.entries(result.protected)) {
      checks.filterAvailable = filters.subtipos.includes(subtype);
    }
  }
  for (const [name, path, params] of [
    ['list', 'rio1746/calls', { limit: 50 }],
    ['map', 'rio1746/map', view],
  ]) {
    try {
      const response = await request(path, params);
      result.city[name] = { total: response.total, locatedTotal: response.locatedTotal };
    } catch (error) {
      result.city[name] = { failure: error.message };
    }
  }
  writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
  console.log('Verificação agregada gravada no diretório de avaliação.');
} finally {
  await pool.end();
}

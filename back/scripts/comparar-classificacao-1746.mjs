import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BigQuery } from '@google-cloud/bigquery';
import {
  hasRestrictedCallLocation,
  isBaselineZeladoriaCall,
  isZeladoriaCall,
  ZELADORIA_APPROVED_PAIRS,
} from '../../shared/zeladoria.ts';

const inicio = '2025-09-21';
const fim = '2026-09-20';
const [mode, approvedBytes, outputPath] = process.argv.slice(2);
if (mode && (mode !== '--run' || !Number.isSafeInteger(Number(approvedBytes)) ||
    Number(approvedBytes) < 1 || !outputPath)) {
  throw new Error('Uso: node back/scripts/comparar-classificacao-1746.mjs [--run LIMITE_BYTES SAIDA.json]');
}
const root = fileURLToPath(new URL('../..', import.meta.url));
const keyFilename = process.env.GOOGLE_APPLICATION_CREDENTIALS || resolve(root, 'secrets/bigquery.json');
const projectId = process.env.GCP_PROJECT_ID || process.env.BIGQUERY_PROJECT_ID ||
  JSON.parse(readFileSync(keyFilename, 'utf8')).project_id;
const bq = new BigQuery({ projectId, keyFilename });

const query = `WITH bairros AS (
  SELECT id_bairro, IF(COUNT(*) = 1, ANY_VALUE(NULLIF(TRIM(nome), '')), NULL) AS bairro
  FROM \`datario.dados_mestres.bairro\` GROUP BY id_bairro
), fonte AS (
  SELECT c.tipo, c.subtipo, c.id_tipo, c.id_subtipo, b.bairro,
    NULLIF(TRIM(c.id_chamado), '') AS id,
    SAFE_CAST(c.latitude AS FLOAT64) BETWEEN -23.15 AND -22.7
      AND SAFE_CAST(c.longitude AS FLOAT64) BETWEEN -43.8 AND -43.1 AS ponto
  FROM \`datario.adm_central_atendimento_1746.chamado\` c
  LEFT JOIN bairros b ON b.id_bairro = c.id_bairro
  WHERE c.data_particao BETWEEN DATE '${inicio}' AND DATE '${fim}'
)
SELECT tipo, subtipo, id_tipo, id_subtipo, bairro, GROUPING(tipo) AS global,
  GROUPING(bairro) AS agrega_bairro, COUNT(*) AS total,
  COUNT(DISTINCT id) AS ids_distintos, COUNTIF(id IS NULL) AS ids_ausentes,
  COUNTIF(ponto) AS com_ponto
FROM fonte
GROUP BY GROUPING SETS ((), (tipo, subtipo, id_tipo, id_subtipo),
  (tipo, subtipo, id_tipo, id_subtipo, bairro))`;

const [dry] = await bq.createQueryJob({ query, dryRun: true });
const estimatedBytes = Number(dry.metadata.statistics.totalBytesProcessed);
console.log(JSON.stringify({ estimatedBytes, inicio, fim, dryRun: true }));
if (!mode) process.exit(0);
if (estimatedBytes > Number(approvedBytes)) throw new Error('A estimativa excedeu o limite informado.');

const mebibyte = 1024 ** 2;
const maximumBytesBilled = String(Math.ceil(Number(approvedBytes) / mebibyte) * mebibyte);
const [job] = await bq.createQueryJob({ query, maximumBytesBilled });
const [groups] = await job.getQueryResults();
const [metadata] = await job.getMetadata();
const { totalBytesProcessed, totalBytesBilled, cacheHit } = metadata.statistics.query;
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const versionFiles = ['shared/zeladoria.ts', 'back/scripts/comparar-classificacao-1746.mjs'];

const global = groups.find((r) => Number(r.global) === 1);
if (!global) throw new Error('O agregado global está ausente.');
const totals = { linhas: Number(global.total), idsDistintos: Number(global.ids_distintos), idsAusentes: Number(global.ids_ausentes) };
if (totals.linhas !== totals.idsDistintos || totals.idsAusentes !== 0) {
  throw new Error('A fonte tem IDs ausentes ou repetidos. É necessário deduplicar antes de somar IDs por serviço.');
}
const byPair = groups.filter((r) => !Number(r.global) && Number(r.agrega_bairro));
const byNeighborhood = groups.filter((r) => !Number(r.global) && !Number(r.agrega_bairro));
const sum = (rows, field) => rows.reduce((total, r) => total + Number(r[field]), 0);
if (sum(byPair, 'total') !== totals.linhas || sum(byNeighborhood, 'total') !== totals.linhas) {
  throw new Error('Os agregados de serviço e bairro não reproduzem a população.');
}

function neighborhoodBreakdown(selected) {
  const grouped = new Map();
  for (const r of byNeighborhood) {
    if (!selected(r.tipo, r.subtipo)) continue;
    const value = grouped.get(r.bairro) ??
      { bairro: r.bairro, total: 0, comCoordenadaValida: 0, comCoordenadaPublicavel: 0 };
    value.total += Number(r.total);
    value.comCoordenadaValida += Number(r.com_ponto);
    if (!hasRestrictedCallLocation(r.subtipo)) value.comCoordenadaPublicavel += Number(r.com_ponto);
    grouped.set(r.bairro, value);
  }
  return [...grouped.values()].map((r) => ({
    ...r, semCoordenadaValida: r.total - r.comCoordenadaValida,
    semCoordenadaPublicavel: r.total - r.comCoordenadaPublicavel,
  })).sort((a, b) => b.total - a.total || (a.bairro ?? '').localeCompare(b.bairro ?? '', 'pt-BR'));
}

function summarize(selected) {
  const rows = byPair.filter((r) => selected(r.tipo, r.subtipo));
  const selectedTotal = sum(rows, 'total');
  const publicCoords = sum(rows.filter((r) => !hasRestrictedCallLocation(r.subtipo)), 'com_ponto');
  const byType = new Map();
  for (const r of rows) byType.set(r.tipo, (byType.get(r.tipo) ?? 0) + Number(r.total));
  return {
    total: selectedTotal,
    idsDistintos: sum(rows, 'ids_distintos'),
    tipos: new Set(rows.map((r) => r.tipo)).size,
    subtipos: new Set(rows.map((r) => r.subtipo)).size,
    pares: new Set(rows.map((r) => JSON.stringify([r.tipo, r.subtipo]))).size,
    idsTipo: new Set(rows.map((r) => r.id_tipo).filter(Boolean)).size,
    idsSubtipo: new Set(rows.map((r) => r.id_subtipo).filter(Boolean)).size,
    comCoordenadaValida: sum(rows, 'com_ponto'),
    comCoordenadaPublicavel: publicCoords,
    porTipo: [...byType].map(([tipo, total]) => ({ tipo, total })).sort((a, b) => b.total - a.total),
    porServico: rows.map((r) => ({
      tipo: r.tipo, subtipo: r.subtipo, idTipo: r.id_tipo, idSubtipo: r.id_subtipo, total: Number(r.total),
      comCoordenadaValida: Number(r.com_ponto),
      comCoordenadaPublicavel: hasRestrictedCallLocation(r.subtipo) ? 0 : Number(r.com_ponto),
    })).sort((a, b) => b.total - a.total),
    porBairro: neighborhoodBreakdown(selected),
  };
}
const anterior = summarize(isBaselineZeladoriaCall);
const revisada = summarize(isZeladoriaCall);
const additions = byPair.filter((r) => isZeladoriaCall(r.tipo, r.subtipo) && !isBaselineZeladoriaCall(r.tipo, r.subtipo));
const expectedIds = new Map(ZELADORIA_APPROVED_PAIRS.map(([typeId, subtypeId]) => [subtypeId, typeId]));
const idDivergences = additions.filter((r) => expectedIds.get(String(r.id_subtipo)) !== String(r.id_tipo))
  .map((r) => ({ tipo: r.tipo, subtipo: r.subtipo, idTipo: r.id_tipo, idSubtipo: r.id_subtipo, total: Number(r.total) }));
const result = {
  extraidoEm: new Date().toISOString(),
  periodo: { inicio, fim, campo: 'data_particao' },
  codigo: { commit: head, arquivos: Object.fromEntries(versionFiles.map((file) =>
    [file, createHash('sha256').update(readFileSync(resolve(root, file))).digest('hex')])) },
  consulta: { sql: query, jobId: job.id, estimatedBytes, processedBytes: Number(totalBytesProcessed), billedBytes: Number(totalBytesBilled), cacheHit },
  fonte: totals,
  anterior,
  revisada,
  acrescimo: revisada.total - anterior.total,
  adicoes: additions.map((r) => ({ tipo: r.tipo, subtipo: r.subtipo, idTipo: r.id_tipo, idSubtipo: r.id_subtipo, total: Number(r.total) }))
    .sort((a, b) => b.total - a.total),
  divergenciasIds: idDivergences,
};
writeFileSync(resolve(outputPath), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({
  fonte: totals, anterior: anterior.total, revisada: revisada.total, acrescimo: result.acrescimo,
  paresNovos: result.adicoes.length, idDivergences: idDivergences.length,
  comCoordenadaValida: revisada.comCoordenadaValida, comCoordenadaPublicavel: revisada.comCoordenadaPublicavel,
  estimatedBytes, processedBytes: Number(totalBytesProcessed), billedBytes: Number(totalBytesBilled), cacheHit,
}));

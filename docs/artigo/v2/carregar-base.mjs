import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { mapRawRowToOfficialCall } from '../../../back/dist/back/src/integrations/rio1746/mapper.js';
import { hasRestrictedCallLocation, isZeladoriaCall, RESTRICTED_LOCATION_SUBTYPES } from '../../../shared/zeladoria.ts';

const require = createRequire(new URL('../../../back/package.json', import.meta.url));
const { BigQuery } = require('@google-cloud/bigquery');
const { Client } = require('pg');
const directory = new URL('../../../.validation/artigo-v2/', import.meta.url);
const query = readFileSync(new URL('./dados/extracao-funcional.sql', import.meta.url), 'utf8');
const baseline = JSON.parse(readFileSync(new URL('../dados/auditoria-definitiva.json', import.meta.url), 'utf8'));
const params = {
  pares: baseline.revisada.porServico.map(({ tipo, subtipo }) => `${tipo ?? ''}\u001f${subtipo ?? ''}`),
  protegidos: RESTRICTED_LOCATION_SUBTYPES,
};
const approvedBytes = Number(process.argv[2] || 0);
const keyFilename = process.env.GOOGLE_APPLICATION_CREDENTIALS;
const projectId = process.env.BIGQUERY_PROJECT_ID ||
  (keyFilename && JSON.parse(readFileSync(keyFilename, 'utf8')).project_id);
const bigquery = new BigQuery({ projectId, keyFilename });
const fields = {
  id: 'id', externalId: 'external_id', serviceCategory: 'service_category',
  serviceType: 'service_type', serviceSubtype: 'service_subtype',
  officialStatus: 'official_status', officialSituation: 'official_situation',
  officialSituationType: 'official_situation_type', statusJustification: 'status_justification',
  openedAt: 'opened_at', closedAt: 'closed_at', streetName: 'street_name',
  neighborhoodId: 'neighborhood_id', neighborhoodName: 'neighborhood_name',
  latitude: 'latitude', longitude: 'longitude', sourcePartitionDate: 'source_partition_date',
};

async function main() {
  const [dry] = await bigquery.createQueryJob({ query, params, dryRun: true });
  const estimatedBytes = Number(dry.metadata.statistics.totalBytesProcessed);
  console.log(JSON.stringify({ estimatedBytes }));
  if (!approvedBytes) return;

  const connectionString = process.env.ARTIGO_DATABASE_URL;
  const database = new URL(connectionString);
  if (database.hostname !== '127.0.0.1' || database.pathname !== '/fiscaliza_artigo')
    throw new Error('Banco de avaliação local obrigatório.');
  if (estimatedBytes > approvedBytes) throw new Error('Estimativa acima do teto informado.');
  const pg = new Client({ connectionString });
  await pg.connect();
  try {
    const { rows: [{ empty }] } = await pg.query('SELECT NOT EXISTS (SELECT 1 FROM official_calls) AS empty');
    if (!empty) throw new Error('Use um banco de estudo recém-migrado.');
    const [job] = process.env.ARTIGO_JOB_ID
      ? [bigquery.job(process.env.ARTIGO_JOB_ID, { location: process.env.ARTIGO_JOB_LOCATION || 'US' })]
      : await bigquery.createQueryJob({ query, params, maximumBytesBilled: String(approvedBytes) });
    console.log(JSON.stringify({ jobId: job.id, location: job.location }));
    const columns = Object.entries(fields);
    const metrics = { received: 0, imported: 0, selected: 0, selectedWithoutOpenedAt: 0,
      missingIdentity: 0, categoryPairs: {}, neighborhoods: {}, protected: {}, coordinates: {} };
    let options = { autoPaginate: false, maxResults: 10000 };
    await pg.query('BEGIN');
    while (options) {
      const [rows, next] = await job.getQueryResults(options);
      options = next;
      const batch = [];
      for (const row of rows) {
        metrics.received++;
        if (!row.id_chamado) { metrics.missingIdentity++; continue; }
        const call = mapRawRowToOfficialCall(row);
        const selected = isZeladoriaCall(row.tipo, row.subtipo);
        const protectedCall = hasRestrictedCallLocation(row.subtipo);
        const pair = JSON.stringify([row.id_tipo, row.id_subtipo, row.tipo, row.subtipo, row.categoria, selected]);
        metrics.categoryPairs[pair] = (metrics.categoryPairs[pair] || 0) + 1;
        if (selected) {
          metrics.selected++;
          const coordinate = row.classe_coordenada;
          if (protectedCall) {
            if (call.latitude !== null || call.longitude !== null) {
              throw new Error('A fonte projetada retornou posição individual de um subtipo protegido.');
            }
            // Campos deliberadamente fictícios para testar a máscara na leitura.
            if (coordinate === 'plausible') {
              call.latitude = -22.9;
              call.longitude = -43.3;
            }
            call.streetName = 'Rua de controle da avaliação';
            call.statusJustification = 'Justificativa de controle da avaliação';
          }
          const county = call.neighborhoodName || '';
          const groups = [metrics.coordinates,
            metrics.neighborhoods[county] ??= {},
            ...(protectedCall ? [metrics.protected[row.subtipo] ??= {}] : [])];
          for (const group of groups) {
            for (const key of ['total', coordinate, protectedCall ? 'restricted' : 'unrestricted',
              ...(protectedCall && coordinate === 'plausible' ? ['plausibleRestricted'] : []),
              ...(!protectedCall && coordinate === 'plausible' ? ['publishable'] :
                [county ? 'unpublishableWithNeighborhood' : 'unpublishableWithoutNeighborhood']),
              ...(call.openedAt ? ['importable'] : []),
              ...(call.openedAt && !protectedCall && coordinate === 'plausible' && call.latitude === null
                ? ['positionSuppressedOutsideKnownPairs'] : [])]) {
              group[key] = (group[key] || 0) + 1;
            }
          }
        }
        if (!call.openedAt) {
          if (selected) metrics.selectedWithoutOpenedAt++;
          continue;
        }
        batch.push(call);
      }
      for (let start = 0; start < batch.length; start += 3000) {
        const chunk = batch.slice(start, start + 3000);
        const values = chunk.flatMap((row) => columns.map(([key]) => row[key]));
        const parameters = chunk.map((_, index) =>
          '(' + columns.map((_, column) => '$' + (1 + index * columns.length + column)).join(',') + ')');
        await pg.query(`INSERT INTO official_calls (${columns.map(([, name]) => name).join(',')})
          VALUES ${parameters.join(',')}`, values);
        metrics.imported += chunk.length;
      }
      if (metrics.received % 100000 < rows.length) console.log(`Lidos ${metrics.received}`);
    }
    await pg.query(
      `INSERT INTO sync_checkpoints (id, last_partition, records_imported, status, last_synced_at)
       VALUES ('rio1746_calls', '2026-09-20', $1, 'success', now())
       ON CONFLICT (id) DO UPDATE SET last_partition = EXCLUDED.last_partition,
         records_imported = EXCLUDED.records_imported, status = EXCLUDED.status,
         last_synced_at = EXCLUDED.last_synced_at`, [metrics.imported],
    );
    await pg.query('COMMIT');
    await pg.query('ANALYZE official_calls');
    const [metadata] = await job.getMetadata();
    const stats = metadata.statistics.query;
    mkdirSync(directory, { recursive: true });
    writeFileSync(new URL('./extracao.json', directory), JSON.stringify({
      jobId: job.id, location: job.location, extractedAt: new Date().toISOString(),
      estimatedBytes, processedBytes: Number(stats.totalBytesProcessed),
      billedBytes: Number(stats.totalBytesBilled), cacheHit: stats.cacheHit, ...metrics,
    }, null, 2) + '\n');
    console.log(JSON.stringify({ received: metrics.received, imported: metrics.imported, selected: metrics.selected }));
  } finally {
    await pg.end();
  }
}

main().catch((error) => {
  console.error(error.code || error.name, String(error.message).replace(/\bDetail:.*$/s, '').slice(0, 250));
  process.exitCode = 1;
});

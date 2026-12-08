// Auditoria de coordenadas de toda a base (21/09/2025 a 20/09/2026), sem o recorte de zeladoria.
// Uso na raiz: node back/scripts/audit-coordenadas.mjs [run]. Sem "run", só estima o volume.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'back/package.json'));
const { BigQuery } = require('@google-cloud/bigquery');
const keyFilename = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(root, 'secrets/bigquery.json');
const projectId = process.env.GCP_PROJECT_ID || JSON.parse(fs.readFileSync(keyFilename, 'utf8')).project_id;
const bq = new BigQuery({ projectId, keyFilename });
const T = '`datario.adm_central_atendimento_1746.chamado`';
const NOPT = `(latitude IS NULL OR longitude IS NULL OR latitude=0 OR longitude=0)`;
const BBOX = `(latitude BETWEEN -23.1 AND -22.7 AND longitude BETWEEN -43.8 AND -43.1)`;
const W = `data_particao BETWEEN DATE '2025-09-21' AND DATE '2026-09-20'`;
const Q = {
 yearly: `SELECT EXTRACT(YEAR FROM data_particao) ano, COUNT(*) total, COUNTIF(${NOPT}) sem_ponto, COUNTIF(NOT ${NOPT} AND NOT ${BBOX}) fora_bbox FROM ${T} GROUP BY 1 ORDER BY 1`,
 monthly: `SELECT FORMAT_DATE('%Y-%m',data_particao) mes, COUNT(*) total, COUNTIF(${NOPT}) sem_ponto FROM ${T} WHERE ${W} GROUP BY 1 ORDER BY 1`,
 tipo: `SELECT tipo, COUNT(*) total, COUNTIF(${NOPT}) sem_ponto FROM ${T} WHERE ${W} GROUP BY 1 ORDER BY total DESC LIMIT 25`,
 canal: `SELECT id_origem_ocorrencia canal, COUNT(*) total, COUNTIF(${NOPT}) sem_ponto FROM ${T} WHERE ${W} GROUP BY 1 ORDER BY total DESC LIMIT 15`,
 bairro: `SELECT b.nome bairro, COUNT(*) total, COUNTIF(${NOPT}) sem_ponto FROM ${T} c LEFT JOIN \`datario.dados_mestres.bairro\` b ON c.id_bairro=b.id_bairro WHERE c.data_particao BETWEEN DATE '2025-09-21' AND DATE '2026-09-20' GROUP BY 1 ORDER BY total DESC`,
 status: `SELECT status, COUNT(*) total, COUNTIF(${NOPT}) sem_ponto FROM ${T} WHERE ${W} GROUP BY 1 ORDER BY total DESC LIMIT 10`,
};
const out = {}; let sum = 0;
for (const [k,q] of Object.entries(Q)) {
  const [j] = await bq.createQueryJob({ query: q, dryRun: true });
  const b = Number(j.metadata.statistics.totalBytesProcessed); sum += b; out[k] = { bytes: b };
}
console.log('dry-run bytes', JSON.stringify(Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.bytes]))), 'sum', sum);
if (process.argv[2] !== 'run' || sum > 5e9) process.exit(0);
for (const [k,q] of Object.entries(Q)) { const [r] = await bq.query({ query: q, maximumBytesBilled: '2000000000' }); out[k].rows = r; }
const outputDirectory = path.join(root, '.validation/artigo');
fs.mkdirSync(outputDirectory, { recursive: true });
fs.writeFileSync(path.join(outputDirectory, 'auditoria-coordenadas-2025-09-21_2026-09-20.json'), JSON.stringify(out, null, 1));
console.log('done');

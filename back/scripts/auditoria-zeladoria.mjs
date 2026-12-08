// Auditoria reproduzível do recorte de zeladoria do Explorar sobre a base aberta do 1746.
//
// Requer Node 22.18 ou mais novo, que importa o .ts compartilhado sem compilação
// (em 22.13 a 22.17, rode com node --experimental-strip-types).
//
// As datas entram como literais para o BigQuery podar as
// partições; com parâmetros a estimativa varria a tabela inteira.
//
// Credenciais: GOOGLE_APPLICATION_CREDENTIALS (ou secrets/bigquery.json) e
// GCP_PROJECT_ID; sem a variável, usa o project_id da chave. Nada é impresso.
//
// O BigQuery agrega por tipo e subtipo, também com recortes por mês e bairro. A classificação usa a
// mesma função usada pela API (shared/zeladoria.ts), para que o número
// publicado use exatamente o critério do código. Coordenada válida segue o
// importador (back/src/integrations/rio1746/mapper.ts): latitude e longitude
// numéricas, diferentes de zero e dentro do retângulo do município.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EXCLUDED_SUBTYPE_RULES,
  ZELADORIA_SERVICE_TYPES,
  isExcludedZeladoriaSubtype,
  isZeladoriaCall,
  isZeladoriaServiceType,
} from '../../shared/zeladoria.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const require = createRequire(path.join(root, 'back/package.json'));
const { BigQuery } = require('@google-cloud/bigquery');

const [inicio, fim, flag] = process.argv.slice(2);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
if (!DAY.test(inicio ?? '') || !DAY.test(fim ?? '') || inicio > fim) {
  console.error('Uso: node back/scripts/auditoria-zeladoria.mjs AAAA-MM-DD AAAA-MM-DD [--run]');
  process.exit(2);
}
const MAX_BYTES = 2_000_000_000;

const keyFilename = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(root, 'secrets/bigquery.json');
const projectId =
  process.env.GCP_PROJECT_ID ||
  process.env.BIGQUERY_PROJECT_ID ||
  JSON.parse(fs.readFileSync(keyFilename, 'utf8')).project_id;
const bq = new BigQuery({ projectId, keyFilename });

const TABLE = '`datario.adm_central_atendimento_1746.chamado`';
const VALID_POINT = `(SAFE_CAST(c.latitude AS FLOAT64) IS NOT NULL AND SAFE_CAST(c.longitude AS FLOAT64) IS NOT NULL
  AND SAFE_CAST(c.latitude AS FLOAT64) != 0 AND SAFE_CAST(c.longitude AS FLOAT64) != 0
  AND SAFE_CAST(c.latitude AS FLOAT64) BETWEEN -23.15 AND -22.7
  AND SAFE_CAST(c.longitude AS FLOAT64) BETWEEN -43.8 AND -43.1)`;

const queries = {
  tiposNaFonte: {
    query: `SELECT COUNT(DISTINCT tipo) AS tipos FROM ${TABLE} WHERE tipo IS NOT NULL`,
  },
  porTipoESubtipo: {
    query: `WITH chamados AS (
  SELECT c.tipo, c.subtipo, FORMAT_DATE('%Y-%m', c.data_particao) AS mes,
    NULLIF(TRIM(b.nome), '') AS bairro, ${VALID_POINT} AS ponto_valido
  FROM ${TABLE} c
  LEFT JOIN \`datario.dados_mestres.bairro\` b ON c.id_bairro = b.id_bairro
  WHERE c.data_particao BETWEEN DATE '${inicio}' AND DATE '${fim}'
)
SELECT tipo, subtipo, mes, bairro, GROUPING(mes) AS agrega_mes,
  GROUPING(bairro) AS agrega_bairro, COUNT(*) AS total,
  COUNTIF(ponto_valido) AS com_ponto,
  COUNTIF(NOT ponto_valido AND bairro IS NOT NULL) AS sem_ponto_com_bairro
FROM chamados
GROUP BY GROUPING SETS ((tipo, subtipo), (tipo, subtipo, mes), (tipo, subtipo, bairro))`,
  },
};

let estimated = 0;
for (const [name, q] of Object.entries(queries)) {
  const [job] = await bq.createQueryJob({ ...q, dryRun: true });
  const bytes = Number(job.metadata.statistics.totalBytesProcessed);
  q.bytes = bytes;
  estimated += bytes;
  console.log(`${name}: ${(bytes / 1e6).toFixed(1)} MB (estimativa)`);
}
console.log(`total estimado: ${(estimated / 1e6).toFixed(1)} MB`);
if (flag !== '--run') process.exit(0);
if (estimated > MAX_BYTES) {
  console.error('Estimativa acima do limite; nada foi executado.');
  process.exit(1);
}

const run = async (q) => (await bq.query({ ...q, maximumBytesBilled: String(MAX_BYTES) }))[0];
const [{ tipos: tiposNaFonte }] = await run(queries.tiposNaFonte);
const groups = (await run(queries.porTipoESubtipo)).map((r) => ({
  tipo: r.tipo ?? null,
  subtipo: r.subtipo ?? null,
  mes: r.mes ?? null,
  bairro: r.bairro ?? null,
  agregaMes: Number(r.agrega_mes),
  agregaBairro: Number(r.agrega_bairro),
  total: Number(r.total),
  comPonto: Number(r.com_ponto),
  semPontoComBairro: Number(r.sem_ponto_com_bairro),
}));
const rows = groups.filter((r) => r.agregaMes && r.agregaBairro);

const pct = (part, whole) => (whole ? Math.round((part / whole) * 10000) / 100 : null);
const sum = (list, key) => list.reduce((acc, r) => acc + r[key], 0);

const inTypes = rows.filter((r) => isZeladoriaServiceType(r.tipo));
const zeladoria = rows.filter((r) => isZeladoriaCall(r.tipo, r.subtipo));
const excludedBySubtype = inTypes.filter((r) => !isZeladoriaCall(r.tipo, r.subtipo) && isExcludedZeladoriaSubtype(r.subtipo));

const total = sum(rows, 'total');
const totalComPonto = sum(rows, 'comPonto');
const zTotal = sum(zeladoria, 'total');
const zComPonto = sum(zeladoria, 'comPonto');
const zSemPontoComBairro = sum(zeladoria, 'semPontoComBairro');

function distribuicao(campo, agrega) {
  const recortes = new Map();
  for (const row of groups) {
    if (row[agrega] || !isZeladoriaCall(row.tipo, row.subtipo)) continue;
    const chave = row[campo];
    const recorte = recortes.get(chave) ?? { [campo]: chave, total: 0, comCoordenadaValida: 0, semCoordenadaValidaComBairro: 0 };
    recorte.total += row.total;
    recorte.comCoordenadaValida += row.comPonto;
    recorte.semCoordenadaValidaComBairro += row.semPontoComBairro;
    recortes.set(chave, recorte);
  }
  return [...recortes.values()].map((recorte) => ({
    ...recorte,
    semCoordenadaValida: recorte.total - recorte.comCoordenadaValida,
    percentualSemCoordenada: pct(recorte.total - recorte.comCoordenadaValida, recorte.total),
  }));
}

const tiposNoPeriodo = new Set(rows.map((r) => r.tipo).filter(Boolean));
const tiposIncluidos = [...new Set(zeladoria.map((r) => r.tipo))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

const git = (...args) => {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
};

const result = {
  extraidoEm: new Date().toISOString(),
  codigo: {
    commit: git('rev-parse', 'HEAD'),
    alteracoesNaoComitadas: Boolean(git('status', '--porcelain', '--', 'shared/zeladoria.ts', 'back/scripts/auditoria-zeladoria.mjs')),
  },
  fonte: 'datario.adm_central_atendimento_1746.chamado',
  periodo: { campo: 'data_particao', inicio, fim },
  criterio: {
    tiposDaLista: [...ZELADORIA_SERVICE_TYPES],
    subtiposExcluidosPorPrefixo: EXCLUDED_SUBTYPE_RULES.map((r) => ({ ...r })),
    coordenadaValida: 'latitude e longitude numéricas, diferentes de zero, latitude entre -23,15 e -22,7 e longitude entre -43,8 e -43,1',
    bairroIdentificado: 'id_bairro tem nome associado em datario.dados_mestres.bairro',
    documento: 'docs/classificacao-zeladoria.md',
  },
  consultas: Object.fromEntries(
    Object.entries(queries).map(([k, q]) => [k, { sql: q.query, parametros: q.params ?? null, bytesEstimados: q.bytes }]),
  ),
  resultado: {
    tiposNaFonteTodoHistorico: Number(tiposNaFonte),
    tiposNoPeriodo: tiposNoPeriodo.size,
    tiposIncluidosComChamadosNoPeriodo: tiposIncluidos.length,
    tiposIncluidos,
    chamadosNoPeriodo: { total, comCoordenadaValida: totalComPonto, semCoordenadaValida: total - totalComPonto, percentualSemCoordenada: pct(total - totalComPonto, total) },
    zeladoria: {
      total: zTotal,
      percentualDoPeriodo: pct(zTotal, total),
      comCoordenadaValida: zComPonto,
      semCoordenadaValida: zTotal - zComPonto,
      semCoordenadaValidaComBairro: zSemPontoComBairro,
      semCoordenadaValidaSemBairro: zTotal - zComPonto - zSemPontoComBairro,
      percentualComCoordenada: pct(zComPonto, zTotal),
      percentualSemCoordenada: pct(zTotal - zComPonto, zTotal),
    },
    foraDoRecorte: {
      total: total - zTotal,
      porTipoForaDaLista: total - zTotal - sum(excludedBySubtype, 'total'),
      porSubtipoAdministrativo: sum(excludedBySubtype, 'total'),
    },
    subtiposExcluidosEncontrados: excludedBySubtype
      .map((r) => ({ tipo: r.tipo, subtipo: r.subtipo, total: r.total }))
      .sort((a, b) => b.total - a.total),
    tiposForaDaListaMaisFrequentes: Object.entries(
      rows
        .filter((r) => !isZeladoriaServiceType(r.tipo) && !isZeladoriaCall(r.tipo, r.subtipo))
        .reduce((acc, r) => ({ ...acc, [r.tipo ?? '(sem tipo)']: (acc[r.tipo ?? '(sem tipo)'] ?? 0) + r.total }), {}),
    )
      .map(([tipo, n]) => ({ tipo, total: n }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 25),
    zeladoriaPorTipo: tiposIncluidos
      .map((tipo) => {
        const list = zeladoria.filter((r) => r.tipo === tipo);
        const t = sum(list, 'total');
        const c = sum(list, 'comPonto');
        return { tipo, total: t, comCoordenadaValida: c, percentualSemCoordenada: pct(t - c, t) };
      })
      .sort((a, b) => b.total - a.total),
    zeladoriaPorMes: distribuicao('mes', 'agregaMes').sort((a, b) => a.mes.localeCompare(b.mes)),
    zeladoriaPorBairro: distribuicao('bairro', 'agregaBairro').sort((a, b) => b.total - a.total),
  },
};

const outputDirectory = path.join(root, '.validation/artigo');
fs.mkdirSync(outputDirectory, { recursive: true });
const out = path.join(outputDirectory, `auditoria-zeladoria-${inicio}_${fim}.json`);
fs.writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
console.log(`gravado em ${path.relative(root, out)}`);
console.log(JSON.stringify({ chamados: result.resultado.chamadosNoPeriodo, zeladoria: result.resultado.zeladoria }, null, 2));

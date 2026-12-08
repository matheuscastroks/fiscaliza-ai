import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { hasRestrictedCallLocation } from '../../../shared/zeladoria.ts';

const require = createRequire(new URL('../../../back/package.json', import.meta.url));
const sharp = require('sharp');
const here = new URL('./', import.meta.url);
const privateDir = new URL('../../../.validation/artigo-v2/', import.meta.url);
const read = (filename, dir = here) => JSON.parse(readFileSync(new URL(filename, dir), 'utf8'));
const save = (filename, content) => writeFileSync(new URL(filename, here), content);
const previous = read('../dados/auditoria-definitiva.json');
const current = existsSync(new URL('auditoria-nova.json', privateDir))
  ? read('auditoria-nova.json', privateDir)
  : existsSync(new URL('dados/auditoria-reexecutada.json', here)) ? read('dados/auditoria-reexecutada.json') : null;
const metrics = existsSync(new URL('extracao.json', privateDir)) ? read('extracao.json', privateDir) : null;
const apiComplete = existsSync(new URL('api.json', privateDir))
  ? read('api.json', privateDir)
  : existsSync(new URL('evidencias/api-dados-reais.json', here)) ? read('evidencias/api-dados-reais.json') : null;
const api = apiComplete || (existsSync(new URL('api-bairros.json', privateDir)) ? read('api-bairros.json', privateDir) : null);
const format = new Intl.NumberFormat('pt-BR');
const focus = ['Santa Cruz', 'Campo Grande', 'Tijuca', 'Copacabana'];
const header = [
  'bairro', 'selecionados', 'coordenadas_plausiveis', 'publicaveis', 'ausentes_ou_invalidas',
  'plausiveis_restritas', 'sem_posicao_com_bairro', 'sem_posicao_sem_bairro',
];

function csv(filename, headers, rows) {
  const quote = (cell) => cell == null ? '' : `"${String(cell).replaceAll('"', '""')}"`;
  save(filename, [headers.join(','), ...rows.map((row) => row.map(quote).join(','))].join('\n') + '\n');
}

const historical = previous.revisada.porBairro.map((row) => [
  row.bairro, row.total, row.comCoordenadaValida, row.comCoordenadaPublicavel,
  row.semCoordenadaValida, row.comCoordenadaValida - row.comCoordenadaPublicavel,
  row.bairro ? row.semCoordenadaPublicavel : 0, row.bairro ? 0 : row.semCoordenadaPublicavel,
]);
const total = [null, ...header.slice(1).map((_, index) =>
  historical.reduce((sum, row) => sum + row[index + 1], 0))];
assert.deepEqual(total, [null, 738243, 457308, 437529, 280935, 19779, 297871, 2843]);
csv('dados/cobertura-definitiva-por-bairro.csv', header, historical);
csv('dados/adicoes-tematicas.csv', ['id_tipo', 'id_subtipo', 'tipo', 'subtipo', 'total'],
  previous.adicoes.map((row) => [row.idTipo, row.idSubtipo, row.tipo, row.subtipo, row.total]));
csv('dados/subtipos-protegidos.csv', ['tipo', 'subtipo', 'total', 'plausiveis_restritas', 'sem_coordenadas_validas'],
  previous.revisada.porServico.filter((row) => hasRestrictedCallLocation(row.subtipo))
    .map((row) => [row.tipo, row.subtipo, row.total, row.comCoordenadaValida, row.total - row.comCoordenadaValida]));

if (current) {
  save('dados/auditoria-reexecutada.json', JSON.stringify(current, null, 2) + '\n');
  const overview = (audit) => ({
    fonte: audit.fonte.linhas, selecionados: audit.revisada.total,
    anteriores: audit.anterior.total, coordenadasPlausiveis: audit.revisada.comCoordenadaValida,
    publicaveis: audit.revisada.comCoordenadaPublicavel,
    protegidas: audit.revisada.comCoordenadaValida - audit.revisada.comCoordenadaPublicavel,
    semPosicaoComBairro: audit.revisada.porBairro.filter((row) => row.bairro)
      .reduce((sum, row) => sum + row.semCoordenadaPublicavel, 0),
    semPosicaoSemBairro: audit.revisada.porBairro.filter((row) => !row.bairro)
      .reduce((sum, row) => sum + row.semCoordenadaPublicavel, 0),
  });
  const historical = overview(previous);
  const rerun = overview(current);
  csv('dados/comparacao-extracoes.csv', ['medida', 'definitiva', 'reexecucao', 'diferenca'],
    Object.entries(rerun).map(([key, value]) => [key, historical[key], value, value - historical[key]]));
}

if (metrics) {
  const { categoryPairs, neighborhoods, ...aggregate } = metrics;
  assert.equal(Object.values(categoryPairs).reduce((sum, n) => sum + n, 0) + aggregate.missingIdentity, aggregate.received);
  assert.equal(Object.values(neighborhoods).reduce((sum, row) => sum + row.total, 0), aggregate.selected);
  save('dados/reextracao-resumo.json', JSON.stringify(aggregate, null, 2) + '\n');
  const keys = ['total', 'plausible', 'publishable', 'missing', 'invalid', 'restricted',
    'plausibleRestricted', 'unpublishableWithNeighborhood', 'unpublishableWithoutNeighborhood', 'importable',
    'positionSuppressedOutsideKnownPairs'];
  csv('dados/reextracao-por-bairro.csv', ['bairro', ...keys], Object.entries(neighborhoods)
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([name, row]) => [name, ...keys.map((key) => row[key] || 0)]));
  // Colapsa rótulos com frequência muito baixa em uma única linha, sem relacioná-los a territórios.
  const pairs = Object.entries(categoryPairs).map(([key, count]) => [...JSON.parse(key), count]);
  const categories = new Map();
  const types = new Set();
  for (const [typeId, subtypeId, type, subtype, category] of pairs) {
    const key = JSON.stringify([typeId, subtypeId, type, subtype]);
    types.add(typeId);
    if (!categories.has(key)) categories.set(key, new Set());
    categories.get(key).add(category);
  }
  save('dados/taxonomia-resumo.json', JSON.stringify({
    tiposPorId: types.size, pares: categories.size,
    paresEmMaisDeUmaCategoria: [...categories.values()].filter((values) => values.size > 1).length,
  }, null, 2) + '\n');
  const frequent = pairs.filter((row) => row[6] >= 5);
  const other = pairs.filter((row) => row[6] < 5).reduce((sum, row) => sum + row[6], 0);
  csv('dados/reextracao-por-categoria-e-servico.csv',
    ['id_tipo', 'id_subtipo', 'tipo', 'subtipo', 'categoria', 'selecionado', 'total'],
    [...frequent.sort((a, b) => b[6] - a[6]), [null, null, null, null, 'Combinações com menos de 5 registros', null, other]]);
}

if (api) {
  if (apiComplete) save('evidencias/api-dados-reais.json', JSON.stringify(api, null, 2) + '\n');
  csv('dados/cobertura-observada-na-api.csv', [
    'bairro', 'lista', 'mapa', 'diferenca', 'soma_dos_grupos', 'grupos', 'paginas_percorridas',
    'registros_percorridos', 'duplicados', 'lista_periodo_por_data_abertura',
  ], focus.map((bairro) => {
    const row = api.neighborhoods[bairro];
    return [bairro, row.listTotal, row.mapped, row.listTotal - row.mapped, row.sumCells,
      row.cells, row.pages, row.scanned, row.duplicated, row.openedDateTotal];
  }));
}

const palette = { map: '#155b72', extra: '#e0a24a', unavailable: '#9ca9b4', ink: '#132a38', grid: '#dce3e8' };
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const label = (x, y, s, attrs = '') => `<text x="${x}" y="${y}" ${attrs}>${escape(s)}</text>`;
const rect = (x, y, w, h, fill, attrs = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${attrs}/>`;

async function figure(name, title, body, width = 1080, height = 510) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><title>${escape(title)}</title>${rect(0, 0, width, height, '#fff')}<g font-family="Arial, sans-serif" font-size="18" fill="${palette.ink}">${body}</g></svg>\n`;
  save(`figuras/${name}.svg`, svg);
  await sharp(Buffer.from(svg), { density: 300 }).png().toFile(
    decodeURIComponent(new URL(`figuras/${name}.png`, here).pathname).replace(/^\/(?=[A-Za-z]:)/, ''));
}

const rows = focus.map((name) => {
  if (api) {
    const measured = api.neighborhoods[name];
    return [name, measured.listTotal, measured.mapped, measured.listTotal - measured.mapped, 0];
  }
  if (current) {
    const row = current.revisada.porBairro.find(({ bairro }) => bairro === name);
    return [name, row.total, row.comCoordenadaPublicavel, row.semCoordenadaPublicavel, 0];
  }
  const [, count, , map, , , listOnly, unavailable] = historical.find((row) => row[0] === name);
  return [name, count, map, listOnly, unavailable];
});
const chart = [
  label(48, 52, 'Cobertura do mapa e da lista por bairro', 'font-size="30" font-weight="700"'),
  label(48, 84, 'Proporção do total selecionado no bairro (%)'),
  ...[0, 25, 50, 75, 100].flatMap((value) => {
    const x = 240 + value * 6.3;
    return [label(x, 121, value, 'text-anchor="middle" font-size="15"'),
      `<path d="M${x} 132v235" stroke="${palette.grid}"/>`];
  }),
  ...rows.flatMap(([bairro, count, map, onlyList, unavailable], index) => {
    const y = 145 + 58 * index;
    const mapWidth = 630 * map / count;
    const listWidth = 630 * onlyList / count;
    return [
      label(48, y + 25, bairro, 'font-weight="700"'),
      rect(240, y, mapWidth, 35, palette.map),
      rect(240 + mapWidth, y, listWidth, 35, palette.extra),
      ...(unavailable ? [rect(240 + mapWidth + listWidth, y, 630 * unavailable / count, 35, palette.unavailable)] : []),
      label(240 + mapWidth / 2, y + 24, `${(100 * map / count).toFixed(1).replace('.', ',')}%`,
        'fill="white" text-anchor="middle" font-weight="700"'),
      label(895, y + 24, `n = ${format.format(count)}`, 'font-size="16"'),
    ];
  }),
  rect(48, 403, 18, 18, palette.map), label(76, 419, 'Com posição publicável'),
  rect(368, 403, 18, 18, palette.extra), label(396, 419, 'Recuperável pela lista, sem ponto'),
  label(48, 455, 'Fonte: Central 1746 / Data.Rio. Partições de 21/09/2025 a 20/09/2026.', 'font-size="15"'),
  label(48, 480, api ? 'Contagens observadas na API isolada com a projeção anual.'
    : current ? 'Cobertura calculada a partir dos agregados da reexecução anual.'
      : 'Cobertura calculada a partir dos agregados da auditoria definitiva de 06/12/2026.', 'font-size="15"'),
];
await figure('cobertura-mapa-e-lista', 'Cobertura do mapa e da lista por bairro', chart.join(''));

const steps = [
  ['Central 1746', 'Chamados e classificação', 'administrativa'],
  ['Seleção temática', 'Tipo e subtipo de serviço', 'e finalidade da solicitação'],
  ['Proteção', 'Restrições sobre posição,', 'logradouro e justificativa'],
  ['Consulta', 'Mapa, lista por bairro,', 'protocolo e acompanhamento'],
];
const architecture = [
  label(48, 54, 'Como os registros da Central 1746 chegam à consulta', 'font-size="29" font-weight="700"'),
  ...steps.flatMap(([title, first, second], index) => {
    const x = 48 + 250 * index;
    return [
      rect(x, 102, 216, 112, '#edf3f6', 'rx="8"'),
      label(x + 14, 135, title, 'font-size="21" font-weight="700"'),
      label(x + 14, 164, first, 'font-size="15"'),
      label(x + 14, 187, second, 'font-size="15"'),
      ...(index < steps.length - 1 ? [`<path d="M${x + 220} 157h23m-6-5 6 5-6 5" fill="none" stroke="#155b72" stroke-width="2"/>`] : []),
    ];
  }),
  label(48, 260, 'A referência territorial combina o bairro informado no Data.Rio e o cadastro de limites do SIURB/IPP.', 'font-size="16"'),
  label(48, 293, 'Fonte: Central 1746 / Data.Rio e SIURB/IPP. Elaboração com base na arquitetura do Fiscaliza Aí.', 'font-size="15"'),
];
await figure('arquitetura-e-criterios', 'Como os registros da Central 1746 chegam à consulta', architecture.join(''), 1080, 325);

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');

test('call cards: lista e sheet compartilham um único CallSummary com metadados cívicos', () => {
  const read = (...parts) => fs.readFileSync(path.join(ROOT_DIR, ...parts), 'utf8');
  const summary = read('components', 'official', 'CallSummary.tsx');
  const row = read('components', 'official', 'OfficialCallRow.tsx');
  const preview = read('components', 'territory', 'TerritoryPreviewCard.tsx');

  assert.ok(summary.includes('formatRelativeAge'), 'CallSummary must format relative age (e.g. Há X dias)');
  assert.ok(summary.includes('resolveOfficialCallDeadline') && summary.includes('isOverdue'), 'CallSummary must resolve overdue deadlines');
  assert.ok(row.includes('<CallSummary'), 'a lista usa o resumo completo');
  // No mapa, só o essencial: sem protocolo nem órgão.
  assert.ok(preview.includes('<CallPreview'), 'o card do mapa usa o resumo curto');
  const short = summary.slice(summary.indexOf('export function CallPreview'));
  assert.ok(!short.includes('externalId') && !short.includes('agencyName'), 'card do mapa sem protocolo e órgão');
  for (const [name, content] of [['OfficialCallRow', row], ['TerritoryPreviewCard', preview]]) {
    assert.ok(!content.includes('slaBadge') && !content.includes('categoryBadge'), `${name} must not duplicate the summary markup`);
  }
});

test('detalhe do chamado: salvar é a ação principal do rodapé e o portal fica ao lado', () => {
  const screen = fs.readFileSync(path.join(ROOT_DIR, 'features', 'city', 'call-details', 'OfficialCallDetailsScreen.tsx'), 'utf8');
  const footer = screen.slice(screen.indexOf('styles.actionRow'));
  assert.match(footer, /title=\{isSaved \? 'Salvo' : 'Salvar chamado'\}/);
  assert.match(footer, /variant=\{isSaved \? 'secondary' : 'primary'\}/);
  assert.match(footer, /accessibilityRole="checkbox"/);
  assert.match(footer, /<OfficialChannel title="Portal 1746" variant="secondary" \/>/);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');

test('a lupa da barra de abas vai para o mapa e anima a cápsula a partir da direita', () => {
  const bar = fs.readFileSync(path.join(ROOT_DIR, 'components/ui/AppTabBar.tsx'), 'utf8');
  const queries = fs.readFileSync(path.join(ROOT_DIR, 'features/territory/useTerritoryQueries.ts'), 'utf8');
  assert.ok(bar.includes("pathname: '/(tabs)/TerritoryScreen'") && bar.includes("lookup: 'search'"));
  assert.ok(bar.includes('searchProgress.value * (capsuleWidth - BAR_HEIGHT)') && bar.includes('withTiming(targetProgress'));
  assert.ok(bar.includes('right: 0'));
  assert.ok(queries.includes('setSearchOpen(true)'));
});

test('decluttered filter modal: removes duplicate geographical selectors and adopts frameless civic sections', () => {
  const content = ['TerritoryFilterModal.tsx', 'TerritoryFilterModal.styles.ts']
    .map((name) => fs.readFileSync(path.join(ROOT_DIR, 'components', 'territory', name), 'utf8'))
    .join(String.fromCharCode(10));

  // Declutter: removed redundant scope banner from modal body
  assert.ok(
    !content.includes('Recorte territorial em exibição'),
    'Filter modal must NOT render redundant scope banner inside sheet body',
  );
  assert.ok(
    content.includes('filterFormContainer'),
    'Filter modal must use frameless filterFormContainer instead of nested cards',
  );
  assert.ok(content.includes('filterAreaLabel(area)') && content.includes('<MapAreaFilterFields'), 'Area details stay in the same filter panel');
  assert.ok(
    !content.includes('Abrangência territorial'),
    'Must NOT duplicate Todo o Rio vs Área no mapa inside filter modal',
  );

  // Preserves civic filtering; public facility toggles were removed
  assert.ok(
    content.includes('CIVIC_MACRO_THEMES'),
    'Filter modal must preserve civic macro themes',
  );
  assert.ok(
    content.includes('filteredServiceOptions'),
    'Filter modal must filter specific subservices dynamically',
  );
  assert.ok(
    !content.includes('facilityCardsContainer'),
    'Filter modal must not offer public facility category toggles',
  );
  assert.ok(
    content.includes('modalFooter'),
    'Must preserve sticky modal footer with reset and apply actions',
  );
});

test('territory screen: respects architecture constraints and line ceiling', () => {
  const screenPath = path.join(ROOT_DIR, 'app', '(tabs)', 'TerritoryScreen.tsx');
  const content = fs.readFileSync(screenPath, 'utf8');

  const lines = content.split('\n').length;
  assert.ok(
    lines < 600,
    `TerritoryScreen should stay below 600 lines, currently at ${lines}`,
  );

  assert.ok(
    content.includes('closeSearch(); handleMapClick();'),
    'Tocar fora do campo no mapa deve recolher a busca',
  );
});

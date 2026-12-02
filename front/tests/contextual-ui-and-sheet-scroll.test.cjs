const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');

test('territory filter modal: bottom sheet enables smooth scrolling without nestedScroll deadlock', () => {
  const content = fs.readFileSync(path.join(ROOT_DIR, 'components', 'territory', 'TerritoryFilterModal.tsx'), 'utf8');
  assert.ok(
    !content.includes('nestedScrollEnabled={true}'),
    'Must NOT set nestedScrollEnabled on BottomSheetScrollView to avoid Android gesture deadlocks',
  );
  assert.ok(
    content.includes('modalFooter'),
    'Must render modalFooter for filter actions',
  );
  assert.ok(
    content.indexOf('</BottomSheetScrollView>') < content.indexOf('style={[styles.modalFooter') &&
      !content.includes('footerComponent='),
    'The footer must follow the scroll view in the layout so it cannot cover filter options',
  );
});

test('app bottom sheet modal: does not constrain outer container with rigid paddingBottom', () => {
  const sheetModalPath = path.join(ROOT_DIR, 'components', 'ui', 'AppBottomSheetModal.tsx');
  assert.ok(fs.existsSync(sheetModalPath), 'AppBottomSheetModal.tsx must exist');

  const content = fs.readFileSync(sheetModalPath, 'utf8');
  assert.ok(
    !content.includes('{ paddingBottom: Math.max(insets.bottom, spacing.md) }'),
    'Must not force rigid paddingBottom on the outer container wrapping scrollable children',
  );
});

test('territory screen: applies the visible area from filters and preserves the quick map controls', () => {
  const screenPath = path.join(ROOT_DIR, 'app', '(tabs)', 'TerritoryScreen.tsx');
  assert.ok(fs.existsSync(screenPath), 'TerritoryScreen.tsx must exist');

  const content = fs.readFileSync(screenPath, 'utf8');
  assert.ok(
    content.includes('hasMovedCamera'),
    'Must track whether user moved camera away from default query area',
  );
  assert.ok(
    content.includes('(hasMovedCamera || areaOnly)'),
    'Must conditionally reveal Buscar nesta área only when camera moved or area filter is active',
  );
  assert.ok(
    content.includes('rightMapDock'),
    'Must dock map positioning and framing buttons into a clean vertical right dock',
  );
  assert.ok(
    content.includes("nextArea.kind === 'viewport'") && !content.includes('contextualAreaPillContainer'),
    'Visible-area search belongs to the filters sheet',
  );
});

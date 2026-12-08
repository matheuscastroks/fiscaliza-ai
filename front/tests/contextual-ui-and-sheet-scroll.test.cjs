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
    content.includes('footerComponent={showForm ? renderFooter : undefined}') &&
      content.includes('snapPoint - headerHeight - spacing.xxl - (showForm ? footerHeight : insets.bottom)'),
    'The scroll view must reserve space for the fixed filter footer',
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

test('territory screen: shares visible area search between the map and filters', () => {
  const screenPath = path.join(ROOT_DIR, 'app', '(tabs)', 'TerritoryScreen.tsx');
  assert.ok(fs.existsSync(screenPath), 'TerritoryScreen.tsx must exist');

  const content = fs.readFileSync(screenPath, 'utf8');
  assert.ok(
    content.includes('hasMovedCamera'),
    'Must track whether user moved camera away from default query area',
  );
  assert.ok(
    content.includes('canUseViewport={mapAvailable && visibleViewport !== null}'),
    'The filters can use the area whenever the map has measured it',
  );
  assert.ok(
    content.includes('<TerritoryMapDock'),
    'Must dock map positioning and framing buttons into a clean vertical right dock',
  );
  assert.ok(
    content.includes("nextArea.kind === 'viewport'") && content.includes('<TerritoryMapActions') &&
      content.match(/searchVisibleArea\(\)/g)?.length === 2,
    'Both the filter and the map action use the same viewport search',
  );
});

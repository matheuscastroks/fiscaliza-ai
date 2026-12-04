const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function evaluateTs(filePath, mocks = {}) {
  const source = ts.transpileModule(fs.readFileSync(filePath, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      jsx: ts.JsxEmit.React,
    },
  }).outputText;
  const mod = { exports: {} };
  const customRequire = (id) => {
    if (id in mocks) return mocks[id];
    return require(id);
  };
  const fn = vm.runInNewContext(
    '(function(require,module,exports,process){' + source + '\n})',
    {},
  );
  fn(customRequire, mod, mod.exports, process);
  return mod.exports;
}

test('spatial cells skip list GeoJSON while detail markers still convert', () => {
  const source = fs.readFileSync('components/ui/MapboxMapView.tsx', 'utf8');
  const [, buildShape] = source.match(/const markersResult = useMemo\(([\s\S]*?), \[hasSpatialCells, markers, performanceDiagnostics\]\);/);
  const markers = [{ id: 'call-1' }];
  const emptyShape = { type: 'FeatureCollection', features: [] };
  const detailShape = { type: 'FeatureCollection', features: [{}] };
  let conversions = 0;
  const render = (hasSpatialCells) => vm.runInNewContext('(' + buildShape + ')()', {
    hasSpatialCells, markers, performanceDiagnostics: false, EMPTY_MARKERS_SHAPE: emptyShape,
    buildMarkersFeatureCollection(input) {
      assert.equal(input, markers);
      conversions++;
      return detailShape;
    },
  });

  assert.equal(render(true).shape, emptyShape);
  assert.equal(conversions, 0);
  assert.equal(render(false).shape, detailShape);
  assert.equal(conversions, 1);
});

test('a detail pin press opens its marker by GeoJSON id', () => {
  const source = fs.readFileSync('components/ui/MapboxMapView.tsx', 'utf8');
  const ast = ts.createSourceFile('map.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let callback;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'handleShapePress') {
      callback = node.initializer.arguments[0].getText(ast);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(callback);
  const opened = [];
  const handler = vm.runInNewContext(ts.transpileModule('(' + callback + ')', {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText, { onMarkerClick: (id) => opened.push(id) });
  handler({ features: [{ id: 'call-1' }] });
  handler({ features: [{ properties: { id: 'call-2' } }] });
  handler({ features: [] });
  assert.deepEqual(opened, ['call-1', 'call-2']);
});

test('package.json and app.json register @rnmapbox/maps and remove legacy map packages', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.ok(
    pkg.dependencies['@rnmapbox/maps'],
    '@rnmapbox/maps should be installed',
  );
  assert.equal(pkg.dependencies['mapbox-gl'], undefined, 'mapbox-gl is unused (no web map) and must not be a dependency');
  assert.equal(
    pkg.dependencies['expo-maps'],
    undefined,
    'expo-maps should be removed',
  );
  assert.equal(
    pkg.dependencies['react-native-maps'],
    undefined,
    'react-native-maps should be removed',
  );
  assert.equal(
    fs.existsSync('components/ui/OsmMapView.tsx'),
    false,
    'legacy OsmMapView.tsx must be removed',
  );

  const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
  const mapboxPlugin = appJson.expo.plugins.find(
    (p) => (Array.isArray(p) ? p[0] : p) === '@rnmapbox/maps',
  );
  assert.ok(
    mapboxPlugin,
    '@rnmapbox/maps plugin should be registered in app.json',
  );

  const resolvedConfig = require('../app.config.js')({ config: appJson.expo });
  const resolvedMapboxPlugin = resolvedConfig.plugins.find(
    (p) => (Array.isArray(p) ? p[0] : p) === '@rnmapbox/maps',
  );
  assert.ok(
    resolvedMapboxPlugin,
    'app.config.js should preserve the @rnmapbox/maps config plugin',
  );
  assert.equal(
    resolvedConfig.android?.config?.googleMaps,
    undefined,
    'legacy googleMaps config must not remain in app.config.js',
  );
});

test('all map screens and components integrate MapboxMapView with zero legacy remnants', () => {
  for (const filePath of [
    'app/(tabs)/TerritoryScreen.tsx',
    'components/ui/ItemLocationMap.tsx',
  ]) {
    const source = fs.readFileSync(filePath, 'utf8');
    assert.ok(
      !source.includes('OsmMapView'),
      `${filePath} must not reference OsmMapView`,
    );
    assert.ok(
      !source.includes('expo-maps'),
      `${filePath} must not reference expo-maps`,
    );
    assert.ok(
      !source.includes('react-native-maps'),
      `${filePath} must not reference react-native-maps`,
    );
    assert.ok(
      source.includes('MapboxMapView'),
      `${filePath} must integrate MapboxMapView`,
    );
  }
});

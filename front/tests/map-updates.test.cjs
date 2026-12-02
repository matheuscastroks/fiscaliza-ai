const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function loadMapboxHelpers() {
  return require('@/features/territory/mapboxGeometry');
}

test('buildMarkersFeatureCollection converts 14,000 markers into a GeoJSON FeatureCollection with selection state', () => {
  const { buildMarkersFeatureCollection, mapboxStyleUrl } = loadMapboxHelpers();
  const markers = Array.from({ length: 14000 }, (_, i) => ({
    id: `call-${i}`,
    latitude: -22.9 - (i % 100) * 0.001,
    longitude: -43.2 - Math.floor(i / 100) * 0.001,
    title: `Chamado ${i}`,
    kind: 'official',
    color: '#0072BB',
  }));

  const collection = buildMarkersFeatureCollection(markers, 'call-42');
  assert.equal(collection.type, 'FeatureCollection');
  assert.equal(collection.features.length, 14000);
  assert.deepEqual(collection.features[42].geometry, {
    type: 'Point',
    coordinates: [markers[42].longitude, markers[42].latitude],
  });
  assert.equal(collection.features[42].properties.selected, 1);
  assert.equal(collection.features[0].properties.selected, 0);
  assert.equal(mapboxStyleUrl(false), 'mapbox://styles/mapbox/streets-v12');
  assert.equal(mapboxStyleUrl(true), 'mapbox://styles/mapbox/standard', 'o mapa escuro usa o Standard noturno, com nomes de lugares');
});

test('normalizeBoundaryFeatureCollection normalizes raw Polygon, Feature and FeatureCollection', () => {
  const { normalizeBoundaryFeatureCollection } = loadMapboxHelpers();

  const polygon = {
    type: 'Polygon',
    coordinates: [
      [
        [-43.2, -22.9],
        [-43.1, -22.9],
        [-43.1, -22.8],
        [-43.2, -22.9],
      ],
    ],
  };

  const normalized = normalizeBoundaryFeatureCollection(polygon);
  assert.equal(normalized.type, 'FeatureCollection');
  assert.equal(normalized.features.length, 1);
  assert.deepEqual(normalized.features[0].geometry, polygon);

  const empty = normalizeBoundaryFeatureCollection(null);
  assert.deepEqual(empty, { type: 'FeatureCollection', features: [] });
});

test('TerritoryScreen updates viewportRef on pan without triggering state re-renders and delegates list/filters', () => {
  const source = fs.readFileSync('app/(tabs)/TerritoryScreen.tsx', 'utf8') + ['useTerritoryController', 'useTerritoryQueries', 'useTerritoryView'].map((n) => fs.readFileSync(`features/territory/${n}.ts`, 'utf8')).join(String.fromCharCode(10));
  assert.ok(
    source.includes('viewportRef.current = {'),
    'onRegionChange should update viewportRef.current without calling setRegion on every frame',
  );
  assert.ok(
    source.includes('setAppliedBounds(visibleViewport)'),
    'Area search applies the measured visible bounds instead of estimating them from the center and zoom',
  );
  assert.ok(
    !source.includes('if (!isFocused) return null;'),
    'TerritoryScreen should stay mounted across tab switches to preserve the Mapbox instance',
  );
  assert.ok(
    source.includes('TerritoryListView') &&
      source.includes('TerritoryFilterModal') && !source.includes('TerritoryFilterBar'),
    'TerritoryScreen should delegate list and filter controls to dedicated components',
  );
  for (const file of ['app/(tabs)/TerritoryScreen.tsx', 'features/territory/useTerritoryController.ts', 'features/territory/useTerritoryQueries.ts', 'features/territory/useTerritoryView.ts']) {
    const lines = fs.readFileSync(file, 'utf8').split(String.fromCharCode(10)).length;
    assert.ok(lines < 600, `${file} should stay below 600 lines, currently ${lines}`);
  }
});

test('marker icons follow the general category and the zoom limit fits the whole municipality', () => {
  const { buildMarkersFeatureCollection, zoomToFitBounds } = loadMapboxHelpers();
  const { callMarkerIcon, spatialCellIcon } = require('@/features/territory/markerIcons');
  assert.equal(callMarkerIcon({ serviceType: 'Iluminação Pública', serviceSubtype: 'Lâmpada apagada' }), 'call-theme-lighting');
  assert.equal(callMarkerIcon({ serviceType: 'Assunto sem categoria', serviceSubtype: null }), 'call-theme-general');
  const cell = { key: '1:1', id: 'c1', count: 1, latitude: -22.9, longitude: -43.2, north: -22.9, south: -22.9, east: -43.2, west: -43.2 };
  assert.equal(spatialCellIcon(cell, new Map([['c1', 'call-theme-road']])), 'call-theme-road');
  assert.equal(spatialCellIcon({ ...cell, serviceType: 'Remoção de entulho' }, new Map()), 'call-theme-cleaning', 'tipo enviado pelo servidor tem prioridade');
  assert.equal(spatialCellIcon(cell, new Map()), undefined, 'sem tipo conhecido, sem ícone inventado');
  assert.equal(spatialCellIcon({ ...cell, id: null, count: 4 }, new Map()), undefined, 'grupos não têm ícone');

  const shape = buildMarkersFeatureCollection([{ id: 'a', latitude: -22.9, longitude: -43.2, icon: 'call-theme-road' }, { id: 'b', latitude: -22.9, longitude: -43.2 }]);
  assert.equal(shape.features[0].properties.icon, 'call-theme-road');
  assert.equal('icon' in shape.features[1].properties, false);

  const rio = { northEast: [-43.1, -22.74], southWest: [-43.8, -23.08] };
  const zoom = zoomToFitBounds(rio, 360, 700);
  // 0,7° de longitude em 360 pt: 512·2^z·0,7/360 = 360 → z ≈ 8,5.
  assert.ok(zoom > 8.3 && zoom < 8.7, `zoom ${zoom}`);
  assert.ok(zoomToFitBounds(rio, 720, 700) > zoom, 'tela mais larga permite aproximar mais');
  assert.equal(zoomToFitBounds(rio, 0, 700), undefined);
});

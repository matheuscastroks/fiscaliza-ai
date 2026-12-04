const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

test('map transport preserves filters and cancellation while excluding list pagination', async () => {
  const module = { exports: {} };
  const requests = [];
  const result = { total: 3, locatedTotal: 2, unlocatedTotal: 1, visibleTotal: 2,
    cells: [{ count: 2, points: [{ id: 'a' }, { id: 'b' }] }] };
  const source = ts.transpileModule(fs.readFileSync('services/officialCalls.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(source, { module, exports: module.exports, URLSearchParams,
    require: () => ({ request: async (...args) => { requests.push(args); return result; } }),
  });
  const signal = new AbortController().signal;
  const params = { viewNorth: -22, viewSouth: -23, viewEast: -43, viewWest: -44,
    tipo: 'Iluminação', search: 'Lâmpada', tema: 'infraestrutura', situacao: 'Aberto',
    startDate: '2026-11-01', endDate: '2026-11-13', bairro: 'Centro',
    limit: 50, page: 2, cursor: 'old-list-cursor', includeTotal: false, hasCoordinates: true };
  assert.equal(await module.exports.fetchOfficialMap(params, signal), result);
  assert.equal(requests.length, 1);
  const [received] = requests;
  const url = new URL('http://local' + received[0]);
  assert.equal(url.pathname, '/rio1746/map');
  for (const key of ['tipo','search','tema','situacao','startDate','endDate','bairro','viewNorth','viewSouth','viewEast','viewWest']) assert.equal(url.searchParams.get(key), String(params[key]));
  for (const key of ['page','limit','cursor','includeTotal','hasCoordinates']) assert.equal(url.searchParams.has(key), false);
  assert.equal(received[3], signal);
});

test('changing filters during a camera move queries only the settled viewport', () => {
  const module = { exports: {} };
  const initial = { latitude: -22.9, longitude: -43.2, latitudeDelta: 0.2, longitudeDelta: 0.3 };
  const bounds = { north: -22.8, south: -22.9, east: -43.15, west: -43.2 };
  const requests = [];
  let visible = null;
  let settled;
  let stateIndex;

  const dependencies = {
    react: {
      useCallback: (callback) => callback,
      useState: (initialValue) => stateIndex++ === 0
        ? [visible, (update) => { visible = update(visible); }]
        : [initialValue],
    },
    '@tanstack/react-query': {
      useQuery: ({ enabled, queryFn }) => {
        if (enabled) queryFn({ signal: new AbortController().signal });
        return {};
      },
    },
    '@/services/officialCalls': {
      fetchOfficialMap: ({ tipo, viewNorth, viewEast }) => requests.push([tipo, viewNorth, viewEast]),
    },
    '@/hooks/useDebouncedValue': { useDebouncedValue: (viewport) => settled ??= viewport },
    './mapAreaSearch': { sameMapViewport: (a, b) => a === b },
  };
  const source = ts.transpileModule(fs.readFileSync('features/territory/useSpatialCalls.ts', 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(source, { module, exports: module.exports, require: (name) => dependencies[name] });
  const render = (tipo) => {
    stateIndex = 0;
    return module.exports.useSpatialCalls({ tipo }, true, 'scope', initial);
  };

  render('Árvore').setSpatialViewport({ visibleBounds: bounds });
  assert.equal(render('Iluminação').viewportPending, true);
  assert.equal(requests.length, 1);
  settled = bounds;
  assert.equal(render('Iluminação').viewportPending, false);
  assert.deepEqual(requests[1], ['Iluminação', bounds.north, bounds.east]);
});

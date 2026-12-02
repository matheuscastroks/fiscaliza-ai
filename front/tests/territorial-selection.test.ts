import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseTerritorialEntries,
  resolveNeighborhood,
  scriptJson,
} from '../features/territory/selectors.ts';
import {
  countLabel,
  coverageLabel,
  evidenceScope,
  periodLabel,
} from '../features/territory/evidence.ts';

test('unknown count is not zero and partial source never claims complete coverage', () => {
  assert.equal(countLabel(null), 'Indisponível');
  assert.equal(countLabel(0), '0');
  assert.equal(coverageLabel('partial'), 'Cobertura parcial');
  assert.equal(coverageLabel('unknown'), 'Cobertura não confirmada');
});
test('historical ranges and links preserve their evidence scope', () => {
  const dates = { startDate: '2024-01-01', endDate: '2024-01-31' };
  assert.equal(periodLabel(dates), '01/01/2024 a 31/01/2024');
  assert.deepEqual(evidenceScope('rio-neighborhood:005', 'official', dates), {
    neighborhoodId: 'rio-neighborhood:005',
    layer: 'official',
    ...dates,
  });
});

test('the territory shows only official calls, including calls without coordinates', () => {
  const calls = [{ id: 'with-point', latitude: -22.9 }, { id: 'no-point', latitude: null }];
  assert.deepEqual(
    chooseTerritorialEntries(calls, ['official']).map((x) => [x.type, x.item.id]),
    [['official', 'with-point'], ['official', 'no-point']],
  );
  assert.deepEqual(chooseTerritorialEntries(calls, []), []);
});
test('switching neighborhood requires a unique identity', () => {
  const options = [
    { id: '1', name: 'São Cristóvão' },
    { id: '2', name: 'Centro' },
  ];
  assert.equal(resolveNeighborhood('sao cristovao', options)?.id, '1');
  assert.equal(resolveNeighborhood('  SÃO CRISTÓVÃO  ', options)?.id, '1');
  assert.equal(resolveNeighborhood('bairro inexistente', options), null);
  assert.equal(resolveNeighborhood(' ', [{ get name() { throw new Error('municipal scope must not scan neighborhoods'); }, id: 'unused' }]), null);
  assert.equal(
    resolveNeighborhood('Centro', [...options, { id: '3', name: 'CENTRO' }]),
    null,
  );
});
test('map protocol cannot close its script with a source label containing markup', () => {
  const value = { title: '</script><img src=x onerror=alert(1)>\u2028' };
  const encoded = scriptJson(value);
  assert.ok(!encoded.includes('<'));
  assert.deepEqual(JSON.parse(encoded), value);
});

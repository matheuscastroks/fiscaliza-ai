const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

test('neighborhood picker merges boundary names with the names published by the 1746, without duplicates', () => {
  let boundaries = [];
  let official = [];
  const mod = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync('features/city/NeighborhoodPicker.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext('(function(require,module,exports){' + source + '\n})')((name) => {
    if (name === 'react') return { useMemo: fn => fn() };
    if (name === 'react/jsx-runtime') return { jsx: (_type, props) => props };
    if (name === '@/features/territory/usePublicData') return { useNeighborhoods: () => ({ data: boundaries }) };
    if (name === '@/features/city/useOfficialCalls') return { useOfficialFilters: () => ({ data: { bairros: official } }) };
    if (name === 'react-native') return { StyleSheet: { create: (styles) => styles } };
    if (name === '@/theme') return { layout: { touchTarget: {}, radius: {} }, spacing: {} };
    if (name === '@/theme/typography') return { fontFamilies: {}, fontSizes: {} };
    if (name.startsWith('@/components/ui/')) return {};
    if (name === '@/shared/neighborhood') return { normalizeNeighborhood: text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() };
    throw new Error(name);
  }, mod, mod.exports);
  const props = { options: ['Tijuca', 'Centro'], value: 'Centro', onChange: () => {} };
  const fallback = mod.exports.useNeighborhoodChoices(props.options, props.value);
  assert.deepEqual(Array.from(fallback.selectOptions, item => item.value), ['', 'Centro', 'Tijuca']);
  assert.equal(fallback.currentValue, 'Centro');
  // Catálogo geográfico incompleto: nomes do 1746 completam a lista (sem repetir "Centro").
  boundaries = [{ id: 'canonical', name: 'São Cristóvão' }];
  official = ['Centro', 'Abolição', 'sao cristovao'];
  const merged = mod.exports.useNeighborhoodChoices(props.options, 'sao cristovao');
  assert.deepEqual(Array.from(merged.selectOptions, item => item.value), ['', 'Abolição', 'Centro', 'São Cristóvão', 'Tijuca']);
  assert.equal(merged.currentValue, 'São Cristóvão');
});

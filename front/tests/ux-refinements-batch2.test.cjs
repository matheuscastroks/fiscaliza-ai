const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');

test('follow screen: includes dynamic count badges in tab filters', () => {
  const followPath = path.join(ROOT_DIR, 'app', '(tabs)', 'FollowScreen.tsx');
  assert.ok(fs.existsSync(followPath), 'FollowScreen.tsx must exist');

  const content = fs.readFileSync(followPath, 'utf8');
  assert.ok(content.includes('Todos (${savedCalls.length})'), 'Must show total saved count in tab');
  assert.ok(content.includes('Em aberto (${openCount})'), 'Must show open count in tab');
  assert.ok(content.includes('Encerrados (${closedCount})'), 'Must show closed count in tab');
  assert.ok(!content.includes('na tela inicial'), 'Must not reference outdated initial screen');
});

test('official call details: provides quick protocol share/copy pill', () => {
  const detailsPath = path.join(ROOT_DIR, 'features', 'city', 'call-details', 'OfficialCallDetailsScreen.tsx');
  assert.ok(fs.existsSync(detailsPath), 'OfficialCallDetailsScreen.tsx must exist');

  const content = fs.readFileSync(detailsPath, 'utf8');
  assert.ok(content.includes('protocolPill'), 'Must define protocol pill styling');
  assert.ok(content.includes('copy-outline'), 'Must render copy/share icon next to protocol');
});

test('preferences do not change the map startup scope', () => {
  const settingsPath = path.join(ROOT_DIR, 'app', 'SettingsScreen.tsx');

  const settingsContent = fs.readFileSync(settingsPath, 'utf8');
  assert.ok(!settingsContent.includes('Bairro inicial do mapa'), 'SettingsScreen must not change the map startup scope');
});

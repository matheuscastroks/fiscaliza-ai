const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');

test('app header: supports hideUserAvatar to prevent duplicate avatars', () => {
  const headerFile = path.join(ROOT_DIR, 'components', 'ui', 'AppHeader.tsx');
  const content = fs.readFileSync(headerFile, 'utf8');

  assert.ok(
    content.includes('hideUserAvatar?: boolean'),
    'AppHeaderProps must accept hideUserAvatar prop',
  );
  assert.ok(
    content.includes('<MenuButton floating hideUserAvatar={hideUserAvatar} />'),
    'AppHeader must forward hideUserAvatar to the shared menu button',
  );
  const menuButton = fs.readFileSync(path.join(ROOT_DIR, 'components', 'ui', 'MenuButton.tsx'), 'utf8');
  assert.ok(
    menuButton.includes('user && !hideUserAvatar'),
    'MenuButton must respect hideUserAvatar when rendering the avatar',
  );
});

test('menu button: one shared component opens the side menu on the map and on every tab header', () => {
  const filterBar = fs.readFileSync(path.join(ROOT_DIR, 'components', 'territory', 'TerritoryFilterBar.tsx'), 'utf8');
  assert.ok(filterBar.includes('<MenuButton'), 'map search bar uses the shared MenuButton');
  for (const file of [
    path.join(ROOT_DIR, 'components', 'ui', 'AppHeader.tsx'),
    path.join(ROOT_DIR, 'components', 'territory', 'TerritoryFilterBar.tsx'),
  ]) {
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(!content.includes('Abrir menu'), `${path.basename(file)} must not build its own menu button`);
  }
});

test('profile screen: configures clean header without duplicate avatar and reaches settings from the menu', () => {
  const profileFile = path.join(ROOT_DIR, 'app', '(tabs)', 'ProfileScreen.tsx');
  const content = fs.readFileSync(profileFile, 'utf8');

  assert.ok(
    content.includes('hideUserAvatar'),
    'ProfileScreen must pass hideUserAvatar to AppHeader',
  );
  assert.ok(
    content.includes('/SettingsScreen') && !content.includes('rightElement='),
    'ProfileScreen reaches Preferências from the menu, without a duplicate header action',
  );
});

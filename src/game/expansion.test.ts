import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { GAME_MAPS } from './maps';
import { xpRequiredForLevel } from './rules';
import { INVESTIGATIONS, SIDE_QUESTS } from './rpgSystems';
import { buildQuests, DIALOGUES, LORE_DOCUMENTS } from './story';

test('v3.0 Act II expansion content audit', () => {
  const maps = Object.values(GAME_MAPS);
  assert.equal(maps.length, 34);
  assert.ok(maps.reduce((a, m) => a + m.enemySpawns.length, 0) >= 160);
  assert.ok(maps.reduce((a, m) => a + m.enemySpawns.filter((e) => e.isBoss).length, 0) >= 9);
  const lines = Object.values(DIALOGUES).reduce((a, d) => a + d.lines.length, 0);
  const words = Object.values(DIALOGUES)
    .flatMap((d) => d.lines)
    .reduce((a, l) => a + l.text.split(/\s+/).length, 0);
  assert.ok(Object.keys(DIALOGUES).length >= 42);
  assert.ok(lines >= 380, `dialogue lines ${lines}`);
  assert.ok(words >= 9000, `dialogue words ${words}`);
  assert.equal(Object.keys(LORE_DOCUMENTS).length, 40);
  const main = buildQuests({}, [], [], []).filter((q) => q.type === 'main');
  assert.equal(main.length, 14);
  assert.ok(main.reduce((a, q) => a + q.objectives.length, 0) >= 25);
  assert.equal(SIDE_QUESTS.length, 43);
  assert.equal(INVESTIGATIONS.length, 22);
});

test('XP curve reaches level 30 within unique-content budget', () => {
  let total = 0;
  for (let level = 1; level < 30; level++) total += xpRequiredForLevel(level);
  assert.ok(total < 36000, `xp to 30 = ${total}`);
  assert.ok(total > 25000);
});

test('PWA installability files exist with relative paths', () => {
  const root = path.resolve(import.meta.dirname, '../..');
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, 'public/manifest.webmanifest'), 'utf8')
  );
  assert.equal(manifest.start_url, '.');
  assert.equal(manifest.scope, '.');
  assert.equal(manifest.display, 'standalone');
  for (const icon of manifest.icons) {
    assert.ok(!icon.src.startsWith('/'));
    assert.ok(fs.existsSync(path.join(root, 'public', icon.src)));
  }
  assert.ok(fs.existsSync(path.join(root, 'public/sw.js')));
  assert.ok(fs.existsSync(path.join(root, 'public/screenshots/title-screen.png')));
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(index, /manifest\.webmanifest/);
  assert.match(index, /apple-touch-icon/);
});

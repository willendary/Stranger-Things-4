import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToInventory,
  applyPartyXpGain,
  applyXpGain,
  calculateDamage,
  canAcquireAttackToken,
  computeCharacterStats,
  consumeInventoryItem,
  createNewSaveData,
  isTileSolid,
  normalizeDirection,
  parseSaveData,
  resolveCircleTileMovement,
  selectBestQuickHealItem,
  serializeSaveData,
  unlockSkillNode,
  validatePuzzleAnswer,
} from './rules';
import { GAME_MAPS } from './maps';
import { CHARACTER_ORDER } from './characters';
import type { EnemyRuntime } from './types';

test('8-directional movement normalization keeps diagonal speed equal to cardinal speed', () => {
  const diag = normalizeDirection(1, 1);
  assert.ok(Math.abs(Math.hypot(diag.x, diag.y) - 1) < 1e-6);
  const zero = normalizeDirection(0, 0);
  assert.deepEqual(zero, { x: 0, y: 0 });
});

test('all 8 maps spawn the player on walkable open space with navigable neighbors', () => {
  for (const map of Object.values(GAME_MAPS)) {
    const tx = Math.floor(map.defaultSpawn.x / map.tileSize);
    const ty = Math.floor(map.defaultSpawn.y / map.tileSize);
    assert.equal(
      isTileSolid(map, tx, ty),
      false,
      `Map ${map.id} default spawn (${tx},${ty}) must be walkable`
    );
    const freeNeighbors = [
      !isTileSolid(map, tx + 1, ty),
      !isTileSolid(map, tx - 1, ty),
      !isTileSolid(map, tx, ty + 1),
      !isTileSolid(map, tx, ty - 1),
    ].filter(Boolean).length;
    assert.ok(freeNeighbors >= 3, `Map ${map.id} spawn should have >=3 open neighbors`);
  }
});

test('circle-tile collision prevents walking into solid map borders', () => {
  const map = GAME_MAPS.hawkins;
  const result = resolveCircleTileMovement(map, 48 * 17, 48 * 14, 12, 0, 14);
  assert.equal(result.collidedX, false);
  assert.equal(result.x, 48 * 17 + 12);

  // Move into solid Family Video building wall
  const blocked = resolveCircleTileMovement(map, 48 * 3.5, 48 * 8.4, 0, -40, 14);
  assert.equal(blocked.collidedY, true);
  assert.equal(blocked.y, 48 * 8.4);
});

test('combat damage applies defense mitigation and critical multiplier', () => {
  const normal = calculateDamage({ baseAttack: 30, targetDefense: 10, critChance: 0.2, roll: 0.9 });
  assert.equal(normal.isCrit, false);
  assert.equal(normal.damage, Math.round(30 - 4.5));

  const crit = calculateDamage({ baseAttack: 30, targetDefense: 10, critChance: 0.2, roll: 0.05 });
  assert.equal(crit.isCrit, true);
  assert.ok(crit.damage > normal.damage);
});

test('XP leveling grants skill points and skill tree boosts character stats', () => {
  const save = createNewSaveData('eleven');
  const before = computeCharacterStats('eleven', save.characterProgress.eleven, save.inventory);

  const xpResult = applyXpGain(save.characterProgress.eleven, 260);
  assert.equal(xpResult.leveledUp, true);
  assert.ok(xpResult.next.level >= 3);
  assert.ok(xpResult.next.skillPoints >= 3);

  const unlocked = unlockSkillNode('eleven', xpResult.next, 'el_mind_1');
  assert.equal(unlocked.success, true);

  const after = computeCharacterStats('eleven', unlocked.next, save.inventory);
  assert.ok(after.attack > before.attack);
  assert.ok(after.maxHp > before.maxHp);
});

test('inventory stacking, healing consumption, and curse clearing work accurately', () => {
  const save = createNewSaveData('max');
  const withTape = addItemToInventory(save.inventory, 'walkman_tape', 1);
  const used = consumeInventoryItem(withTape, 'walkman_tape', 40, 120, 20, 120);
  assert.equal(used.used, true);
  assert.equal(used.hp, 95);
  assert.equal(used.energy, 75);
  assert.equal(used.clearsCurse, true);
  assert.equal(used.inventory.find((i) => i.id === 'walkman_tape'), undefined);
});

test('puzzle validators accept exact lore solutions and reject invalid sequences', () => {
  assert.equal(validatePuzzleAnswer('school_lock', ['RED', 'BLUE', 'RED']), true);
  assert.equal(validatePuzzleAnswer('school_lock', ['BLUE', 'RED', 'RED']), false);
  assert.equal(validatePuzzleAnswer('creel_clock', ['3', '6', '9', '12']), true);
  assert.equal(validatePuzzleAnswer('creel_clock', ['12', '9', '6', '3']), false);
  assert.equal(validatePuzzleAnswer('lab_terminal', ['0', '0', '1', '1']), true);
  assert.equal(validatePuzzleAnswer('lab_terminal', ['1', '2', '3', '4']), false);
});

test('attack token pool caps concurrent attacking enemies', () => {
  const mockEnemy = (id: string, hasToken: boolean): EnemyRuntime => ({
    id,
    spawnId: id,
    kind: 'demodog',
    name: 'Demodog',
    isBoss: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    homeX: 0,
    homeY: 0,
    radius: 16,
    hp: 50,
    maxHp: 50,
    speed: 120,
    damage: 10,
    xpReward: 20,
    state: 'windup',
    stateTimer: 0.4,
    attackCooldown: 1,
    windupDuration: 0.4,
    targetX: 0,
    targetY: 0,
    facing: 'down',
    walkPhase: 0,
    hitFlashTimer: 0,
    koTimer: 0,
    bossPhase: 1,
    orbitSign: 1,
    hasAttackToken: hasToken,
    stunTimer: 0,
  });

  assert.equal(canAcquireAttackToken([mockEnemy('1', true), mockEnemy('2', true)], 3), true);
  assert.equal(
    canAcquireAttackToken([mockEnemy('1', true), mockEnemy('2', true), mockEnemy('3', true)], 3),
    false
  );
});

test('JSON save serialization round-trips cleanly and rejects corrupted payloads', () => {
  const save = createNewSaveData('steve');
  save.chapter = 4;
  save.flags.met_robin = true;
  save.solvedPuzzles.push('creel_clock');

  const json = serializeSaveData(save);
  const restored = parseSaveData(json);
  assert.ok(restored);
  assert.equal(restored.activeCharacter, 'steve');
  assert.equal(restored.chapter, 4);
  assert.equal(restored.flags.met_robin, true);
  assert.deepEqual(restored.solvedPuzzles, ['creel_clock']);
  assert.equal(CHARACTER_ORDER.length, 6);

  assert.equal(parseSaveData('{invalid json'), null);
  assert.equal(parseSaveData(JSON.stringify({ activeCharacter: 'unknown' })), null);
});

test('applyPartyXpGain awards full XP to active character and 50% passive XP to bench party members', () => {
  const save = createNewSaveData('eleven');
  const res = applyPartyXpGain(save.characterProgress, 'eleven', 120, 0.5);

  assert.equal(res.activeLeveledUp, true);
  assert.equal(res.nextAll.eleven.level, 2);
  assert.equal(res.nextAll.eleven.xp, 20);

  for (const cid of CHARACTER_ORDER) {
    if (cid === 'eleven') continue;
    assert.equal(res.nextAll[cid].xp, 60, `Bench character ${cid} should receive 50% passive XP`);
  }
});

test('selectBestQuickHealItem prioritizes curse removal, then HP healing, then energy recovery', () => {
  const save = createNewSaveData('max');
  const withAll = addItemToInventory(
    addItemToInventory(save.inventory, 'walkman_tape', 1),
    'medkit',
    1
  );

  // Under Vecna curse -> Walkman tape first
  const cursePick = selectBestQuickHealItem(withAll, 80, 120, 80, 120, true);
  assert.equal(cursePick?.id, 'walkman_tape');

  // Heavy HP loss -> Medkit first
  const lowHpPick = selectBestQuickHealItem(withAll, 30, 120, 100, 120, false);
  assert.equal(lowHpPick?.id, 'medkit');

  // Full HP but low energy -> New Coke first
  const lowEnergyPick = selectBestQuickHealItem(withAll, 120, 120, 40, 120, false);
  assert.equal(lowEnergyPick?.id, 'new_coke');

  // Empty consumables -> null
  const noConsumables = withAll.filter((i) => i.category !== 'consumable');
  assert.equal(selectBestQuickHealItem(noConsumables, 40, 120, 40, 120, false), null);
});


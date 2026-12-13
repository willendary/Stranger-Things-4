import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToInventory,
  ALL_LOCAL_STORAGE_KEYS,
  applyPartyXpGain,
  applyXpGain,
  calculateDamage,
  canAcquireAttackToken,
  clearAllLocalGameData,
  computeCharacterStats,
  computeEffectiveDps,
  computeProjectileMaxLife,
  computeVecnaLightningTargets,
  consumeInventoryItem,
  createNewSaveData,
  isTileSolid,
  MAX_SAVE_JSON_BYTES,
  normalizeDirection,
  parseSaveData,
  readStoredSaveWithRecovery,
  resolveAutoAimAngle,
  resolveCircleTileMovement,
  SAVE_BACKUP_STORAGE_KEY,
  SAVE_PREVIOUS_BACKUP_KEY,
  SAVE_STORAGE_KEY,
  selectBestQuickHealItem,
  serializeSaveData,
  switchActiveCharacterPreservingVitality,
  unlockSkillNode,
  validatePuzzleAnswer,
  writeStoredSaveSafely,
} from './rules';
import { GAME_MAPS } from './maps';
import { CHARACTER_ORDER, CHARACTERS } from './characters';
import { computeCampaignChapter } from './story';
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
  assert.equal(res.nextAll.eleven.xp, 40); // 120 XP - 80 (nova curva nivel 1)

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

test('switchActiveCharacterPreservingVitality preserves HP and energy ratios without free full heals', () => {
  const save = createNewSaveData('eleven');
  const elevenStats = computeCharacterStats('eleven', save.characterProgress.eleven, save.inventory);
  const steveStats = computeCharacterStats('steve', save.characterProgress.steve, save.inventory);

  // Eleven is injured at 50% HP and 25% Energy
  const injured = {
    ...save,
    playerHp: Math.round(elevenStats.maxHp * 0.5),
    playerEnergy: Math.round(elevenStats.maxEnergy * 0.25),
  };

  const switched = switchActiveCharacterPreservingVitality(injured, 'steve');
  assert.equal(switched.activeCharacter, 'steve');
  assert.ok(switched.playerHp < steveStats.maxHp, 'Switching must not grant a free full HP heal');
  assert.ok(
    Math.abs(switched.playerHp / steveStats.maxHp - injured.playerHp / elevenStats.maxHp) < 0.03
  );
  assert.ok(
    Math.abs(switched.playerEnergy / steveStats.maxEnergy - injured.playerEnergy / elevenStats.maxEnergy) < 0.03
  );

  // Near-death player (1 HP) stays alive (>= 1 HP) after swap
  const critical = { ...save, playerHp: 1, playerEnergy: 0 };
  const swappedCritical = switchActiveCharacterPreservingVitality(critical, 'max');
  assert.ok(swappedCritical.playerHp >= 1);
  assert.equal(swappedCritical.playerEnergy, 0);
});

test('writeStoredSaveSafely and readStoredSaveWithRecovery maintain rolling backup and recover from corruption or quota', () => {
  const bag = new Map<string, string>();
  const store = {
    getItem: (k: string) => bag.get(k) ?? null,
    setItem: (k: string, v: string) => {
      bag.set(k, v);
    },
    removeItem: (k: string) => {
      bag.delete(k);
    },
  };

  const save1 = createNewSaveData('eleven');
  save1.stats.score = 300;
  assert.equal(writeStoredSaveSafely(save1, store).ok, true);

  const save2 = { ...save1, chapter: 2, stats: { ...save1.stats, score: 900 } };
  assert.equal(writeStoredSaveSafely(save2, store).ok, true);
  assert.ok(bag.get(SAVE_PREVIOUS_BACKUP_KEY), 'Previous valid save should be backed up');

  // Corrupt primary save -> should quarantine corrupt payload and auto-restore save1 from rolling backup
  bag.set(SAVE_STORAGE_KEY, '{corrupted_payload');
  const recovered = readStoredSaveWithRecovery(store);
  assert.equal(recovered.recoveredFromCorruption, true);
  assert.equal(recovered.restoredFromBackup, true);
  assert.equal(recovered.save?.stats.score, 300);
  assert.equal(bag.get(SAVE_BACKUP_STORAGE_KEY), '{corrupted_payload');

  // Quota error frees optional backup slot and retries primary write
  let quotaOnce = true;
  const tightStore = {
    getItem: (k: string) => bag.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (k === SAVE_STORAGE_KEY && quotaOnce) {
        quotaOnce = false;
        const err = new Error('Storage quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      }
      bag.set(k, v);
    },
    removeItem: (k: string) => {
      bag.delete(k);
    },
  };
  const retryRes = writeStoredSaveSafely(save2, tightStore);
  assert.equal(retryRes.ok, true);
  assert.equal(bag.has(SAVE_PREVIOUS_BACKUP_KEY), false);

  // Unavailable storage returns safe structured failure
  assert.deepEqual(writeStoredSaveSafely(save2, null), { ok: false, reason: 'unavailable' });
  const unavailableRead = readStoredSaveWithRecovery(null);
  assert.equal(unavailableRead.storageUnavailable, true);
  assert.equal(unavailableRead.save, null);
});

test('computeCampaignChapter and parseSaveData keep chapter synced and deduplicate arrays', () => {
  assert.equal(computeCampaignChapter({}, [], [], [], 1), 1);
  assert.equal(computeCampaignChapter({ met_robin: true }, [], [], [], 1), 2);
  assert.equal(computeCampaignChapter({}, ['lab_terminal'], [], [], 1), 5);
  assert.equal(
    computeCampaignChapter({ anchor_1: true, anchor_2: true, anchor_3: true }, [], ['alpha_demogorgon'], [], 1),
    7
  );
  // Never regresses below explicit currentChapter
  assert.equal(computeCampaignChapter({ met_robin: true }, [], [], [], 4), 4);

  const raw = createNewSaveData('dustin');
  raw.chapter = 1;
  raw.solvedPuzzles = ['school_lock', 'school_lock', 'creel_clock'];
  raw.collectedDocuments = ['doc_robin_notes', 'doc_robin_notes'];
  raw.discoveredMaps = ['hawkins', 'hawkins', 'school'];
  const parsed = parseSaveData(serializeSaveData(raw));
  assert.ok(parsed);
  assert.deepEqual(parsed.solvedPuzzles, ['school_lock', 'creel_clock']);
  assert.deepEqual(parsed.collectedDocuments, ['doc_robin_notes']);
  assert.deepEqual(parsed.discoveredMaps, ['hawkins', 'school']);
  assert.ok(parsed.chapter >= 4, 'parseSaveData should synchronize chapter with solved milestones');
});

test('Fase 3: resolveAutoAimAngle locks onto closest living target while ignoring KO enemies and out-of-range foes', () => {
  const fallback = Math.PI; // facing left (e.g. player kiting backward)
  const enemies = [
    { x: 140, y: 100, state: 'ko' as const }, // closest but already KO -> must ignore
    { x: 240, y: 100, state: 'chase' as const }, // 140px to the right -> valid target!
    { x: 350, y: 100, state: 'chase' as const }, // farther right
  ];
  const aimed = resolveAutoAimAngle(100, 100, fallback, enemies, 220);
  assert.ok(Math.abs(aimed - 0) < 1e-6, 'Should aim right (0 rad) at nearest living enemy even when kiting left');

  // Out of range -> preserves fallback angle
  const outOfRange = resolveAutoAimAngle(100, 100, fallback, [{ x: 600, y: 100, state: 'chase' as const }], 220);
  assert.equal(outOfRange, fallback);
});

test('Fase 3: computeProjectileMaxLife honors each character range so Lucas genuinely outranges Max and Dustin', () => {
  const lucasDist = computeProjectileMaxLife(CHARACTERS.lucas.baseStats.attackRange, 470) * 470;
  const maxDist = computeProjectileMaxLife(CHARACTERS.max.baseStats.attackRange, 470) * 470;
  const dustinDist = computeProjectileMaxLife(CHARACTERS.dustin.baseStats.attackRange, 380) * 380;

  assert.ok(lucasDist > maxDist + 50, `Lucas (${lucasDist}px) should substantially outrange Max (${maxDist}px)`);
  assert.ok(maxDist > dustinDist + 20, `Max (${maxDist}px) should outrange Dustin (${dustinDist}px)`);
});

test('Fase 3: Vecna Phase 3 lightning strikes stay inside arena bounds and avoid stacked double-hits', () => {
  const map = GAME_MAPS.upside_down;
  const targets = computeVecnaLightningTargets(20 * 48, 12 * 48, map, 0.7);
  assert.equal(targets.length, 3);

  const minBound = map.tileSize * 1.5;
  const maxX = map.width * map.tileSize - minBound;
  const maxY = map.height * map.tileSize - minBound;
  for (const pt of targets) {
    assert.ok(pt.x >= minBound && pt.x <= maxX, 'Strike X must stay within arena bounds');
    assert.ok(pt.y >= minBound && pt.y <= maxY, 'Strike Y must stay within arena bounds');
  }

  // Flank strikes should be well separated from center strike (> 100px) so they never overlap unfairly
  const d01 = Math.hypot(targets[1].x - targets[0].x, targets[1].y - targets[0].y);
  const d02 = Math.hypot(targets[2].x - targets[0].x, targets[2].y - targets[0].y);
  const d12 = Math.hypot(targets[2].x - targets[1].x, targets[2].y - targets[1].y);
  assert.ok(d01 >= 100 && d02 >= 100 && d12 >= 100, `Strikes must be spaced fairly (${d01}, ${d02}, ${d12})`);
});

test('Fase 3: all 6 playable characters occupy a balanced DPS band with distinct role identities', () => {
  const save = createNewSaveData('eleven');
  const lvl1MobDps: Record<string, number> = {};
  const lvl1BossDps: Record<string, number> = {};

  for (const cid of CHARACTER_ORDER) {
    lvl1MobDps[cid] = computeEffectiveDps(cid, save.characterProgress[cid], save.inventory, 3);
    lvl1BossDps[cid] = computeEffectiveDps(cid, save.characterProgress[cid], save.inventory, 8);
    assert.ok(
      lvl1MobDps[cid] >= 60 && lvl1MobDps[cid] <= 105,
      `${cid} Lv1 mob DPS (${lvl1MobDps[cid]}) should sit within balanced [60..105] band`
    );
    assert.ok(
      lvl1BossDps[cid] >= 52 && lvl1BossDps[cid] <= 98,
      `${cid} Lv1 boss DPS (${lvl1BossDps[cid]}) should sit within balanced [52..98] band`
    );
  }

  // Verify clear role identity across all 6 characters
  assert.ok(
    CHARACTERS.steve.baseStats.maxHp > CHARACTERS.eleven.baseStats.maxHp &&
      CHARACTERS.steve.baseStats.defense > CHARACTERS.eleven.baseStats.defense,
    'Steve must remain the clear frontline tank'
  );
  assert.ok(
    CHARACTERS.max.baseStats.speed > CHARACTERS.lucas.baseStats.speed &&
      CHARACTERS.max.baseStats.speed > CHARACTERS.steve.baseStats.speed,
    'Max must remain the fastest character'
  );
  assert.ok(
    CHARACTERS.lucas.baseStats.attackRange >= 300 &&
      CHARACTERS.lucas.baseStats.critChance >= 0.24,
    'Lucas must remain the long-range crit specialist'
  );
  assert.ok(
    CHARACTERS.dustin.baseStats.maxEnergy >= 130,
    'Dustin must have the largest energy pool for gadget/trap uptime'
  );
  assert.ok(
    CHARACTERS.nancy.attackStyle === 'shotgun' && lvl1BossDps.nancy >= 65,
    'Nancy shotgun should stay strong against armored bosses'
  );
  assert.equal(CHARACTERS.eleven.attackStyle, 'psychic', 'Eleven keeps psychic piercing + stun identity');
});

test('Fase 3: natural campaign XP reaches Level 5-7 without artificial grind and keeps bench party close', () => {
  const save = createNewSaveData('eleven');
  // Core story milestones without grinding respawns:
  // 6 dialogues (385) + 3 puzzles (470) + 4 docs (140) + 3 anchors (195) + Alpha boss (260) + ~10 mobs (420) = 1870 XP
  const naturalCampaignXp = 385 + 470 + 140 + 195 + 260 + 420;
  const res = applyPartyXpGain(save.characterProgress, 'eleven', naturalCampaignXp, 0.5);

  const activeLv = res.nextAll.eleven.level;
  const benchLv = res.nextAll.steve.level;
  assert.ok(activeLv >= 5 && activeLv <= 8, `Natural campaign run should hit Lv5-8 without grind (got Lv${activeLv})`);
  assert.ok(benchLv >= 4 && activeLv - benchLv <= 3, `Bench party should remain viable (active Lv${activeLv}, bench Lv${benchLv})`);
});

test('Fase 6: parseSaveData rejects oversized payloads and strips prototype-pollution or untrusted keys', () => {
  const oversized = '{"activeCharacter":"eleven","pad":"' + 'a'.repeat(MAX_SAVE_JSON_BYTES + 100) + '"}';
  assert.equal(parseSaveData(oversized), null);

  const maliciousRaw = JSON.stringify({
    activeCharacter: 'eleven',
    currentMap: 'hawkins',
    playerX: 17 * 48,
    playerY: 13.5 * 48,
    flags: JSON.parse('{"__proto__":true,"constructor":true,"prototype":true,"met_robin":true,"bad_val":"yes"}'),
    inventory: [
      {
        id: 'eggo',
        name: 'Waffle Eggo',
        category: 'consumable',
        quantity: 2,
        injectedField: 'evil',
      },
      {
        id: '__proto__',
        name: 'Bad',
        category: 'consumable',
        quantity: 1,
      },
    ],
  });

  const parsed = parseSaveData(maliciousRaw);
  assert.ok(parsed);
  assert.equal(parsed.flags.met_robin, true);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.flags, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.flags, 'constructor'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.flags, 'prototype'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.flags, 'bad_val'), false);
  assert.equal(parsed.inventory.length, 1);
  assert.equal(parsed.inventory[0].id, 'eggo');
  assert.equal('injectedField' in (parsed.inventory[0] as unknown as Record<string, unknown>), false);
});

test('Fase 6: clearAllLocalGameData deletes every documented localStorage key cleanly', () => {
  const bag = new Map<string, string>();
  for (const key of ALL_LOCAL_STORAGE_KEYS) {
    bag.set(key, 'sample');
  }
  bag.set('unrelated_key', 'preserve_me');

  const store = {
    removeItem: (k: string) => {
      bag.delete(k);
    },
  };

  const res = clearAllLocalGameData(store);
  assert.equal(res.ok, true);
  assert.equal(res.clearedKeys.length, ALL_LOCAL_STORAGE_KEYS.length);
  for (const key of ALL_LOCAL_STORAGE_KEYS) {
    assert.equal(bag.has(key), false, `Expected ${key} to be deleted`);
  }
  assert.equal(bag.get('unrelated_key'), 'preserve_me', 'Must not touch unrelated storage keys');
  assert.deepEqual(clearAllLocalGameData(null), { ok: false, clearedKeys: [] });
});




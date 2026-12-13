import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRankingBoard,
  getPlayerPersonalSave,
  getPlayerRankPosition,
  loadPlayerRegistry,
  normalizePlayerNameKey,
  registerNewPlayer,
  renamePlayerProfile,
  resolveStartupPlayerState,
  syncPlayerProfileFromSave,
  validatePlayerName,
} from './playerProfile';
import {
  clearAllLocalGameData,
  createNewSaveData,
  parseSaveData,
  serializeSaveData,
  type MinimalStorage,
} from './rules';

function createMemoryStorage(): MinimalStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

test('Player Profile: name validation enforces format and strict uniqueness (case, whitespace, accents)', () => {
  const storage = createMemoryStorage();
  const first = registerNewPlayer('João Hawkins', null, storage);
  assert.equal(first.ok, true);

  const registry = loadPlayerRegistry(storage);
  assert.equal(normalizePlayerNameKey('  JOAO   hawkins '), 'joao_hawkins');

  // Exact, case-insensitive, accent-folded, and whitespace-padded duplicates MUST be rejected
  for (const dup of ['João Hawkins', 'joao hawkins', 'JOÃO   HAWKINS', '  joao hawkins  ']) {
    const res = registerNewPlayer(dup, null, storage);
    assert.equal(res.ok, false, `Duplicate "${dup}" must be rejected`);
    if (!res.ok) {
      assert.match(res.error, /já está em uso/i);
    }
  }

  // Length & symbol checks
  assert.equal(validatePlayerName('ab', registry).valid, false);
  assert.equal(validatePlayerName('a'.repeat(21), registry).valid, false);
  assert.equal(validatePlayerName('Will@1986!', registry).valid, false);
  assert.equal(validatePlayerName('MADMAX_86', registry).valid, true);
});

test('Player Profile: startup prompts BOTH new players AND returning players with unnamed legacy saves', () => {
  const storage = createMemoryStorage();

  // 1. Brand-new player (no save, no profile) -> mandatory prompt
  const brandNew = resolveStartupPlayerState(null, storage);
  assert.equal(brandNew.needsIdentification, true);
  assert.equal(brandNew.isReturningUnnamedPlayer, false);
  assert.equal(brandNew.activeProfile, null);

  // 2. Existing player who already played before this update (legacy save without playerName)
  const legacySave = createNewSaveData('steve');
  legacySave.chapter = 4;
  legacySave.discoveredMaps = ['hawkins', 'school', 'forest', 'creel_house', 'lab'];
  legacySave.characterProgress.steve.level = 9;
  legacySave.stats.score = 4800;
  legacySave.stats.bestScore = 4800;
  legacySave.stats.enemiesDefeated = 42;

  const returning = resolveStartupPlayerState(legacySave, storage);
  assert.equal(returning.needsIdentification, true);
  assert.equal(returning.isReturningUnnamedPlayer, true);

  // Registering binds the legacy save without losing any progress
  const reg = registerNewPlayer('SteveHarrington', legacySave, storage);
  assert.equal(reg.ok, true);
  if (!reg.ok) return;
  assert.equal(reg.profile.bestScore, 4800);
  assert.equal(reg.profile.highestChapter, 4);
  assert.equal(reg.profile.highestLevel, 9);
  assert.equal(reg.profile.mostMapsDiscovered, 5);

  const linkedSave = {
    ...legacySave,
    playerId: reg.profile.id,
    playerName: reg.profile.name,
  };
  const roundTrip = parseSaveData(serializeSaveData(linkedSave));
  assert.ok(roundTrip);
  assert.equal(roundTrip.playerName, 'SteveHarrington');
  assert.equal(roundTrip.playerId, reg.profile.id);

  // 3. Returning after identifying -> no longer prompts
  const resumed = resolveStartupPlayerState(roundTrip, storage);
  assert.equal(resumed.needsIdentification, false);
  assert.equal(resumed.isReturningUnnamedPlayer, false);
  assert.equal(resumed.activeProfile?.name, 'SteveHarrington');
});

test('Player Profile: multi-player ranking sorts score, survival, and progress, and rename enforces uniqueness', () => {
  const storage = createMemoryStorage();

  const p1 = registerNewPlayer('MADMAX', null, storage);
  const p2 = registerNewPlayer('DustyBun', null, storage);
  const p3 = registerNewPlayer('HellfireEddie', null, storage);
  assert.equal(p1.ok && p2.ok && p3.ok, true);
  if (!p1.ok || !p2.ok || !p3.ok) return;

  // Rename collision blocked, unique rename allowed
  const badRename = renamePlayerProfile(p2.profile.id, 'madmax', storage);
  assert.equal(badRename.ok, false);
  const goodRename = renamePlayerProfile(p2.profile.id, 'Dustin86', storage);
  assert.equal(goodRename.ok, true);

  const s1 = createNewSaveData('max');
  s1.playerId = p1.profile.id;
  s1.playerName = p1.profile.name;
  s1.stats.score = 9200;
  s1.stats.bestScore = 9200;
  s1.survivalBestWave = 4;
  s1.survivalBestScore = 1800;
  s1.chapter = 5;
  syncPlayerProfileFromSave(s1, storage);

  const s2 = createNewSaveData('dustin');
  s2.playerId = p2.profile.id;
  s2.playerName = 'Dustin86';
  s2.stats.score = 5400;
  s2.stats.bestScore = 5400;
  s2.survivalBestWave = 12;
  s2.survivalBestScore = 6400;
  s2.chapter = 3;
  syncPlayerProfileFromSave(s2, storage);

  const s3 = createNewSaveData('eleven');
  s3.playerId = p3.profile.id;
  s3.playerName = p3.profile.name;
  s3.stats.score = 7100;
  s3.stats.bestScore = 7100;
  s3.chapter = 7;
  s3.defeatedBosses = ['alpha_demogorgon', 'vecna'];
  s3.flags.vecna_defeated = true;
  s3.characterProgress.eleven.level = 22;
  syncPlayerProfileFromSave(s3, storage);

  const registry = loadPlayerRegistry(storage);
  assert.equal(registry.length, 3);

  // Score board: MADMAX (9200) > HellfireEddie (7100) > Dustin86 (5400)
  const scoreBoard = buildRankingBoard(registry, 'score');
  assert.deepEqual(
    scoreBoard.map((e) => e.name),
    ['MADMAX', 'HellfireEddie', 'Dustin86']
  );
  assert.equal(getPlayerRankPosition(registry, p1.profile.id, 'score'), 1);

  // Survival board: Dustin86 (Wave 12) > MADMAX (Wave 4) > HellfireEddie (Wave 0)
  const survivalBoard = buildRankingBoard(registry, 'survival');
  assert.equal(survivalBoard[0].name, 'Dustin86');

  // Progress board: HellfireEddie (Vecna defeated, Lv.22) #1
  const progressBoard = buildRankingBoard(registry, 'progress');
  assert.equal(progressBoard[0].name, 'HellfireEddie');

  // Personal save snapshot preserved per player
  const restoredP1Save = getPlayerPersonalSave(p1.profile.id, storage);
  assert.ok(restoredP1Save);
  assert.equal(restoredP1Save.stats.score, 9200);

  // Local wipe clears player profiles too
  clearAllLocalGameData(storage);
  assert.equal(loadPlayerRegistry(storage).length, 0);
});

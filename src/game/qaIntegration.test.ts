import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_ORDER, CHARACTERS } from './characters';
import { GAME_MAPS } from './maps';
import {
  ALL_LOCAL_STORAGE_KEYS,
  addItemToInventory,
  applyPartyXpGain,
  clearAllLocalGameData,
  computeCharacterStats,
  createNewSaveData,
  parseSaveData,
  readStoredSaveWithRecovery,
  serializeSaveData,
  switchActiveCharacterPreservingVitality,
  unlockSkillNode,
  validatePuzzleAnswer,
  writeStoredSaveSafely,
} from './rules';
import {
  computeCampaignChapter,
  computeObjectiveGuidance,
  getActiveObjectiveText,
} from './story';
import type { MapId, SaveGameData } from './types';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

function roundTripSave(save: SaveGameData, storage: Storage): SaveGameData {
  const wrote = writeStoredSaveSafely(save, storage);
  assert.equal(wrote.ok, true, 'Rolling save write must succeed cleanly');
  const recovered = readStoredSaveWithRecovery(storage);
  assert.ok(recovered.save, 'Recovered save must not be null');
  assert.equal(recovered.restoredFromBackup, false);

  const exportedJson = serializeSaveData(recovered.save);
  const reimported = parseSaveData(exportedJson);
  assert.ok(reimported, 'Exported JSON save must parse cleanly');
  return reimported;
}

test('Fase 11 QA Integration: full 7-chapter campaign traversal across all 8 maps with save round-trips, puzzles, party switches, bosses, and clean reset', () => {
  const storage = createMemoryStorage();
  let save = createNewSaveData('eleven');
  const discoveredMaps = new Set<MapId>(['hawkins']);

  // Chapter 1: Start in Hawkins, talk to Robin, save & reload
  assert.equal(save.chapter, 1);
  save.flags.met_robin = true;
  save = roundTripSave(save, storage);

  // Chapter 2: Travel to School, solve school_lock puzzle, collect key item & level up party
  assert.equal(validatePuzzleAnswer('school_lock', ['RED', 'BLUE', 'RED']), true);
  assert.equal(validatePuzzleAnswer('school_lock', ['BLUE', 'RED', 'RED']), false);
  save.currentMap = 'school';
  discoveredMaps.add('school');
  save.discoveredMaps = Array.from(discoveredMaps);
  save.solvedPuzzles.push('school_lock');
  save.flags.school_lock_solved = true;
  save.inventory = addItemToInventory(save.inventory, 'creel_compass', 1);
  applyPartyXpGain(save.characterProgress, save.activeCharacter, 180);
  save.chapter = computeCampaignChapter(
    save.flags,
    save.solvedPuzzles,
    save.defeatedBosses,
    save.collectedDocuments,
    save.chapter
  );
  assert.ok(save.chapter >= 2, `Expected chapter >= 2 after School puzzle, got ${save.chapter}`);
  save = roundTripSave(save, storage);

  // Chapter 3: Switch characters through all 6 roster members while preserving HP/EN ratios
  let currentStats = computeCharacterStats(
    save.activeCharacter,
    save.characterProgress[save.activeCharacter],
    save.inventory
  );
  save.playerHp = Math.round(currentStats.maxHp * 0.65);
  save.playerEnergy = Math.round(currentStats.maxEnergy * 0.5);
  for (const nextId of CHARACTER_ORDER) {
    save = switchActiveCharacterPreservingVitality(save, nextId);
    currentStats = computeCharacterStats(
      nextId,
      save.characterProgress[nextId],
      save.inventory
    );
    assert.ok(
      save.playerHp > 0 && save.playerHp <= currentStats.maxHp,
      `Vitality HP must stay bounded for ${nextId}`
    );
    assert.ok(
      save.playerEnergy >= 0 && save.playerEnergy <= currentStats.maxEnergy,
      `Vitality EN must stay bounded for ${nextId}`
    );
  }

  // Unlock a real skill node on active character
  const activeDef = CHARACTERS[save.activeCharacter];
  const firstSkill = activeDef.skills[0];
  if (save.characterProgress[save.activeCharacter].skillPoints > 0 && firstSkill) {
    const unlocked = unlockSkillNode(
      save.activeCharacter,
      save.characterProgress[save.activeCharacter],
      firstSkill.id
    );
    assert.equal(unlocked.success, true);
    save.characterProgress[save.activeCharacter] = unlocked.next;
  }

  // Visit Forest + Creel House, solve creel_clock puzzle
  save.currentMap = 'forest';
  discoveredMaps.add('forest');
  save.currentMap = 'creel_house';
  discoveredMaps.add('creel_house');
  assert.equal(validatePuzzleAnswer('creel_clock', ['3', '6', '9', '12']), true);
  save.solvedPuzzles.push('creel_clock');
  save.flags.creel_clock_solved = true;
  applyPartyXpGain(save.characterProgress, save.activeCharacter, 260);
  save.discoveredMaps = Array.from(discoveredMaps);
  save.chapter = computeCampaignChapter(
    save.flags,
    save.solvedPuzzles,
    save.defeatedBosses,
    save.collectedDocuments,
    save.chapter
  );
  assert.ok(save.chapter >= 4, `Expected chapter >= 4 after Creel Clock, got ${save.chapter}`);
  save = roundTripSave(save, storage);

  // Chapter 5: Hawkins Lab -> solve lab_terminal puzzle -> Underground
  save.currentMap = 'lab';
  discoveredMaps.add('lab');
  assert.equal(validatePuzzleAnswer('lab_terminal', ['0', '0', '1', '1']), true);
  save.solvedPuzzles.push('lab_terminal');
  save.flags.lab_terminal_solved = true;
  save.inventory = addItemToInventory(save.inventory, 'lab_keycard', 1);
  save.currentMap = 'underground';
  discoveredMaps.add('underground');
  applyPartyXpGain(save.characterProgress, save.activeCharacter, 320);
  save.discoveredMaps = Array.from(discoveredMaps);
  save.chapter = computeCampaignChapter(
    save.flags,
    save.solvedPuzzles,
    save.defeatedBosses,
    save.collectedDocuments,
    save.chapter
  );
  assert.ok(save.chapter >= 5, `Expected chapter >= 5 after Lab Terminal, got ${save.chapter}`);
  save = roundTripSave(save, storage);

  // Chapter 6: Cemetery -> Alpha Demogorgon defeated -> Upside Down Rift
  save.currentMap = 'cemetery';
  discoveredMaps.add('cemetery');
  save.defeatedBosses.push('alpha_demogorgon');
  save.flags.alpha_demogorgon_defeated = true;
  applyPartyXpGain(save.characterProgress, save.activeCharacter, 380);
  save.discoveredMaps = Array.from(discoveredMaps);
  save.chapter = computeCampaignChapter(
    save.flags,
    save.solvedPuzzles,
    save.defeatedBosses,
    save.collectedDocuments,
    save.chapter
  );
  assert.equal(save.chapter, 6);
  save = roundTripSave(save, storage);

  // Chapter 7: Upside Down -> Defeat Vecna -> Campaign Victory
  save.currentMap = 'upside_down';
  discoveredMaps.add('upside_down');
  save.discoveredMaps = Array.from(discoveredMaps);
  assert.equal(
    save.discoveredMaps.length,
    Object.keys(GAME_MAPS).length,
    'All 8 maps must be discovered'
  );

  save.defeatedBosses.push('vecna');
  save.flags.vecna_defeated = true;
  save.chapter = computeCampaignChapter(
    save.flags,
    save.solvedPuzzles,
    save.defeatedBosses,
    save.collectedDocuments,
    save.chapter
  );
  assert.equal(save.chapter, 7);
  save = roundTripSave(save, storage);

  const finalObj = getActiveObjectiveText(
    save.flags,
    save.solvedPuzzles,
    save.defeatedBosses,
    save.collectedDocuments
  );
  assert.equal(finalObj.chapter, 7);
  assert.match(finalObj.text, /Hawkins está salva/i);
  const guidance = computeObjectiveGuidance(save);
  assert.equal(guidance.chapter, 7);
  assert.equal(guidance.routeHint, null);

  // Clean wipe removes all documented localStorage keys without error
  for (const key of ALL_LOCAL_STORAGE_KEYS) {
    if (!storage.getItem(key)) storage.setItem(key, 'test');
  }
  clearAllLocalGameData(storage);
  for (const key of ALL_LOCAL_STORAGE_KEYS) {
    assert.equal(storage.getItem(key), null, `Key ${key} must be wiped cleanly`);
  }
});

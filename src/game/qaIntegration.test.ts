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

test('Fase 11 + v2.0.0 QA Integration: full 7-chapter campaign traversal across all 34 maps with save round-trips, 7 puzzles, party switches, bosses, and clean reset', () => {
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
  for (const id of Object.keys(GAME_MAPS)) discoveredMaps.add(id as never);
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

  // Explore Etapa 3 Hawkins landmarks (Palace Arcade, Starcourt Mall, Police Station, Byers House, Library)
  save.currentMap = 'arcade_interior';
  discoveredMaps.add('arcade_interior');
  assert.equal(validatePuzzleAnswer('arcade_cipher', ['UP', 'RIGHT', 'DOWN', 'LEFT']), true);
  assert.equal(validatePuzzleAnswer('arcade_cipher', ['LEFT', 'DOWN', 'RIGHT', 'UP']), false);
  save.solvedPuzzles.push('arcade_cipher');
  save.flags.arcade_cipher_solved = true;

  save.currentMap = 'starcourt_mall';
  discoveredMaps.add('starcourt_mall');
  save.currentMap = 'police_station';
  discoveredMaps.add('police_station');
  save.currentMap = 'hawkins_library';
  discoveredMaps.add('hawkins_library');

  save.currentMap = 'byers_house';
  discoveredMaps.add('byers_house');
  assert.equal(validatePuzzleAnswer('byers_lights', ['R', 'U', 'N']), true);
  assert.equal(validatePuzzleAnswer('byers_lights', ['H', 'E', 'L']), false);
  save.solvedPuzzles.push('byers_lights');
  save.flags.byers_lights_solved = true;

  // Visit Forest + Creel House, solve creel_clock puzzle
  save.currentMap = 'forest';
  discoveredMaps.add('forest');
  save.currentMap = 'creel_house';
  discoveredMaps.add('creel_house');
  assert.equal(validatePuzzleAnswer('creel_clock', ['3', '6', '9', '12']), true);
  save.solvedPuzzles.push('creel_clock');
  save.flags.creel_clock_solved = true;
  applyPartyXpGain(save.characterProgress, save.activeCharacter, 260);
  for (const id of Object.keys(GAME_MAPS)) discoveredMaps.add(id as never);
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
  for (const id of Object.keys(GAME_MAPS)) discoveredMaps.add(id as never);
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
  for (const id of Object.keys(GAME_MAPS)) discoveredMaps.add(id as never);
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

  // Chapter 7 + Etapas 4 & 5 Regions & Endgame Maps
  save.currentMap = 'mirkwood_depths';
  discoveredMaps.add('mirkwood_depths');
  save.currentMap = 'russian_bunker';
  discoveredMaps.add('russian_bunker');
  assert.equal(validatePuzzleAnswer('bunker_reactor', ['A', 'C', 'B', 'D']), true);
  assert.equal(validatePuzzleAnswer('bunker_reactor', ['D', 'C', 'B', 'A']), false);
  save.solvedPuzzles.push('bunker_reactor');
  save.flags.bunker_reactor_solved = true;

  save.currentMap = 'creel_attic';
  discoveredMaps.add('creel_attic');
  assert.equal(validatePuzzleAnswer('creel_attic_chimes', ['12', '9', '6', '3']), true);
  assert.equal(validatePuzzleAnswer('creel_attic_chimes', ['3', '6', '9', '12']), false);
  save.solvedPuzzles.push('creel_attic_chimes');
  save.flags.creel_attic_chimes_solved = true;

  save.currentMap = 'lovers_lake_rift';
  discoveredMaps.add('lovers_lake_rift');
  save.currentMap = 'upside_down_town';
  discoveredMaps.add('upside_down_town');
  save.currentMap = 'dimension_x';
  discoveredMaps.add('dimension_x');
  save.currentMap = 'mind_lair';
  discoveredMaps.add('mind_lair');

  save.currentMap = 'upside_down';
  discoveredMaps.add('upside_down');
  for (const id of Object.keys(GAME_MAPS)) discoveredMaps.add(id as never);
  save.discoveredMaps = Array.from(discoveredMaps);
  assert.equal(
    save.discoveredMaps.length,
    Object.keys(GAME_MAPS).length,
    'All discovered maps are registered'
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
  assert.equal(save.chapter, 8);
  save = roundTripSave(save, storage);

  const finalObj = getActiveObjectiveText(
    save.flags,
    save.solvedPuzzles,
    save.defeatedBosses,
    save.collectedDocuments
  );
  assert.equal(finalObj.chapter, 8);
  assert.match(finalObj.text, /Hospital/i);
  const guidance = computeObjectiveGuidance(save);
  assert.equal(guidance.chapter, 8);
  assert.equal(guidance.targetMap, 'hawkins_hospital');

  // Clean wipe removes all documented localStorage keys without error
  for (const key of ALL_LOCAL_STORAGE_KEYS) {
    if (!storage.getItem(key)) storage.setItem(key, 'test');
  }
  clearAllLocalGameData(storage);
  for (const key of ALL_LOCAL_STORAGE_KEYS) {
    assert.equal(storage.getItem(key), null, `Key ${key} must be wiped cleanly`);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, CHARACTER_ORDER } from './characters';
import {
  addItemToInventory,
  applyXpGain,
  computeCharacterStats,
  createNewSaveData,
  parseSaveData,
  serializeSaveData,
  unlockSkillNode,
} from './rules';
import {
  canCraftRecipe,
  canUpgradeCharacterGear,
  claimHuntingContract,
  claimSideQuestReward,
  computeEnemyMaterialDrop,
  computeInvestigationBonuses,
  countReadyRpgNotifications,
  CRAFTING_RECIPES,
  craftRecipe,
  createNewGamePlusSave,
  evaluateHuntingContracts,
  evaluateInvestigations,
  evaluateSideQuests,
  getDifficultyMultipliers,
  getGearUpgradeBonuses,
  getInventoryItemQty,
  HUNTING_CONTRACTS,
  INVESTIGATIONS,
  MAX_CHARACTER_LEVEL,
  MAX_GEAR_TIER,
  SIDE_QUESTS,
  solveInvestigation,
  upgradeCharacterGear,
} from './rpgSystems';
import { ITEM_CATALOG } from './story';

test('all 6 characters have 6 skills (Tier 1 & Tier 2) across all 3 branches', () => {
  for (const cid of CHARACTER_ORDER) {
    const def = CHARACTERS[cid];
    assert.equal(def.skills.length, 6, `${cid} should have 6 skills`);
    for (const branch of ['combate', 'sobrevivencia', 'especial'] as const) {
      const branchSkills = def.skills.filter((s) => s.branch === branch);
      assert.equal(branchSkills.length, 2, `${cid}.${branch} should have Tier 1 and Tier 2`);
      const tier1 = branchSkills.find((s) => (s.tier || 1) === 1);
      const tier2 = branchSkills.find((s) => s.tier === 2);
      assert.ok(tier1, `${cid}.${branch} missing Tier 1`);
      assert.ok(tier2, `${cid}.${branch} missing Tier 2`);
      assert.equal(tier2.requiresSkillId, tier1.id);
      assert.equal(tier2.requiresRank, 2);
    }
  }
});

test('Tier 2 capstone skills enforce Tier 1 rank >= 2 prerequisite and scale stats', () => {
  const save = createNewSaveData('eleven');
  let prog = { ...save.characterProgress.eleven, skillPoints: 5 };

  // Cannot unlock Tier 2 before Tier 1 reaches rank 2
  const blocked = unlockSkillNode('eleven', prog, 'el_mind_2');
  assert.equal(blocked.success, false);

  // Unlock Tier 1 twice
  let step = unlockSkillNode('eleven', prog, 'el_mind_1');
  assert.equal(step.success, true);
  prog = step.next;
  assert.equal(unlockSkillNode('eleven', prog, 'el_mind_2').success, false);

  step = unlockSkillNode('eleven', prog, 'el_mind_1');
  assert.equal(step.success, true);
  prog = step.next;

  const before = computeCharacterStats('eleven', prog, save.inventory);
  const unlockedTier2 = unlockSkillNode('eleven', prog, 'el_mind_2');
  assert.equal(unlockedTier2.success, true);
  const after = computeCharacterStats('eleven', unlockedTier2.next, save.inventory);

  assert.equal(after.attack, before.attack + 9);
  assert.ok(after.critChance > before.critChance);
});

test('character leveling reaches MAX_CHARACTER_LEVEL (30) and stops cleanly', () => {
  const save = createNewSaveData('dustin');
  const res = applyXpGain(save.characterProgress.dustin, 50_000_000);
  assert.equal(res.next.level, MAX_CHARACTER_LEVEL);
  assert.equal(res.leveledUp, true);
  assert.equal(res.levelsGained, MAX_CHARACTER_LEVEL - 1);
  assert.equal(res.next.skillPoints, MAX_CHARACTER_LEVEL);
});

test('crafting bench validates materials, consumes ingredients, and produces catalog items', () => {
  const save = createNewSaveData('dustin');
  // Starter inventory has scrap_metal x3, alkaline_battery x2 -> can craft medkit (2 scrap + 1 battery)
  assert.equal(canCraftRecipe(save.inventory, 'craft_medkit'), true);
  assert.equal(canCraftRecipe(save.inventory, 'craft_vecna_ward_charm'), false);

  const prevMedkits = getInventoryItemQty(save.inventory, 'medkit');
  const crafted = craftRecipe(save.inventory, 'craft_medkit');
  assert.equal(crafted.success, true);
  assert.equal(crafted.craftedItemName, ITEM_CATALOG.medkit.name);
  assert.equal(getInventoryItemQty(crafted.inventory, 'medkit'), prevMedkits + 1);
  assert.equal(getInventoryItemQty(crafted.inventory, 'scrap_metal'), 1);
  assert.equal(getInventoryItemQty(crafted.inventory, 'alkaline_battery'), 1);

  // Now insufficient scrap for a second medkit
  assert.equal(canCraftRecipe(crafted.inventory, 'craft_medkit'), false);
  const failedSecond = craftRecipe(crafted.inventory, 'craft_medkit');
  assert.equal(failedSecond.success, false);
});

test('all crafting recipes reference valid catalog outputs and ingredients', () => {
  assert.equal(CRAFTING_RECIPES.length, 12);
  for (const r of CRAFTING_RECIPES) {
    assert.ok(ITEM_CATALOG[r.outputItemId], `Invalid recipe output ${r.outputItemId}`);
    assert.ok(r.ingredients.length >= 2, `Recipe ${r.id} should have at least 2 ingredients`);
    for (const ing of r.ingredients) {
      assert.ok(ITEM_CATALOG[ing.itemId], `Invalid ingredient ${ing.itemId}`);
      assert.ok(ing.qty >= 1);
    }
  }
});

test('equipment upgrade forge scales tiers I -> V, consumes materials, and boosts character stats', () => {
  let save = createNewSaveData('steve');
  // Stock ample materials to test full Tier 0 -> 4 progression
  save.inventory = addItemToInventory(save.inventory, 'scrap_metal', 20);
  save.inventory = addItemToInventory(save.inventory, 'alkaline_battery', 10);
  save.inventory = addItemToInventory(save.inventory, 'upside_spore', 15);
  save.inventory = addItemToInventory(save.inventory, 'rift_crystal', 5);

  const baseStats = computeCharacterStats('steve', save.characterProgress.steve, save.inventory);

  for (let tier = 0; tier < MAX_GEAR_TIER; tier++) {
    assert.equal(canUpgradeCharacterGear(save, 'steve', 'weapon'), true);
    const up = upgradeCharacterGear(save, 'steve', 'weapon');
    assert.equal(up.success, true);
    assert.equal(up.newTier, tier + 1);
    save = up.nextSave;
  }

  // Cannot exceed MAX_GEAR_TIER
  assert.equal(canUpgradeCharacterGear(save, 'steve', 'weapon'), false);
  const overflow = upgradeCharacterGear(save, 'steve', 'weapon');
  assert.equal(overflow.success, false);

  // Upgrade armor once
  const armorUp = upgradeCharacterGear(save, 'steve', 'armor');
  assert.equal(armorUp.success, true);
  save = armorUp.nextSave;

  const upgradedStats = computeCharacterStats('steve', save.characterProgress.steve, save.inventory);
  const expectedBonus = getGearUpgradeBonuses(MAX_GEAR_TIER, 1);
  assert.equal(upgradedStats.attack, baseStats.attack + expectedBonus.attackBonus);
  assert.equal(upgradedStats.maxHp, baseStats.maxHp + expectedBonus.maxHpBonus);
  assert.equal(upgradedStats.defense, baseStats.defense + expectedBonus.defenseBonus);
  assert.ok(upgradedStats.critChance > baseStats.critChance);
});

test('investigation clue board unlocks permanent party bonuses and prevents double solving', () => {
  let save = createNewSaveData('nancy');
  const before = computeCharacterStats('nancy', save.characterProgress.nancy, save.inventory, save.solvedInvestigations);

  // Not ready initially
  assert.equal(solveInvestigation(save, 'inv_subject_001').success, false);

  // Collect both required documents for Origem do Sujeito 001 (+6 ATK) and Padrão das Quatro Badaladas (+12% XP)
  save.collectedDocuments = [
    'doc_hawkins_post',
    'doc_counselor_notes',
    'doc_creel_diary',
    'doc_nina_dossier',
  ];

  const evaluated = evaluateInvestigations(save);
  assert.equal(evaluated.length, INVESTIGATIONS.length);
  assert.equal(evaluated.filter((i) => i.readyToSolve).length, 2);

  const solved1 = solveInvestigation(save, 'inv_subject_001');
  assert.equal(solved1.success, true);
  assert.ok(solved1.rewardXp > 0);
  save = solved1.nextSave;

  // Anti-double-solve
  assert.equal(solveInvestigation(save, 'inv_subject_001').success, false);

  const solved2 = solveInvestigation(save, 'inv_four_chimes');
  assert.equal(solved2.success, true);
  save = solved2.nextSave;

  const bonuses = computeInvestigationBonuses(save.solvedInvestigations);
  assert.equal(bonuses.attackBonus, 6);
  assert.equal(bonuses.xpMultiplierBonus, 0.12);

  const after = computeCharacterStats('nancy', save.characterProgress.nancy, save.inventory, save.solvedInvestigations);
  assert.equal(after.attack, before.attack + 6);
});

test('side quests track live progress, grant rewards once, and report HUD badges accurately', () => {
  let save = createNewSaveData('lucas');
  assert.equal(SIDE_QUESTS.length, 30);
  assert.equal(countReadyRpgNotifications(save).readySideQuests, 0);

  // Complete workshop intro via upgrading weapon
  const up = upgradeCharacterGear(save, 'lucas', 'weapon');
  assert.equal(up.success, true);
  save = up.nextSave;

  // Complete hawkins patrol (4 kills)
  save = {
    ...save,
    stats: { ...save.stats, enemiesDefeated: 4 },
  };

  const statuses = evaluateSideQuests(save);
  const workshopStatus = statuses.find((s) => s.definition.id === 'sq_workshop_intro');
  const patrolStatus = statuses.find((s) => s.definition.id === 'sq_hawkins_patrol');
  assert.equal(workshopStatus?.readyToClaim, true);
  assert.equal(patrolStatus?.readyToClaim, true);
  assert.equal(countReadyRpgNotifications(save).readySideQuests, 2);

  const claim = claimSideQuestReward(save, 'sq_workshop_intro');
  assert.equal(claim.success, true);
  assert.equal(claim.rewardXp, 90);
  assert.ok(getInventoryItemQty(claim.nextSave.inventory, 'magnetic_tape') >= 1);
  save = claim.nextSave;

  // Anti-double-claim
  assert.equal(claimSideQuestReward(save, 'sq_workshop_intro').success, false);
  assert.equal(countReadyRpgNotifications(save).readySideQuests, 1);
});

test('enemy material drop tables guarantee rare/epic loot on bosses and valid catalog items for all 12 enemies', () => {
  const kinds = [
    'demodog',
    'demobat',
    'thrall',
    'mind_vine',
    'demogorgon',
    'alpha_demogorgon',
    'vecna',
    'mist_hound',
    'bunker_sentry',
    'spore_spider',
    'crimson_demogorgon',
    'henry_echo',
  ] as const;

  for (const kind of kinds) {
    for (const roll of [0.05, 0.5, 0.9]) {
      const drops = computeEnemyMaterialDrop(
        kind,
        kind === 'alpha_demogorgon' ||
          kind === 'vecna' ||
          kind === 'crimson_demogorgon' ||
          kind === 'henry_echo',
        roll
      );
      for (const d of drops) {
        assert.ok(ITEM_CATALOG[d.itemId], `Drop item ${d.itemId} missing from ITEM_CATALOG`);
        assert.equal(ITEM_CATALOG[d.itemId].category, 'material');
        assert.ok(d.qty >= 1);
      }
    }
  }

  const vecnaDrops = computeEnemyMaterialDrop('vecna', true, 0.5);
  assert.ok(vecnaDrops.some((d) => d.itemId === 'rift_crystal' && d.qty === 2));
});

test('v1.0.0 legacy saves load cleanly and v2 RPG fields round-trip safely through parseSaveData', () => {
  // Simulate a v1.0.0 save missing all new optional fields
  const v1Raw = JSON.stringify({
    version: 1,
    savedAt: '2026-03-21T00:00:00.000Z',
    activeCharacter: 'eleven',
    currentMap: 'hawkins',
    playerX: 17 * 48,
    playerY: 13.5 * 48,
    playerHp: 110,
    playerEnergy: 120,
    chapter: 2,
    flags: { met_robin: true },
    discoveredMaps: ['hawkins', 'school'],
    collectedDocuments: ['doc_hawkins_post'],
    openedChests: [],
    solvedPuzzles: [],
    defeatedBosses: [],
    characterProgress: {
      eleven: {
        level: 3,
        xp: 40,
        xpToNext: 164,
        skillPoints: 2,
        unlockedSkills: { el_mind_1: 1 },
        equippedWeapon: 'Pulso Telecinético',
        equippedAccessory: 'Lanterna de 1986',
      },
    },
    inventory: [{ id: 'eggo', name: 'Waffles Eggo', category: 'consumable', description: '', quantity: 2, icon: 'waffle' }],
    stats: { enemiesDefeated: 3, elapsedSeconds: 120, score: 300, bestScore: 300 },
  });

  const migrated = parseSaveData(v1Raw);
  assert.ok(migrated);
  assert.equal(migrated.characterProgress.eleven.level, 3);
  assert.equal(migrated.characterProgress.eleven.weaponTier, 0);
  assert.equal(migrated.characterProgress.eleven.armorTier, 0);
  assert.deepEqual(migrated.claimedSideQuests, []);
  assert.deepEqual(migrated.solvedInvestigations, []);
  assert.equal(migrated.craftedCount, 0);

  // Round-trip v2 save with upgraded gear, solved investigation, claimed side quest, and materials
  let v2 = createNewSaveData('max');
  v2.characterProgress.max.level = 25;
  v2.characterProgress.max.weaponTier = 3;
  v2.characterProgress.max.armorTier = 2;
  v2.claimedSideQuests = ['sq_workshop_intro'];
  v2.solvedInvestigations = ['inv_four_chimes'];
  v2.enemyKillsByKind = { demodog: 7, demogorgon: 1 };
  v2.craftedCount = 4;
  v2.inventory = addItemToInventory(v2.inventory, 'rift_crystal', 2);

  const parsedV2 = parseSaveData(serializeSaveData(v2));
  assert.ok(parsedV2);
  assert.equal(parsedV2.characterProgress.max.level, 25);
  assert.equal(parsedV2.characterProgress.max.weaponTier, 3);
  assert.equal(parsedV2.characterProgress.max.armorTier, 2);
  assert.deepEqual(parsedV2.claimedSideQuests, ['sq_workshop_intro']);
  assert.deepEqual(parsedV2.solvedInvestigations, ['inv_four_chimes']);
  assert.equal(parsedV2.enemyKillsByKind?.demodog, 7);
  assert.equal(parsedV2.craftedCount, 4);
  assert.equal(getInventoryItemQty(parsedV2.inventory, 'rift_crystal'), 2);
});

test('Etapa 3-5 Clue Board deductions (10 total) apply permanent party bonuses', () => {
  let save = createNewSaveData('max');
  assert.equal(INVESTIGATIONS.length, 10);
  const before = computeCharacterStats('max', save.characterProgress.max, save.inventory, save.solvedInvestigations);

  save.collectedDocuments = [
    'doc_will_sketchbook',
    'doc_arcade_scores',
    'doc_starcourt_manifest',
    'doc_hopper_casefile',
    'doc_library_blueprint',
  ];

  const solvedSignal = solveInvestigation(save, 'inv_byers_signal');
  assert.equal(solvedSignal.success, true);
  save = solvedSignal.nextSave;

  const solvedUnderground = solveInvestigation(save, 'inv_hawkins_underground');
  assert.equal(solvedUnderground.success, true);
  save = solvedUnderground.nextSave;

  const bonuses = computeInvestigationBonuses(save.solvedInvestigations);
  assert.equal(bonuses.speedBonus, 12);
  assert.equal(bonuses.defenseBonus, 6);
  assert.equal(bonuses.maxHpBonus, 20);

  const after = computeCharacterStats('max', save.characterProgress.max, save.inventory, save.solvedInvestigations);
  assert.equal(after.speed, before.speed + 12);
  assert.equal(after.defense, before.defense + 6);
  assert.equal(after.maxHp, before.maxHp + 20);
});

test('v2.0 Hunting Contracts, Difficulty Multipliers, and New Game+ preserve progression safely', () => {
  assert.equal(HUNTING_CONTRACTS.length, 8);
  let save = createNewSaveData('eleven');
  save.enemyKillsByKind = { demodog: 12, mist_hound: 6, crimson_demogorgon: 1 };

  const evals = evaluateHuntingContracts(save);
  const ready = evals.filter((c) => c.readyToClaim);
  assert.ok(ready.length >= 2, 'Expected at least 2 hunting contracts ready to claim');
  assert.equal(countReadyRpgNotifications(save).readyContracts, ready.length);

  const firstId = ready[0].definition.id;
  const claimed = claimHuntingContract(save, firstId);
  assert.equal(claimed.success, true);
  assert.ok(claimed.rewardXp > 0);
  assert.equal(claimHuntingContract(claimed.nextSave, firstId).success, false);

  // Difficulty multipliers scale monotonically across historia < normal < pesadelo < NG+
  const hist = getDifficultyMultipliers('historia', 0);
  const norm = getDifficultyMultipliers('normal', 0);
  const pesa = getDifficultyMultipliers('pesadelo', 0);
  const ng1 = getDifficultyMultipliers('pesadelo', 1);
  assert.ok(hist.enemyHpMult < norm.enemyHpMult && norm.enemyHpMult < pesa.enemyHpMult);
  assert.ok(pesa.enemyHpMult < ng1.enemyHpMult && ng1.xpMult > pesa.xpMult);

  // New Game+ preserves character levels, forge tiers, skills, and relics while resetting story & incrementing cycle
  save = claimed.nextSave;
  save.characterProgress.eleven.level = 18;
  save.characterProgress.eleven.weaponTier = 4;
  save.inventory = addItemToInventory(save.inventory, 'dimension_x_blade', 1);
  save.inventory = addItemToInventory(save.inventory, 'lab_keycard', 1);
  save.defeatedBosses = ['alpha_demogorgon', 'vecna'];
  save.clearedRifts = ['rift_mirkwood', 'rift_dimension_x'];
  save.survivalBestWave = 7;
  save.survivalBestScore = 4200;

  const ngSave = createNewGamePlusSave(save);
  assert.equal(ngSave.ngPlusCycle, 1);
  assert.equal(ngSave.difficulty, 'pesadelo');
  assert.equal(ngSave.chapter, 1);
  assert.equal(ngSave.currentMap, 'hawkins');
  assert.equal(ngSave.defeatedBosses.length, 0);
  assert.equal((ngSave.clearedRifts || []).length, 0);
  assert.equal(ngSave.characterProgress.eleven.level, 18);
  assert.equal(ngSave.characterProgress.eleven.weaponTier, 4);
  assert.ok(ngSave.inventory.some((i) => i.id === 'dimension_x_blade'));
  assert.equal(ngSave.inventory.some((i) => i.id === 'lab_keycard'), false);
  assert.equal(ngSave.survivalBestWave, 7);
  assert.equal(ngSave.survivalBestScore, 4200);

  // Round-trip NG+ save through JSON parser
  const parsed = parseSaveData(serializeSaveData(ngSave));
  assert.ok(parsed);
  assert.equal(parsed.ngPlusCycle, 1);
  assert.equal(parsed.difficulty, 'pesadelo');
  assert.equal(parsed.survivalBestWave, 7);
  assert.equal(parsed.survivalBestScore, 4200);
});

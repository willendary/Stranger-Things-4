import { CHARACTERS, createInitialCharacterProgress } from './characters';
import { GAME_MAPS } from './maps';
import { PREFERENCES_STORAGE_KEY } from './preferences';
import { computeCampaignChapter, createInitialInventory, ITEM_CATALOG } from './story';
import {
  computeInvestigationBonuses,
  getGearUpgradeBonuses,
  MAX_CHARACTER_LEVEL,
  MAX_GEAR_TIER,
} from './rpgSystems';
import type {
  CharacterId,
  CharacterProgress,
  EnemyKind,
  EnemyRuntime,
  GameDifficulty,
  GameMapDefinition,
  InventoryItem,
  ItemRarity,
  MapId,
  PuzzleId,
  SaveGameData,
  TileType,
} from './types';
import { GRAPHICS_QUALITY_STORAGE_KEY } from './visualBible';

export const SAVE_STORAGE_KEY = 'stranger_things_upside_down_save_v1';
export const SAVE_PREVIOUS_BACKUP_KEY = 'stranger_things_upside_down_save_prev_v1';
export const SAVE_BACKUP_STORAGE_KEY = 'stranger_things_upside_down_save_corrupted_backup_v1';
export const SAVE_VERSION = 1;
export const MAX_SAVE_JSON_BYTES = 131072;

export const ALL_LOCAL_STORAGE_KEYS = [
  SAVE_STORAGE_KEY,
  SAVE_PREVIOUS_BACKUP_KEY,
  SAVE_BACKUP_STORAGE_KEY,
  PREFERENCES_STORAGE_KEY,
  GRAPHICS_QUALITY_STORAGE_KEY,
  'stranger_things_upside_down_players_v1',
  'stranger_things_upside_down_active_player_v1',
  'stranger_things_upside_down_player_saves_v1',
] as const;

const DANGEROUS_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_FLAG_ENTRIES = 200;
const MAX_INVENTORY_ITEMS = 120;
const MAX_ARRAY_STRINGS = 200;
const MAX_STRING_FIELD_LENGTH = 120;

export const SOLID_TILES = new Set<TileType>([1, 3, 6, 8]);

export interface ComputedStats {
  maxHp: number;
  maxEnergy: number;
  attack: number;
  defense: number;
  speed: number;
  critChance: number;
  attackRange: number;
  attackCooldown: number;
  specialCooldown: number;
  specialEnergyCost: number;
  specialPowerBonus: number;
}

export function computeCharacterStats(
  characterId: CharacterId,
  progress: CharacterProgress,
  inventory: InventoryItem[],
  solvedInvestigations?: ReadonlyArray<string>
): ComputedStats {
  const def = CHARACTERS[characterId];
  const levelBonus = Math.max(0, progress.level - 1);

  let maxHp = def.baseStats.maxHp + levelBonus * 12;
  let maxEnergy = def.baseStats.maxEnergy + levelBonus * 8;
  let attack = def.baseStats.attack + levelBonus * 3;
  let defense = def.baseStats.defense + Math.floor(levelBonus * 1.5);
  let speed = def.baseStats.speed + levelBonus * 2;
  let critChance = def.baseStats.critChance + levelBonus * 0.01;
  let specialPowerBonus = levelBonus * 5;
  let cooldownReduction = 0;

  for (const skill of def.skills) {
    const rank = progress.unlockedSkills[skill.id] || 0;
    if (rank > 0) {
      if (skill.effect.attackBonus) attack += skill.effect.attackBonus * rank;
      if (skill.effect.maxHpBonus) maxHp += skill.effect.maxHpBonus * rank;
      if (skill.effect.maxEnergyBonus) maxEnergy += skill.effect.maxEnergyBonus * rank;
      if (skill.effect.speedBonus) speed += skill.effect.speedBonus * rank;
      if (skill.effect.critBonus) critChance += skill.effect.critBonus * rank;
      if (skill.effect.specialPowerBonus) specialPowerBonus += skill.effect.specialPowerBonus * rank;
      if (skill.effect.cooldownReduction) cooldownReduction += skill.effect.cooldownReduction * rank;
    }
  }

  for (const item of inventory) {
    if (item.category === 'equipment' && item.quantity > 0) {
      if (item.name === progress.equippedWeapon || item.name === progress.equippedAccessory) {
        if (item.attackBonus) attack += item.attackBonus;
        if (item.defenseBonus) defense += item.defenseBonus;
        if (item.speedBonus) speed += item.speedBonus;
        if (item.maxHpBonus) maxHp += item.maxHpBonus;
        if (item.maxEnergyBonus) maxEnergy += item.maxEnergyBonus;
        if (item.critBonus) critChance += item.critBonus;
      }
    }
  }

  // Equipment Forge Tiers (I -> V)
  const forgeBonus = getGearUpgradeBonuses(progress.weaponTier, progress.armorTier);
  attack += forgeBonus.attackBonus;
  critChance += forgeBonus.critBonus;
  maxHp += forgeBonus.maxHpBonus;
  defense += forgeBonus.defenseBonus;

  // Permanent Investigation Clue Board Party Bonuses
  const clueBonus = computeInvestigationBonuses(solvedInvestigations);
  maxHp += clueBonus.maxHpBonus;
  maxEnergy += clueBonus.maxEnergyBonus;
  attack += clueBonus.attackBonus;
  defense += clueBonus.defenseBonus;
  speed += clueBonus.speedBonus;
  critChance += clueBonus.critBonus;

  const clampedCdr = Math.min(0.5, cooldownReduction);

  return {
    maxHp: Math.round(maxHp),
    maxEnergy: Math.round(maxEnergy),
    attack: Math.round(attack),
    defense: Math.round(defense),
    speed: Math.round(speed),
    critChance: Math.min(0.75, critChance),
    attackRange: def.baseStats.attackRange,
    attackCooldown: def.baseStats.attackCooldown,
    specialCooldown: Number((def.baseStats.specialCooldown * (1 - clampedCdr)).toFixed(2)),
    specialEnergyCost: def.baseStats.specialEnergyCost,
    specialPowerBonus: Math.round(specialPowerBonus),
  };
}

/**
 * Switches the active party leader while preserving current HP and Energy ratios
 * so swapping characters mid-fight cannot be exploited for free full heals.
 */
export function switchActiveCharacterPreservingVitality(
  save: SaveGameData,
  targetCharId: CharacterId
): SaveGameData {
  if (!CHARACTERS[targetCharId] || save.activeCharacter === targetCharId) {
    return save;
  }

  const prevStats = computeCharacterStats(
    save.activeCharacter,
    save.characterProgress[save.activeCharacter],
    save.inventory,
    save.solvedInvestigations
  );
  const nextStats = computeCharacterStats(
    targetCharId,
    save.characterProgress[targetCharId],
    save.inventory,
    save.solvedInvestigations
  );

  const hpRatio =
    prevStats.maxHp > 0 ? Math.max(0, Math.min(1, save.playerHp / prevStats.maxHp)) : 1;
  const energyRatio =
    prevStats.maxEnergy > 0
      ? Math.max(0, Math.min(1, save.playerEnergy / prevStats.maxEnergy))
      : 1;

  const nextHp =
    save.playerHp > 0
      ? Math.max(1, Math.min(nextStats.maxHp, Math.round(hpRatio * nextStats.maxHp)))
      : 0;
  const nextEnergy = Math.max(
    0,
    Math.min(nextStats.maxEnergy, Math.round(energyRatio * nextStats.maxEnergy))
  );

  return {
    ...save,
    activeCharacter: targetCharId,
    playerHp: nextHp,
    playerEnergy: nextEnergy,
  };
}

export function normalizeDirection(dx: number, dy: number): { x: number; y: number } {
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 0, y: 0 };
  return { x: dx / len, y: dy / len };
}

export function isTileSolid(map: GameMapDefinition, tileX: number, tileY: number): boolean {
  if (tileX < 0 || tileY < 0 || tileX >= map.width || tileY >= map.height) {
    return true;
  }
  return SOLID_TILES.has(map.tiles[tileY][tileX]);
}

export function resolveCircleTileMovement(
  map: GameMapDefinition,
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number
): { x: number; y: number; collidedX: boolean; collidedY: boolean } {
  const ts = map.tileSize;
  let nextX = x + dx;
  let nextY = y;
  let collidedX = false;
  let collidedY = false;

  const overlapsSolid = (cx: number, cy: number): boolean => {
    const minTx = Math.floor((cx - radius) / ts);
    const maxTx = Math.floor((cx + radius) / ts);
    const minTy = Math.floor((cy - radius) / ts);
    const maxTy = Math.floor((cy + radius) / ts);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (isTileSolid(map, tx, ty)) return true;
      }
    }
    return false;
  };

  if (overlapsSolid(nextX, nextY)) {
    nextX = x;
    collidedX = true;
  }

  nextY = y + dy;
  if (overlapsSolid(nextX, nextY)) {
    nextY = y;
    collidedY = true;
  }

  return { x: nextX, y: nextY, collidedX, collidedY };
}

export function calculateDamage(params: {
  baseAttack: number;
  targetDefense: number;
  critChance: number;
  roll?: number;
  multiplier?: number;
  defenseFactor?: number;
}): { damage: number; isCrit: boolean } {
  const roll = params.roll ?? Math.random();
  const isCrit = roll < params.critChance;
  const mult = (params.multiplier ?? 1) * (isCrit ? 1.65 : 1);
  const defFactor = params.defenseFactor ?? 0.45;
  const raw = params.baseAttack * mult - params.targetDefense * defFactor;
  return {
    damage: Math.max(4, Math.round(raw)),
    isCrit,
  };
}

/**
 * Resolves soft auto-aim toward the closest living enemy within maxRange
 * so keyboard and mobile touch attacks stay responsive even while moving or kiting.
 */
export function resolveAutoAimAngle(
  playerX: number,
  playerY: number,
  fallbackAngle: number,
  enemies: ReadonlyArray<Pick<EnemyRuntime, 'x' | 'y' | 'state'>>,
  maxRange: number
): number {
  let bestDist = maxRange;
  let bestAngle = fallbackAngle;
  for (const e of enemies) {
    if (e.state === 'ko') continue;
    const d = Math.hypot(e.x - playerX, e.y - playerY);
    if (d < bestDist) {
      bestDist = d;
      bestAngle = Math.atan2(e.y - playerY, e.x - playerX);
    }
  }
  return bestAngle;
}

/**
 * Computes projectile lifetime from the character's attackRange and projectile speed
 * so long-range characters (e.g. Lucas) genuinely outrange close/mid skirmishers.
 */
export function computeProjectileMaxLife(attackRange: number, projectileSpeed: number): number {
  const safeSpeed = Math.max(120, projectileSpeed);
  return Math.max(0.38, Number(((attackRange + 55) / safeSpeed).toFixed(3)));
}

/**
 * Generates 3 well-spaced crimson lightning targets for Vecna Phase 3:
 * one centered on the player and two flank strikes on opposite arcs clamped inside the arena,
 * preventing unfair stacked double-hits on the exact same tile.
 */
export function computeVecnaLightningTargets(
  playerX: number,
  playerY: number,
  map: Pick<GameMapDefinition, 'width' | 'height' | 'tileSize'>,
  seedAngle: number
): Array<{ x: number; y: number }> {
  const margin = map.tileSize * 1.5;
  const maxX = Math.max(margin, map.width * map.tileSize - margin);
  const maxY = Math.max(margin, map.height * map.tileSize - margin);
  const clampPoint = (x: number, y: number) => ({
    x: Math.max(margin, Math.min(maxX, x)),
    y: Math.max(margin, Math.min(maxY, y)),
  });

  const flankRadius = 128;
  const flankAngles = [seedAngle, seedAngle + Math.PI * 0.85];
  return [
    clampPoint(playerX, playerY),
    clampPoint(
      playerX + Math.cos(flankAngles[0]) * flankRadius,
      playerY + Math.sin(flankAngles[0]) * flankRadius
    ),
    clampPoint(
      playerX + Math.cos(flankAngles[1]) * flankRadius,
      playerY + Math.sin(flankAngles[1]) * flankRadius
    ),
  ];
}

/**
 * Pure expected sustained primary DPS calculator across all character archetypes
 * (including Nancy's 4-pellet shotgun spread) for deterministic balance auditing.
 */
export function computeEffectiveDps(
  characterId: CharacterId,
  progress: CharacterProgress,
  inventory: InventoryItem[],
  targetDefense = 3,
  shotgunPelletsHit = 3.2
): number {
  const def = CHARACTERS[characterId];
  const stats = computeCharacterStats(characterId, progress, inventory);
  const isShotgun = def.attackStyle === 'shotgun';
  const perHitAttack = isShotgun ? Math.round(stats.attack * 0.48) : stats.attack;
  const defenseFactor = isShotgun ? 0.25 : 0.45;

  const normalHit = calculateDamage({
    baseAttack: perHitAttack,
    targetDefense,
    critChance: stats.critChance,
    roll: 0.99,
    defenseFactor,
  }).damage;
  const critHit = calculateDamage({
    baseAttack: perHitAttack,
    targetDefense,
    critChance: stats.critChance,
    roll: 0,
    defenseFactor,
  }).damage;

  const expectedHit = normalHit * (1 - stats.critChance) + critHit * stats.critChance;
  const hitsPerAction = isShotgun ? shotgunPelletsHit : 1;
  return Number(((expectedHit * hitsPerAction) / Math.max(0.1, stats.attackCooldown)).toFixed(1));
}

/**
 * XP needed to advance from `level` to `level + 1`.
 * Recalibrated curve (was exponential 100 * 1.28^(level-1), ~458k total):
 * 80 + (level-1)*35 + (level-1)^2*2, so reaching level 30 from level 1
 * costs sum(levels 1..29) = 31,958 XP total — attainable from campaign,
 * side-quest and combat XP without grinding.
 */
export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.round(Number.isFinite(level) ? level : 1));
  const k = safeLevel - 1;
  return 80 + k * 35 + k * k * 2;
}

export function applyXpGain(progress: CharacterProgress, gainedXp: number): {
  next: CharacterProgress;
  leveledUp: boolean;
  levelsGained: number;
} {
  let level = progress.level;
  let xp = progress.xp + Math.max(0, Math.round(gainedXp));
  // Always derive from the current curve so saves created under the old
  // exponential curve migrate transparently on their next XP gain.
  let xpToNext = xpRequiredForLevel(level);
  let skillPoints = progress.skillPoints;
  let levelsGained = 0;

  while (xp >= xpToNext && level < MAX_CHARACTER_LEVEL) {
    xp -= xpToNext;
    level += 1;
    levelsGained += 1;
    skillPoints += 1;
    xpToNext = xpRequiredForLevel(level);
  }

  return {
    next: {
      ...progress,
      level,
      xp,
      xpToNext,
      skillPoints,
    },
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

/**
 * Grants full XP to the active character and 50% reserve XP to all other party members
 * so switching characters in later chapters never leaves teammates severely under-leveled.
 */
export function applyPartyXpGain(
  allProgress: Record<CharacterId, CharacterProgress>,
  activeCharacter: CharacterId,
  gainedXp: number,
  benchShare = 0.5
): {
  nextAll: Record<CharacterId, CharacterProgress>;
  activeLeveledUp: boolean;
  activeLevelsGained: number;
} {
  const nextAll = { ...allProgress };
  const activeRes = applyXpGain(allProgress[activeCharacter], gainedXp);
  nextAll[activeCharacter] = activeRes.next;

  const benchXp = Math.max(0, Math.round(gainedXp * benchShare));
  if (benchXp > 0) {
    for (const cid of Object.keys(allProgress) as CharacterId[]) {
      if (cid === activeCharacter) continue;
      nextAll[cid] = applyXpGain(allProgress[cid], benchXp).next;
    }
  }

  return {
    nextAll,
    activeLeveledUp: activeRes.leveledUp,
    activeLevelsGained: activeRes.levelsGained,
  };
}

/**
 * Picks the most appropriate healing consumable for the Quick-Heal button / hotkey [H].
 */
export function selectBestQuickHealItem(
  inventory: InventoryItem[],
  hp: number,
  maxHp: number,
  energy: number,
  maxEnergy: number,
  curseActive: boolean
): InventoryItem | null {
  const consumables = inventory.filter((i) => i.category === 'consumable' && i.quantity > 0);
  if (consumables.length === 0) return null;

  if (curseActive) {
    const tape = consumables.find((i) => i.id === 'walkman_tape');
    if (tape) return tape;
  }

  const missingHp = maxHp - hp;
  if (missingHp > 0) {
    // Prefer heavy heals for deep wounds, moderate heals for light scrapes
    const order =
      missingHp >= 65
        ? ['starcourt_ration', 'medkit', 'psychic_ampoule', 'walkman_tape', 'eggo']
        : ['eggo', 'walkman_tape', 'medkit', 'psychic_ampoule', 'starcourt_ration'];
    for (const id of order) {
      const found = consumables.find((i) => i.id === id);
      if (found) return found;
    }
  }

  if (maxEnergy - energy >= 15) {
    for (const id of ['new_coke', 'psychic_ampoule', 'walkman_tape', 'eggo', 'starcourt_ration']) {
      const found = consumables.find((i) => i.id === id);
      if (found) return found;
    }
  }

  return consumables.find((i) => (i.healHp || 0) > 0) || consumables[0] || null;
}

export function unlockSkillNode(
  characterId: CharacterId,
  progress: CharacterProgress,
  skillId: string
): { success: boolean; next: CharacterProgress } {
  const def = CHARACTERS[characterId];
  const node = def.skills.find((s) => s.id === skillId);
  if (!node) return { success: false, next: progress };

  if (node.requiresSkillId) {
    const reqRank = node.requiresRank ?? 1;
    const currentReqRank = progress.unlockedSkills[node.requiresSkillId] || 0;
    if (currentReqRank < reqRank) {
      return { success: false, next: progress };
    }
  }

  const currentRank = progress.unlockedSkills[skillId] || 0;
  if (currentRank >= node.maxRank || progress.skillPoints < node.cost) {
    return { success: false, next: progress };
  }

  return {
    success: true,
    next: {
      ...progress,
      skillPoints: progress.skillPoints - node.cost,
      unlockedSkills: {
        ...progress.unlockedSkills,
        [skillId]: currentRank + 1,
      },
    },
  };
}

export function addItemToInventory(
  inventory: InventoryItem[],
  itemId: string,
  qty = 1
): InventoryItem[] {
  const catalogEntry = ITEM_CATALOG[itemId];
  if (!catalogEntry) return inventory;
  const existing = inventory.find((i) => i.id === itemId);
  if (existing) {
    return inventory.map((i) =>
      i.id === itemId ? { ...i, quantity: i.quantity + qty } : i
    );
  }
  return [...inventory, { ...catalogEntry, quantity: qty }];
}

export function canConsumeItemEffectively(
  item: InventoryItem,
  hp: number,
  maxHp: number,
  energy: number,
  maxEnergy: number,
  curseActive: boolean
): boolean {
  if (item.category !== 'consumable' || item.quantity <= 0) return false;
  const healsHp = (item.healHp || 0) > 0 && hp < maxHp;
  const healsEnergy = (item.healEnergy || 0) > 0 && energy < maxEnergy;
  const clearsCurse = item.id === 'walkman_tape' && curseActive;
  return healsHp || healsEnergy || clearsCurse;
}

export function consumeInventoryItem(
  inventory: InventoryItem[],
  itemId: string,
  hp: number,
  maxHp: number,
  energy: number,
  maxEnergy: number
): {
  used: boolean;
  inventory: InventoryItem[];
  hp: number;
  energy: number;
  clearsCurse: boolean;
} {
  const item = inventory.find((i) => i.id === itemId && i.category === 'consumable' && i.quantity > 0);
  if (!item) {
    return { used: false, inventory, hp, energy, clearsCurse: false };
  }

  const nextHp = Math.min(maxHp, hp + (item.healHp || 0));
  const nextEnergy = Math.min(maxEnergy, energy + (item.healEnergy || 0));
  const nextInv = inventory
    .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  return {
    used: true,
    inventory: nextInv,
    hp: nextHp,
    energy: nextEnergy,
    clearsCurse: itemId === 'walkman_tape',
  };
}

export function validatePuzzleAnswer(puzzleId: PuzzleId, input: string[]): boolean {
  if (puzzleId === 'school_lock') {
    return input.length === 3 && input[0] === 'RED' && input[1] === 'BLUE' && input[2] === 'RED';
  }
  if (puzzleId === 'creel_clock') {
    return input.length === 4 && input[0] === '3' && input[1] === '6' && input[2] === '9' && input[3] === '12';
  }
  if (puzzleId === 'lab_terminal') {
    return input.join('') === '0011';
  }
  if (puzzleId === 'byers_lights') {
    return input.length === 3 && input[0] === 'R' && input[1] === 'U' && input[2] === 'N';
  }
  if (puzzleId === 'arcade_cipher') {
    return (
      input.length === 4 &&
      input[0] === 'UP' &&
      input[1] === 'RIGHT' &&
      input[2] === 'DOWN' &&
      input[3] === 'LEFT'
    );
  }
  if (puzzleId === 'bunker_reactor') {
    return (
      input.length === 4 &&
      input[0] === 'A' &&
      input[1] === 'C' &&
      input[2] === 'B' &&
      input[3] === 'D'
    );
  }
  if (puzzleId === 'creel_attic_chimes') {
    return (
      input.length === 4 &&
      input[0] === '12' &&
      input[1] === '9' &&
      input[2] === '6' &&
      input[3] === '3'
    );
  }
  return false;
}

export function countActiveAttackTokens(enemies: EnemyRuntime[]): number {
  let count = 0;
  for (const e of enemies) {
    if (e.hasAttackToken && e.state !== 'ko') count++;
  }
  return count;
}

export function canAcquireAttackToken(enemies: EnemyRuntime[], maxTokens = 3): boolean {
  return countActiveAttackTokens(enemies) < maxTokens;
}

export function createNewSaveData(characterId: CharacterId = 'eleven'): SaveGameData {
  const charProgress = createInitialCharacterProgress();
  const inv = createInitialInventory();
  const stats = computeCharacterStats(characterId, charProgress[characterId], inv);

  return {
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    activeCharacter: characterId,
    currentMap: 'hawkins',
    playerX: 17 * 48,
    playerY: 13.5 * 48,
    playerHp: stats.maxHp,
    playerEnergy: stats.maxEnergy,
    chapter: 1,
    flags: {},
    discoveredMaps: ['hawkins'],
    collectedDocuments: [],
    openedChests: [],
    solvedPuzzles: [],
    defeatedBosses: [],
    characterProgress: charProgress,
    inventory: inv,
    claimedSideQuests: [],
    solvedInvestigations: [],
    enemyKillsByKind: {},
    craftedCount: 0,
    difficulty: 'normal',
    ngPlusCycle: 0,
    huntingContractsClaimed: [],
    clearedRifts: [],
    survivalBestWave: 0,
    survivalBestScore: 0,
    stats: {
      enemiesDefeated: 0,
      elapsedSeconds: 0,
      score: 0,
      bestScore: 0,
    },
  };
}

export function serializeSaveData(data: SaveGameData): string {
  return JSON.stringify({ ...data, version: SAVE_VERSION, savedAt: new Date().toISOString() }, null, 2);
}

export function parseSaveData(raw: string): SaveGameData | null {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > MAX_SAVE_JSON_BYTES) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SaveGameData>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (!parsed.activeCharacter || !CHARACTERS[parsed.activeCharacter]) return null;
    if (!parsed.currentMap || !(parsed.currentMap in GAME_MAPS)) return null;
    if (
      typeof parsed.playerX !== 'number' ||
      typeof parsed.playerY !== 'number' ||
      !Number.isFinite(parsed.playerX) ||
      !Number.isFinite(parsed.playerY)
    ) {
      return null;
    }

    const base = createNewSaveData(parsed.activeCharacter);
    const mapDef = GAME_MAPS[parsed.currentMap];

    // Recover safely to map defaultSpawn if saved coordinates fall outside bounds or inside a solid tile
    const tx = Math.floor(parsed.playerX / mapDef.tileSize);
    const ty = Math.floor(parsed.playerY / mapDef.tileSize);
    const coordsValid = !isTileSolid(mapDef, tx, ty);
    const safeX = coordsValid ? parsed.playerX : mapDef.defaultSpawn.x;
    const safeY = coordsValid ? parsed.playerY : mapDef.defaultSpawn.y;

    const validDiscovered: MapId[] = Array.isArray(parsed.discoveredMaps)
      ? parsed.discoveredMaps.filter((m): m is MapId => typeof m === 'string' && m in GAME_MAPS)
      : [];
    if (!validDiscovered.includes('hawkins')) validDiscovered.unshift('hawkins');
    if (!validDiscovered.includes(parsed.currentMap)) validDiscovered.push(parsed.currentMap);

    const safeCharProgress: Record<CharacterId, CharacterProgress> = { ...base.characterProgress };
    if (parsed.characterProgress && typeof parsed.characterProgress === 'object') {
      for (const cid of Object.keys(base.characterProgress) as CharacterId[]) {
        const incoming = parsed.characterProgress[cid];
        if (incoming && typeof incoming === 'object') {
          const fallback = base.characterProgress[cid];
          const validSkills: Record<string, number> = {};
          if (incoming.unlockedSkills && typeof incoming.unlockedSkills === 'object') {
            for (const skill of CHARACTERS[cid].skills) {
              const rawRank = incoming.unlockedSkills[skill.id];
              if (typeof rawRank === 'number' && Number.isFinite(rawRank) && rawRank > 0) {
                validSkills[skill.id] = Math.min(skill.maxRank, Math.round(rawRank));
              }
            }
          }
          const safeLevel =
            typeof incoming.level === 'number' && Number.isFinite(incoming.level)
              ? Math.max(1, Math.min(MAX_CHARACTER_LEVEL, Math.round(incoming.level)))
              : fallback.level;
          safeCharProgress[cid] = {
            ...fallback,
            level: safeLevel,
            xp:
              typeof incoming.xp === 'number' && Number.isFinite(incoming.xp)
                ? Math.max(0, Math.round(incoming.xp))
                : fallback.xp,
            // Migration: recompute from level under the recalibrated XP curve,
            // preserving level/xp/skillPoints from older saves.
            xpToNext: xpRequiredForLevel(safeLevel),
            skillPoints:
              typeof incoming.skillPoints === 'number' && Number.isFinite(incoming.skillPoints)
                ? Math.max(0, Math.round(incoming.skillPoints))
                : fallback.skillPoints,
            unlockedSkills: validSkills,
            equippedWeapon:
              typeof incoming.equippedWeapon === 'string' && incoming.equippedWeapon.trim()
                ? incoming.equippedWeapon
                : fallback.equippedWeapon,
            equippedAccessory:
              typeof incoming.equippedAccessory === 'string' && incoming.equippedAccessory.trim()
                ? incoming.equippedAccessory
                : fallback.equippedAccessory,
            weaponTier:
              typeof incoming.weaponTier === 'number' && Number.isFinite(incoming.weaponTier)
                ? Math.max(0, Math.min(MAX_GEAR_TIER, Math.round(incoming.weaponTier)))
                : 0,
            armorTier:
              typeof incoming.armorTier === 'number' && Number.isFinite(incoming.armorTier)
                ? Math.max(0, Math.min(MAX_GEAR_TIER, Math.round(incoming.armorTier)))
                : 0,
          };
        }
      }
    }

    // Rehydrate known catalog metadata (heal values, equipment slots/bonuses) and merge duplicate stacks
    const validCategories = new Set<InventoryItem['category']>([
      'consumable',
      'equipment',
      'key',
      'material',
    ]);
    const validRarities = new Set<ItemRarity>(['common', 'rare', 'epic', 'legendary']);
    const validIcons = new Set<InventoryItem['icon']>([
      'ammo',
      'amulet',
      'bat',
      'battery',
      'cassette',
      'crystal',
      'flashlight',
      'key',
      'medkit',
      'radio',
      'scrap',
      'soda',
      'spore',
      'visor',
      'waffle',
    ]);
    let safeInventory: InventoryItem[] = base.inventory;
    if (Array.isArray(parsed.inventory)) {
      const mergedById = new Map<string, InventoryItem>();
      for (const rawItem of parsed.inventory.slice(0, MAX_INVENTORY_ITEMS)) {
        if (
          !rawItem ||
          typeof rawItem !== 'object' ||
          Array.isArray(rawItem) ||
          typeof rawItem.id !== 'string' ||
          !rawItem.id.trim() ||
          rawItem.id.length > MAX_STRING_FIELD_LENGTH ||
          DANGEROUS_OBJECT_KEYS.has(rawItem.id) ||
          typeof rawItem.name !== 'string' ||
          !rawItem.name.trim() ||
          typeof rawItem.category !== 'string' ||
          !validCategories.has(rawItem.category as InventoryItem['category']) ||
          typeof rawItem.quantity !== 'number' ||
          !Number.isFinite(rawItem.quantity) ||
          rawItem.quantity <= 0
        ) {
          continue;
        }
        const qty = Math.min(999, Math.max(1, Math.round(rawItem.quantity)));
        const catalogEntry = Object.prototype.hasOwnProperty.call(ITEM_CATALOG, rawItem.id)
          ? ITEM_CATALOG[rawItem.id]
          : undefined;
        const safeIcon: InventoryItem['icon'] =
          typeof rawItem.icon === 'string' && validIcons.has(rawItem.icon as InventoryItem['icon'])
            ? (rawItem.icon as InventoryItem['icon'])
            : 'key';
        const safeRarity: ItemRarity | undefined =
          typeof rawItem.rarity === 'string' && validRarities.has(rawItem.rarity as ItemRarity)
            ? (rawItem.rarity as ItemRarity)
            : undefined;
        const hydrated: InventoryItem = catalogEntry
          ? { ...catalogEntry, quantity: qty }
          : {
              id: rawItem.id.slice(0, MAX_STRING_FIELD_LENGTH),
              name: rawItem.name.trim().slice(0, MAX_STRING_FIELD_LENGTH),
              category: rawItem.category as InventoryItem['category'],
              ...(safeRarity ? { rarity: safeRarity } : {}),
              icon: safeIcon,
              description:
                typeof rawItem.description === 'string'
                  ? rawItem.description.slice(0, 240)
                  : '',
              quantity: qty,
              ...(typeof rawItem.healHp === 'number' && Number.isFinite(rawItem.healHp)
                ? { healHp: Math.max(0, Math.min(999, Math.round(rawItem.healHp))) }
                : {}),
              ...(typeof rawItem.healEnergy === 'number' && Number.isFinite(rawItem.healEnergy)
                ? { healEnergy: Math.max(0, Math.min(999, Math.round(rawItem.healEnergy))) }
                : {}),
              ...(rawItem.slot === 'weapon' || rawItem.slot === 'accessory'
                ? { slot: rawItem.slot }
                : {}),
              ...(typeof rawItem.attackBonus === 'number' && Number.isFinite(rawItem.attackBonus)
                ? { attackBonus: Math.max(0, Math.min(100, Math.round(rawItem.attackBonus))) }
                : {}),
              ...(typeof rawItem.defenseBonus === 'number' && Number.isFinite(rawItem.defenseBonus)
                ? { defenseBonus: Math.max(0, Math.min(100, Math.round(rawItem.defenseBonus))) }
                : {}),
              ...(typeof rawItem.speedBonus === 'number' && Number.isFinite(rawItem.speedBonus)
                ? { speedBonus: Math.max(0, Math.min(100, Math.round(rawItem.speedBonus))) }
                : {}),
              ...(typeof rawItem.maxHpBonus === 'number' && Number.isFinite(rawItem.maxHpBonus)
                ? { maxHpBonus: Math.max(0, Math.min(250, Math.round(rawItem.maxHpBonus))) }
                : {}),
              ...(typeof rawItem.maxEnergyBonus === 'number' && Number.isFinite(rawItem.maxEnergyBonus)
                ? { maxEnergyBonus: Math.max(0, Math.min(250, Math.round(rawItem.maxEnergyBonus))) }
                : {}),
              ...(typeof rawItem.critBonus === 'number' && Number.isFinite(rawItem.critBonus)
                ? { critBonus: Math.max(0, Math.min(0.5, rawItem.critBonus)) }
                : {}),
            };
        const existing = mergedById.get(hydrated.id);
        if (existing) {
          existing.quantity = Math.min(999, existing.quantity + qty);
        } else {
          mergedById.set(hydrated.id, hydrated);
        }
      }
      safeInventory = Array.from(mergedById.values());
    }

    const sanitizeStrArr = (val: unknown): string[] => {
      if (!Array.isArray(val)) return [];
      const seen = new Set<string>();
      const out: string[] = [];
      for (const entry of val) {
        if (out.length >= MAX_ARRAY_STRINGS) break;
        if (
          typeof entry === 'string' &&
          entry.length > 0 &&
          entry.length <= MAX_STRING_FIELD_LENGTH &&
          !DANGEROUS_OBJECT_KEYS.has(entry) &&
          !seen.has(entry)
        ) {
          seen.add(entry);
          out.push(entry);
        }
      }
      return out;
    };

    const uniqueDiscovered = Array.from(new Set(validDiscovered));
    const safeFlags: Record<string, boolean> = { ...base.flags };
    if (parsed.flags && typeof parsed.flags === 'object' && !Array.isArray(parsed.flags)) {
      let flagCount = 0;
      for (const [key, val] of Object.entries(parsed.flags)) {
        if (flagCount >= MAX_FLAG_ENTRIES) break;
        if (
          !key ||
          key.length > 80 ||
          DANGEROUS_OBJECT_KEYS.has(key) ||
          typeof val !== 'boolean'
        ) {
          continue;
        }
        safeFlags[key] = val;
        flagCount++;
      }
    }
    const safeCollectedDocs = sanitizeStrArr(parsed.collectedDocuments);

    // Bidirectionally reconcile puzzle & boss milestones with campaign flags to prevent legacy softlocks
    const validPuzzleIds: PuzzleId[] = [
      'school_lock',
      'creel_clock',
      'lab_terminal',
      'byers_lights',
      'arcade_cipher',
      'bunker_reactor',
      'creel_attic_chimes',
    ];
    const solvedSet = new Set<PuzzleId>(
      sanitizeStrArr(parsed.solvedPuzzles).filter((p): p is PuzzleId =>
        validPuzzleIds.includes(p as PuzzleId)
      )
    );
    const puzzleFlagMap: Array<[PuzzleId, string]> = [
      ['school_lock', 'school_lock_solved'],
      ['creel_clock', 'creel_clock_solved'],
      ['lab_terminal', 'lab_terminal_solved'],
      ['byers_lights', 'byers_lights_solved'],
      ['arcade_cipher', 'arcade_cipher_solved'],
      ['bunker_reactor', 'bunker_reactor_solved'],
      ['creel_attic_chimes', 'creel_attic_chimes_solved'],
    ];
    for (const [puzzleId, flagKey] of puzzleFlagMap) {
      if (solvedSet.has(puzzleId) || safeFlags[flagKey]) {
        solvedSet.add(puzzleId);
        safeFlags[flagKey] = true;
      }
    }
    const safeSolvedPuzzles = Array.from(solvedSet);

    const bossSet = new Set<string>(sanitizeStrArr(parsed.defeatedBosses));
    const bossFlagMap: Array<[string, string]> = [
      ['alpha_demogorgon', 'alpha_demogorgon_defeated'],
      ['crimson_demogorgon', 'crimson_demogorgon_defeated'],
      ['henry_echo', 'henry_echo_defeated'],
      ['vecna', 'vecna_defeated'],
    ];
    for (const [bossId, flagKey] of bossFlagMap) {
      if (bossSet.has(bossId) || safeFlags[flagKey]) {
        bossSet.add(bossId);
        safeFlags[flagKey] = true;
      }
    }
    const safeDefeatedBosses = Array.from(bossSet);

    // Ensure lab_keycard is present if legacy save already solved lab_terminal
    if (
      safeSolvedPuzzles.includes('lab_terminal') &&
      !safeInventory.some((it) => it.id === 'lab_keycard')
    ) {
      safeInventory = addItemToInventory(safeInventory, 'lab_keycard', 1);
    }

    const safeClaimedSideQuests = sanitizeStrArr(parsed.claimedSideQuests);
    const safeSolvedInvestigations = sanitizeStrArr(parsed.solvedInvestigations);
    const validEnemyKinds = new Set<EnemyKind>([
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
    ]);
    const safeKillsByKind: Partial<Record<EnemyKind, number>> = {};
    if (
      parsed.enemyKillsByKind &&
      typeof parsed.enemyKillsByKind === 'object' &&
      !Array.isArray(parsed.enemyKillsByKind)
    ) {
      for (const [k, v] of Object.entries(parsed.enemyKillsByKind)) {
        if (
          validEnemyKinds.has(k as EnemyKind) &&
          typeof v === 'number' &&
          Number.isFinite(v) &&
          v > 0
        ) {
          safeKillsByKind[k as EnemyKind] = Math.min(99999, Math.round(v));
        }
      }
    }
    const safeCraftedCount =
      typeof parsed.craftedCount === 'number' && Number.isFinite(parsed.craftedCount)
        ? Math.max(0, Math.min(9999, Math.round(parsed.craftedCount)))
        : 0;
    const validDifficulties = new Set<GameDifficulty>(['historia', 'normal', 'pesadelo']);
    const safeDifficulty: GameDifficulty =
      typeof parsed.difficulty === 'string' &&
      validDifficulties.has(parsed.difficulty as GameDifficulty)
        ? (parsed.difficulty as GameDifficulty)
        : 'normal';
    const safeNgPlusCycle =
      typeof parsed.ngPlusCycle === 'number' && Number.isFinite(parsed.ngPlusCycle)
        ? Math.max(0, Math.min(10, Math.round(parsed.ngPlusCycle)))
        : 0;
    const safeHuntingContractsClaimed = sanitizeStrArr(parsed.huntingContractsClaimed);
    const safeClearedRifts = sanitizeStrArr(parsed.clearedRifts);
    const safeSurvivalBestWave =
      typeof parsed.survivalBestWave === 'number' && Number.isFinite(parsed.survivalBestWave)
        ? Math.max(0, Math.min(999, Math.round(parsed.survivalBestWave)))
        : 0;
    const safeSurvivalBestScore =
      typeof parsed.survivalBestScore === 'number' && Number.isFinite(parsed.survivalBestScore)
        ? Math.max(0, Math.min(9999999, Math.round(parsed.survivalBestScore)))
        : 0;

    const stats = computeCharacterStats(
      parsed.activeCharacter,
      safeCharProgress[parsed.activeCharacter],
      safeInventory,
      safeSolvedInvestigations
    );

    const safeHp =
      typeof parsed.playerHp === 'number' && Number.isFinite(parsed.playerHp)
        ? Math.max(1, Math.min(stats.maxHp, Math.round(parsed.playerHp)))
        : stats.maxHp;
    const safeEnergy =
      typeof parsed.playerEnergy === 'number' && Number.isFinite(parsed.playerEnergy)
        ? Math.max(0, Math.min(stats.maxEnergy, Math.round(parsed.playerEnergy)))
        : stats.maxEnergy;
    const safeChapter =
      typeof parsed.chapter === 'number' && Number.isFinite(parsed.chapter)
        ? Math.max(1, Math.min(7, Math.round(parsed.chapter)))
        : base.chapter;

    const syncedChapter = computeCampaignChapter(
      safeFlags,
      safeSolvedPuzzles,
      safeDefeatedBosses,
      safeCollectedDocs,
      safeChapter
    );

    const incomingStats = parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : undefined;

    const safePlayerId =
      typeof parsed.playerId === 'string' &&
      parsed.playerId.trim().length > 0 &&
      parsed.playerId.trim().length <= 80 &&
      !DANGEROUS_OBJECT_KEYS.has(parsed.playerId.trim())
        ? parsed.playerId.trim()
        : undefined;
    const safePlayerName =
      typeof parsed.playerName === 'string' &&
      parsed.playerName.trim().length >= 3 &&
      parsed.playerName.trim().length <= 20
        ? parsed.playerName.trim().replace(/\s+/g, ' ')
        : undefined;

    return {
      ...base,
      version: SAVE_VERSION,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : base.savedAt,
      ...(safePlayerId ? { playerId: safePlayerId } : {}),
      ...(safePlayerName ? { playerName: safePlayerName } : {}),
      activeCharacter: parsed.activeCharacter,
      currentMap: parsed.currentMap,
      playerX: safeX,
      playerY: safeY,
      playerHp: safeHp,
      playerEnergy: safeEnergy,
      chapter: syncedChapter,
      flags: safeFlags,
      discoveredMaps: uniqueDiscovered,
      collectedDocuments: safeCollectedDocs,
      openedChests: sanitizeStrArr(parsed.openedChests),
      solvedPuzzles: safeSolvedPuzzles,
      defeatedBosses: safeDefeatedBosses,
      characterProgress: safeCharProgress,
      inventory: safeInventory,
      claimedSideQuests: safeClaimedSideQuests,
      solvedInvestigations: safeSolvedInvestigations,
      enemyKillsByKind: safeKillsByKind,
      craftedCount: safeCraftedCount,
      difficulty: safeDifficulty,
      ngPlusCycle: safeNgPlusCycle,
      huntingContractsClaimed: safeHuntingContractsClaimed,
      clearedRifts: safeClearedRifts,
      survivalBestWave: safeSurvivalBestWave,
      survivalBestScore: safeSurvivalBestScore,
      stats: {
        enemiesDefeated:
          typeof incomingStats?.enemiesDefeated === 'number' &&
          Number.isFinite(incomingStats.enemiesDefeated)
            ? Math.max(0, Math.round(incomingStats.enemiesDefeated))
            : base.stats.enemiesDefeated,
        elapsedSeconds:
          typeof incomingStats?.elapsedSeconds === 'number' &&
          Number.isFinite(incomingStats.elapsedSeconds)
            ? Math.max(0, incomingStats.elapsedSeconds)
            : base.stats.elapsedSeconds,
        score:
          typeof incomingStats?.score === 'number' && Number.isFinite(incomingStats.score)
            ? Math.max(0, Math.round(incomingStats.score))
            : base.stats.score,
        bestScore:
          typeof incomingStats?.bestScore === 'number' && Number.isFinite(incomingStats.bestScore)
            ? Math.max(0, Math.round(incomingStats.bestScore))
            : base.stats.bestScore,
      },
    };
  } catch (err) {
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      console.warn('[save] Falha ao interpretar payload de save JSON:', err);
    }
    return null;
  }
}

export type MinimalStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getSafeSaveStorage(): MinimalStorage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export interface StoredSaveLoadResult {
  save: SaveGameData | null;
  recoveredFromCorruption: boolean;
  restoredFromBackup: boolean;
  storageUnavailable: boolean;
}

export function readStoredSaveWithRecovery(
  storage?: MinimalStorage | null
): StoredSaveLoadResult {
  const store = storage !== undefined ? storage : getSafeSaveStorage();
  if (!store) {
    return {
      save: null,
      recoveredFromCorruption: false,
      restoredFromBackup: false,
      storageUnavailable: true,
    };
  }

  try {
    const raw = store.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      // If primary slot is empty, check whether a previous good backup exists
      const backupRaw = store.getItem(SAVE_PREVIOUS_BACKUP_KEY);
      if (backupRaw) {
        const backupParsed = parseSaveData(backupRaw);
        if (backupParsed) {
          return {
            save: backupParsed,
            recoveredFromCorruption: false,
            restoredFromBackup: true,
            storageUnavailable: false,
          };
        }
      }
      return {
        save: null,
        recoveredFromCorruption: false,
        restoredFromBackup: false,
        storageUnavailable: false,
      };
    }

    const parsed = parseSaveData(raw);
    if (parsed) {
      return {
        save: parsed,
        recoveredFromCorruption: false,
        restoredFromBackup: false,
        storageUnavailable: false,
      };
    }

    // Quarantine broken primary payload before attempting automatic backup recovery
    try {
      store.setItem(SAVE_BACKUP_STORAGE_KEY, raw);
    } catch {
      // Ignore quota errors on quarantine slot
    }

    let backupSave: SaveGameData | null = null;
    try {
      const prevRaw = store.getItem(SAVE_PREVIOUS_BACKUP_KEY);
      if (prevRaw) {
        backupSave = parseSaveData(prevRaw);
      }
    } catch {
      backupSave = null;
    }

    if (backupSave) {
      try {
        store.setItem(SAVE_STORAGE_KEY, serializeSaveData(backupSave));
      } catch {
        // Return recovered save in memory even if rewriting primary slot fails
      }
      return {
        save: backupSave,
        recoveredFromCorruption: true,
        restoredFromBackup: true,
        storageUnavailable: false,
      };
    }

    try {
      store.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // Ignore remove failure
    }

    return {
      save: null,
      recoveredFromCorruption: true,
      restoredFromBackup: false,
      storageUnavailable: false,
    };
  } catch {
    return {
      save: null,
      recoveredFromCorruption: false,
      restoredFromBackup: false,
      storageUnavailable: true,
    };
  }
}

export interface SaveWriteResult {
  ok: boolean;
  reason?: 'unavailable' | 'quota' | 'unknown';
}

export function writeStoredSaveSafely(
  data: SaveGameData,
  storage?: MinimalStorage | null
): SaveWriteResult {
  const store = storage !== undefined ? storage : getSafeSaveStorage();
  if (!store) {
    return { ok: false, reason: 'unavailable' };
  }

  const serialized = serializeSaveData(data);

  // Best-effort rolling backup of the last valid save before replacing primary slot
  try {
    const existingRaw = store.getItem(SAVE_STORAGE_KEY);
    if (existingRaw && existingRaw !== serialized && parseSaveData(existingRaw)) {
      try {
        store.setItem(SAVE_PREVIOUS_BACKUP_KEY, existingRaw);
      } catch {
        // Ignore quota failure on secondary backup slot so primary save can still proceed
      }
    }
  } catch {
    // Proceed to primary save attempt
  }

  try {
    store.setItem(SAVE_STORAGE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    // If quota was exceeded, try freeing the optional backup slot once and retry primary write
    const isQuota =
      err instanceof Error &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        /quota/i.test(err.message));
    if (isQuota) {
      try {
        store.removeItem(SAVE_PREVIOUS_BACKUP_KEY);
        store.setItem(SAVE_STORAGE_KEY, serialized);
        return { ok: true };
      } catch {
        return { ok: false, reason: 'quota' };
      }
    }
    return { ok: false, reason: 'unknown' };
  }
}

/**
 * Deletes every local persistence key used by the application (primary save,
 * rolling backup, corrupted-save quarantine, audio/accessibility preferences,
 * and graphics quality) so players can fully erase local data on demand.
 */
export function clearAllLocalGameData(
  storage?: Pick<Storage, 'removeItem'> | null
): { ok: boolean; clearedKeys: string[] } {
  const store = storage !== undefined ? storage : getSafeSaveStorage();
  if (!store) {
    return { ok: false, clearedKeys: [] };
  }
  const clearedKeys: string[] = [];
  for (const key of ALL_LOCAL_STORAGE_KEYS) {
    try {
      store.removeItem(key);
      clearedKeys.push(key);
    } catch {
      // Continue clearing remaining keys even if one fails
    }
  }
  return { ok: clearedKeys.length === ALL_LOCAL_STORAGE_KEYS.length, clearedKeys };
}

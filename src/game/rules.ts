import { CHARACTERS, createInitialCharacterProgress } from './characters';
import { createInitialInventory, ITEM_CATALOG } from './story';
import type {
  CharacterId,
  CharacterProgress,
  EnemyRuntime,
  GameMapDefinition,
  InventoryItem,
  PuzzleId,
  SaveGameData,
  TileType,
} from './types';

export const SAVE_STORAGE_KEY = 'stranger_things_upside_down_save_v1';
export const SAVE_VERSION = 1;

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
  inventory: InventoryItem[]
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
      }
    }
  }

  const clampedCdr = Math.min(0.45, cooldownReduction);

  return {
    maxHp: Math.round(maxHp),
    maxEnergy: Math.round(maxEnergy),
    attack: Math.round(attack),
    defense: Math.round(defense),
    speed: Math.round(speed),
    critChance: Math.min(0.65, critChance),
    attackRange: def.baseStats.attackRange,
    attackCooldown: def.baseStats.attackCooldown,
    specialCooldown: Number((def.baseStats.specialCooldown * (1 - clampedCdr)).toFixed(2)),
    specialEnergyCost: def.baseStats.specialEnergyCost,
    specialPowerBonus: Math.round(specialPowerBonus),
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
}): { damage: number; isCrit: boolean } {
  const roll = params.roll ?? Math.random();
  const isCrit = roll < params.critChance;
  const mult = (params.multiplier ?? 1) * (isCrit ? 1.65 : 1);
  const raw = params.baseAttack * mult - params.targetDefense * 0.45;
  return {
    damage: Math.max(4, Math.round(raw)),
    isCrit,
  };
}

export function applyXpGain(progress: CharacterProgress, gainedXp: number): {
  next: CharacterProgress;
  leveledUp: boolean;
  levelsGained: number;
} {
  let level = progress.level;
  let xp = progress.xp + Math.max(0, Math.round(gainedXp));
  let xpToNext = progress.xpToNext;
  let skillPoints = progress.skillPoints;
  let levelsGained = 0;

  while (xp >= xpToNext && level < 20) {
    xp -= xpToNext;
    level += 1;
    levelsGained += 1;
    skillPoints += 1;
    xpToNext = Math.round(100 * Math.pow(1.28, level - 1));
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

export function unlockSkillNode(
  characterId: CharacterId,
  progress: CharacterProgress,
  skillId: string
): { success: boolean; next: CharacterProgress } {
  const def = CHARACTERS[characterId];
  const node = def.skills.find((s) => s.id === skillId);
  if (!node) return { success: false, next: progress };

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
  try {
    const parsed = JSON.parse(raw) as Partial<SaveGameData>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.activeCharacter || !CHARACTERS[parsed.activeCharacter]) return null;
    if (!parsed.currentMap || typeof parsed.playerX !== 'number' || typeof parsed.playerY !== 'number') {
      return null;
    }
    const base = createNewSaveData(parsed.activeCharacter);
    return {
      ...base,
      ...parsed,
      flags: { ...base.flags, ...(parsed.flags || {}) },
      discoveredMaps: Array.isArray(parsed.discoveredMaps) && parsed.discoveredMaps.length > 0
        ? parsed.discoveredMaps
        : ['hawkins'],
      collectedDocuments: Array.isArray(parsed.collectedDocuments) ? parsed.collectedDocuments : [],
      openedChests: Array.isArray(parsed.openedChests) ? parsed.openedChests : [],
      solvedPuzzles: Array.isArray(parsed.solvedPuzzles) ? parsed.solvedPuzzles : [],
      defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses : [],
      characterProgress: { ...base.characterProgress, ...(parsed.characterProgress || {}) },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : base.inventory,
      stats: { ...base.stats, ...(parsed.stats || {}) },
    };
  } catch {
    return null;
  }
}

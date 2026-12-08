import { CHARACTERS, createInitialCharacterProgress } from './characters';
import { GAME_MAPS } from './maps';
import { createInitialInventory, ITEM_CATALOG } from './story';
import type {
  CharacterId,
  CharacterProgress,
  EnemyRuntime,
  GameMapDefinition,
  InventoryItem,
  MapId,
  PuzzleId,
  SaveGameData,
  TileType,
} from './types';

export const SAVE_STORAGE_KEY = 'stranger_things_upside_down_save_v1';
export const SAVE_BACKUP_STORAGE_KEY = 'stranger_things_upside_down_save_corrupted_backup_v1';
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
    // Prefer medkit for deep wounds, eggo/tape for moderate wounds
    const order =
      missingHp >= 65
        ? ['medkit', 'walkman_tape', 'eggo']
        : ['eggo', 'walkman_tape', 'medkit'];
    for (const id of order) {
      const found = consumables.find((i) => i.id === id);
      if (found) return found;
    }
  }

  if (maxEnergy - energy >= 15) {
    for (const id of ['new_coke', 'walkman_tape', 'eggo']) {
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
          safeCharProgress[cid] = {
            ...fallback,
            level:
              typeof incoming.level === 'number' && Number.isFinite(incoming.level)
                ? Math.max(1, Math.min(20, Math.round(incoming.level)))
                : fallback.level,
            xp:
              typeof incoming.xp === 'number' && Number.isFinite(incoming.xp)
                ? Math.max(0, Math.round(incoming.xp))
                : fallback.xp,
            xpToNext:
              typeof incoming.xpToNext === 'number' && Number.isFinite(incoming.xpToNext)
                ? Math.max(50, Math.round(incoming.xpToNext))
                : fallback.xpToNext,
            skillPoints:
              typeof incoming.skillPoints === 'number' && Number.isFinite(incoming.skillPoints)
                ? Math.max(0, Math.round(incoming.skillPoints))
                : fallback.skillPoints,
            unlockedSkills:
              incoming.unlockedSkills && typeof incoming.unlockedSkills === 'object'
                ? { ...incoming.unlockedSkills }
                : {},
            equippedWeapon:
              typeof incoming.equippedWeapon === 'string' && incoming.equippedWeapon.trim()
                ? incoming.equippedWeapon
                : fallback.equippedWeapon,
            equippedAccessory:
              typeof incoming.equippedAccessory === 'string' && incoming.equippedAccessory.trim()
                ? incoming.equippedAccessory
                : fallback.equippedAccessory,
          };
        }
      }
    }

    const safeInventory: InventoryItem[] = Array.isArray(parsed.inventory)
      ? parsed.inventory.filter(
          (item): item is InventoryItem =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.category === 'string' &&
            typeof item.quantity === 'number' &&
            Number.isFinite(item.quantity) &&
            item.quantity > 0
        )
      : base.inventory;

    const stats = computeCharacterStats(
      parsed.activeCharacter,
      safeCharProgress[parsed.activeCharacter],
      safeInventory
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

    const sanitizeStrArr = (val: unknown): string[] =>
      Array.isArray(val) ? val.filter((s): s is string => typeof s === 'string') : [];

    const incomingStats = parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : undefined;

    return {
      ...base,
      version: SAVE_VERSION,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : base.savedAt,
      activeCharacter: parsed.activeCharacter,
      currentMap: parsed.currentMap,
      playerX: safeX,
      playerY: safeY,
      playerHp: safeHp,
      playerEnergy: safeEnergy,
      chapter: safeChapter,
      flags:
        parsed.flags && typeof parsed.flags === 'object'
          ? { ...base.flags, ...parsed.flags }
          : base.flags,
      discoveredMaps: validDiscovered,
      collectedDocuments: sanitizeStrArr(parsed.collectedDocuments),
      openedChests: sanitizeStrArr(parsed.openedChests),
      solvedPuzzles: sanitizeStrArr(parsed.solvedPuzzles) as PuzzleId[],
      defeatedBosses: sanitizeStrArr(parsed.defeatedBosses),
      characterProgress: safeCharProgress,
      inventory: safeInventory,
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

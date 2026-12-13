import { CHARACTERS } from './characters';
import { TOTAL_MAPS } from './maps';
import { TOTAL_CHAPTERS } from './story';
import { parseSaveData, serializeSaveData, type MinimalStorage } from './rules';
import type { CharacterId, GameDifficulty, SaveGameData } from './types';

export const PLAYER_REGISTRY_STORAGE_KEY = 'stranger_things_upside_down_players_v1';
export const ACTIVE_PLAYER_STORAGE_KEY = 'stranger_things_upside_down_active_player_v1';
export const PLAYER_SAVES_STORAGE_KEY = 'stranger_things_upside_down_player_saves_v1';

export const PLAYER_NAME_MIN_LEN = 3;
export const PLAYER_NAME_MAX_LEN = 20;
const MAX_STORED_PLAYERS = 100;
const PLAYER_NAME_REGEX = /^[A-Za-zÀ-ÿ0-9 _-]+$/;

export type RankingSortMode = 'score' | 'survival' | 'progress';

export interface PlayerProfile {
  id: string;
  name: string;
  nameKey: string;
  createdAt: string;
  updatedAt: string;
  favoriteCharacter: CharacterId;
  bestScore: number;
  lastScore: number;
  highestChapter: number;
  highestLevel: number;
  mostMapsDiscovered: number;
  totalEnemiesDefeated: number;
  survivalBestWave: number;
  survivalBestScore: number;
  ngPlusCycle: number;
  difficulty: GameDifficulty;
  vecnaDefeated: boolean;
  elapsedSeconds: number;
}

export interface RankedPlayerEntry extends PlayerProfile {
  rank: number;
}

export interface NameValidationResult {
  valid: boolean;
  normalizedName: string;
  nameKey: string;
  error?: string;
}

function getSafeStorage(): MinimalStorage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function sanitizePlayerNameInput(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function normalizePlayerNameKey(raw: string): string {
  return sanitizePlayerNameInput(raw)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '_');
}

const USERNAME_KEY_REGEX = /^[a-z0-9_-]{3,20}$/;

export function validatePlayerName(
  raw: string,
  existingProfiles: ReadonlyArray<Pick<PlayerProfile, 'id' | 'nameKey'>>,
  excludePlayerId?: string
): NameValidationResult {
  const normalizedName = sanitizePlayerNameInput(raw);
  const nameKey = normalizePlayerNameKey(normalizedName);

  if (!normalizedName) {
    return {
      valid: false,
      normalizedName,
      nameKey,
      error: 'Digite seu nome de jogador para continuar.',
    };
  }
  if (normalizedName.length < PLAYER_NAME_MIN_LEN) {
    return {
      valid: false,
      normalizedName,
      nameKey,
      error: `O nome deve ter pelo menos ${PLAYER_NAME_MIN_LEN} caracteres.`,
    };
  }
  if (normalizedName.length > PLAYER_NAME_MAX_LEN) {
    return {
      valid: false,
      normalizedName,
      nameKey,
      error: `O nome deve ter no máximo ${PLAYER_NAME_MAX_LEN} caracteres.`,
    };
  }
  if (!PLAYER_NAME_REGEX.test(normalizedName) || !USERNAME_KEY_REGEX.test(nameKey)) {
    return {
      valid: false,
      normalizedName,
      nameKey,
      error: 'Use apenas letras, números, espaços, hífen (-) ou sublinhado (_).',
    };
  }

  const duplicate = existingProfiles.some(
    (profile) => profile.nameKey === nameKey && profile.id !== excludePlayerId
  );
  if (duplicate) {
    return {
      valid: false,
      normalizedName,
      nameKey,
      error: 'Este nome de jogador já está em uso. Escolha outro apelido único.',
    };
  }

  return { valid: true, normalizedName, nameKey };
}

function computeHighestPartyLevel(save?: SaveGameData | null): number {
  if (!save) return 1;
  let maxLv = 1;
  for (const progress of Object.values(save.characterProgress)) {
    if (progress && typeof progress.level === 'number' && progress.level > maxLv) {
      maxLv = progress.level;
    }
  }
  return maxLv;
}

function sanitizeStoredProfile(raw: unknown): PlayerProfile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Partial<PlayerProfile>;
  if (typeof obj.id !== 'string' || !obj.id.trim() || obj.id.length > 80) return null;
  if (typeof obj.name !== 'string') return null;
  const cleanName = sanitizePlayerNameInput(obj.name);
  if (cleanName.length < PLAYER_NAME_MIN_LEN || cleanName.length > PLAYER_NAME_MAX_LEN) return null;
  const nameKey = normalizePlayerNameKey(cleanName);
  const favChar: CharacterId =
    typeof obj.favoriteCharacter === 'string' && obj.favoriteCharacter in CHARACTERS
      ? (obj.favoriteCharacter as CharacterId)
      : 'eleven';
  const validDiff: GameDifficulty =
    obj.difficulty === 'historia' || obj.difficulty === 'normal' || obj.difficulty === 'pesadelo'
      ? obj.difficulty
      : 'normal';

  const safeNum = (val: unknown, min = 0, max = 9_999_999): number =>
    typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, Math.round(val))) : min;

  return {
    id: obj.id.trim(),
    name: cleanName,
    nameKey,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    favoriteCharacter: favChar,
    bestScore: safeNum(obj.bestScore),
    lastScore: safeNum(obj.lastScore),
    highestChapter: safeNum(obj.highestChapter, 1, TOTAL_CHAPTERS),
    highestLevel: safeNum(obj.highestLevel, 1, 30),
    mostMapsDiscovered: safeNum(obj.mostMapsDiscovered, 1, TOTAL_MAPS),
    totalEnemiesDefeated: safeNum(obj.totalEnemiesDefeated),
    survivalBestWave: safeNum(obj.survivalBestWave, 0, 999),
    survivalBestScore: safeNum(obj.survivalBestScore),
    ngPlusCycle: safeNum(obj.ngPlusCycle, 0, 10),
    difficulty: validDiff,
    vecnaDefeated: Boolean(obj.vecnaDefeated),
    elapsedSeconds: safeNum(obj.elapsedSeconds),
  };
}

export function loadPlayerRegistry(storage?: MinimalStorage | null): PlayerProfile[] {
  const store = storage !== undefined ? storage : getSafeStorage();
  if (!store) return [];
  try {
    const raw = store.getItem(PLAYER_REGISTRY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seenKeys = new Set<string>();
    const seenIds = new Set<string>();
    const out: PlayerProfile[] = [];
    for (const item of parsed.slice(0, MAX_STORED_PLAYERS)) {
      const clean = sanitizeStoredProfile(item);
      if (!clean) continue;
      if (seenKeys.has(clean.nameKey) || seenIds.has(clean.id)) continue;
      seenKeys.add(clean.nameKey);
      seenIds.add(clean.id);
      out.push(clean);
    }
    return out;
  } catch {
    return [];
  }
}

export function savePlayerRegistry(
  profiles: ReadonlyArray<PlayerProfile>,
  storage?: MinimalStorage | null
): boolean {
  const store = storage !== undefined ? storage : getSafeStorage();
  if (!store) return false;
  try {
    store.setItem(
      PLAYER_REGISTRY_STORAGE_KEY,
      JSON.stringify(profiles.slice(0, MAX_STORED_PLAYERS))
    );
    return true;
  } catch {
    return false;
  }
}

export function getActivePlayerId(storage?: MinimalStorage | null): string | null {
  const store = storage !== undefined ? storage : getSafeStorage();
  if (!store) return null;
  try {
    const val = store.getItem(ACTIVE_PLAYER_STORAGE_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function setActivePlayerId(
  playerId: string | null,
  storage?: MinimalStorage | null
): void {
  const store = storage !== undefined ? storage : getSafeStorage();
  if (!store) return;
  try {
    if (!playerId) {
      store.removeItem(ACTIVE_PLAYER_STORAGE_KEY);
    } else {
      store.setItem(ACTIVE_PLAYER_STORAGE_KEY, playerId);
    }
  } catch {
    // Ignore storage write errors
  }
}

function readPlayerSaveMap(storage?: MinimalStorage | null): Record<string, string> {
  const store = storage !== undefined ? storage : getSafeStorage();
  if (!store) return {};
  try {
    const raw = store.getItem(PLAYER_SAVES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof k === 'string' && typeof v === 'string' && k.length <= 80) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function savePlayerPersonalSave(
  playerId: string,
  save: SaveGameData,
  storage?: MinimalStorage | null
): boolean {
  const store = storage !== undefined ? storage : getSafeStorage();
  if (!store || !playerId) return false;
  try {
    const map = readPlayerSaveMap(store);
    map[playerId] = serializeSaveData(save);
    store.setItem(PLAYER_SAVES_STORAGE_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

export function getPlayerPersonalSave(
  playerId: string,
  storage?: MinimalStorage | null
): SaveGameData | null {
  const store = storage !== undefined ? storage : getSafeStorage();
  if (!store || !playerId) return null;
  const map = readPlayerSaveMap(store);
  const raw = map[playerId];
  if (!raw) return null;
  return parseSaveData(raw);
}

export function mergeSaveIntoProfile(
  profile: PlayerProfile,
  save: SaveGameData
): PlayerProfile {
  const saveBestScore = Math.max(save.stats.bestScore, save.stats.score);
  const highestLevel = Math.max(profile.highestLevel, computeHighestPartyLevel(save));
  const vecnaNow =
    profile.vecnaDefeated ||
    save.defeatedBosses.includes('vecna') ||
    Boolean(save.flags.vecna_defeated);

  return {
    ...profile,
    updatedAt: new Date().toISOString(),
    favoriteCharacter: save.activeCharacter,
    bestScore: Math.max(profile.bestScore, saveBestScore),
    lastScore: Math.max(0, Math.round(save.stats.score)),
    highestChapter: Math.max(profile.highestChapter, save.chapter),
    highestLevel,
    mostMapsDiscovered: Math.max(profile.mostMapsDiscovered, save.discoveredMaps.length),
    totalEnemiesDefeated: Math.max(profile.totalEnemiesDefeated, save.stats.enemiesDefeated),
    survivalBestWave: Math.max(profile.survivalBestWave, save.survivalBestWave || 0),
    survivalBestScore: Math.max(profile.survivalBestScore, save.survivalBestScore || 0),
    ngPlusCycle: Math.max(profile.ngPlusCycle, save.ngPlusCycle || 0),
    difficulty: save.difficulty || profile.difficulty || 'normal',
    vecnaDefeated: vecnaNow,
    elapsedSeconds: Math.max(profile.elapsedSeconds, Math.round(save.stats.elapsedSeconds)),
  };
}

function generatePlayerId(nameKey: string): string {
  const slug = nameKey.replace(/[^a-z0-9]/g, '').slice(0, 12) || 'player';
  const rand = Math.random().toString(36).slice(2, 8);
  return `pl_${slug}_${Date.now().toString(36)}_${rand}`;
}

export function registerNewPlayer(
  rawName: string,
  initialSave?: SaveGameData | null,
  storage?: MinimalStorage | null
): { ok: true; profile: PlayerProfile; profiles: PlayerProfile[] } | { ok: false; error: string } {
  const existing = loadPlayerRegistry(storage);
  const validation = validatePlayerName(rawName, existing);
  if (!validation.valid) {
    return { ok: false, error: validation.error || 'Nome de jogador inválido.' };
  }

  const now = new Date().toISOString();
  let profile: PlayerProfile = {
    id: generatePlayerId(validation.nameKey),
    name: validation.normalizedName,
    nameKey: validation.nameKey,
    createdAt: now,
    updatedAt: now,
    favoriteCharacter: initialSave?.activeCharacter || 'eleven',
    bestScore: 0,
    lastScore: 0,
    highestChapter: 1,
    highestLevel: 1,
    mostMapsDiscovered: 1,
    totalEnemiesDefeated: 0,
    survivalBestWave: 0,
    survivalBestScore: 0,
    ngPlusCycle: 0,
    difficulty: initialSave?.difficulty || 'normal',
    vecnaDefeated: false,
    elapsedSeconds: 0,
  };

  if (initialSave) {
    profile = mergeSaveIntoProfile(profile, initialSave);
  }

  const nextProfiles = [...existing, profile];
  savePlayerRegistry(nextProfiles, storage);
  setActivePlayerId(profile.id, storage);
  if (initialSave) {
    savePlayerPersonalSave(
      profile.id,
      { ...initialSave, playerId: profile.id, playerName: profile.name },
      storage
    );
  }
  return { ok: true, profile, profiles: nextProfiles };
}

export function renamePlayerProfile(
  playerId: string,
  newRawName: string,
  storage?: MinimalStorage | null
): { ok: true; profile: PlayerProfile; profiles: PlayerProfile[] } | { ok: false; error: string } {
  const existing = loadPlayerRegistry(storage);
  const target = existing.find((p) => p.id === playerId);
  if (!target) {
    return { ok: false, error: 'Perfil do jogador não encontrado.' };
  }
  const validation = validatePlayerName(newRawName, existing, playerId);
  if (!validation.valid) {
    return { ok: false, error: validation.error || 'Nome de jogador inválido.' };
  }

  const updated: PlayerProfile = {
    ...target,
    name: validation.normalizedName,
    nameKey: validation.nameKey,
    updatedAt: new Date().toISOString(),
  };
  const nextProfiles = existing.map((p) => (p.id === playerId ? updated : p));
  savePlayerRegistry(nextProfiles, storage);
  return { ok: true, profile: updated, profiles: nextProfiles };
}

export function syncPlayerProfileFromSave(
  save: SaveGameData,
  storage?: MinimalStorage | null
): PlayerProfile[] {
  const profiles = loadPlayerRegistry(storage);
  const targetId = save.playerId || getActivePlayerId(storage);
  let idx = targetId ? profiles.findIndex((p) => p.id === targetId) : -1;
  if (idx === -1 && save.playerName) {
    const key = normalizePlayerNameKey(save.playerName);
    idx = profiles.findIndex((p) => p.nameKey === key);
  }
  if (idx === -1) return profiles;

  const updated = mergeSaveIntoProfile(profiles[idx], save);
  const nextProfiles = profiles.map((p, i) => (i === idx ? updated : p));
  savePlayerRegistry(nextProfiles, storage);
  savePlayerPersonalSave(
    updated.id,
    { ...save, playerId: updated.id, playerName: updated.name },
    storage
  );
  return nextProfiles;
}

export interface StartupPlayerResolution {
  profiles: PlayerProfile[];
  activeProfile: PlayerProfile | null;
  needsIdentification: boolean;
  isReturningUnnamedPlayer: boolean;
}

/**
 * Resolves the active player identity on startup:
 * - Returning players who already had a saved campaign without a player name MUST be prompted.
 * - New players with no profile MUST be prompted.
 * - Players who already filled in a unique name resume seamlessly.
 */
export function resolveStartupPlayerState(
  storedSave: SaveGameData | null,
  storage?: MinimalStorage | null
): StartupPlayerResolution {
  let profiles = loadPlayerRegistry(storage);
  const activeId = getActivePlayerId(storage);

  // 1. Existing save explicitly has no playerName -> returning player who hasn't identified yet
  if (storedSave && (!storedSave.playerName || !storedSave.playerName.trim())) {
    return {
      profiles,
      activeProfile: null,
      needsIdentification: true,
      isReturningUnnamedPlayer: true,
    };
  }

  // 2. Existing save has playerId/playerName -> match or rehydrate profile
  if (storedSave && storedSave.playerName) {
    const nameKey = normalizePlayerNameKey(storedSave.playerName);
    let matched =
      (storedSave.playerId ? profiles.find((p) => p.id === storedSave.playerId) : undefined) ||
      profiles.find((p) => p.nameKey === nameKey) ||
      null;

    if (!matched) {
      const reg = registerNewPlayer(storedSave.playerName, storedSave, storage);
      if (reg.ok) {
        return {
          profiles: reg.profiles,
          activeProfile: reg.profile,
          needsIdentification: false,
          isReturningUnnamedPlayer: false,
        };
      }
      return {
        profiles,
        activeProfile: null,
        needsIdentification: true,
        isReturningUnnamedPlayer: true,
      };
    }

    const updated = mergeSaveIntoProfile(matched, storedSave);
    profiles = profiles.map((p) => (p.id === updated.id ? updated : p));
    savePlayerRegistry(profiles, storage);
    setActivePlayerId(updated.id, storage);
    return {
      profiles,
      activeProfile: updated,
      needsIdentification: false,
      isReturningUnnamedPlayer: false,
    };
  }

  // 3. No stored save, check if an active player profile is already registered
  if (activeId) {
    const found = profiles.find((p) => p.id === activeId) || null;
    if (found) {
      return {
        profiles,
        activeProfile: found,
        needsIdentification: false,
        isReturningUnnamedPlayer: false,
      };
    }
  }

  // 4. Brand-new player without any profile
  return {
    profiles,
    activeProfile: null,
    needsIdentification: true,
    isReturningUnnamedPlayer: false,
  };
}

export function buildRankingBoard(
  profiles: ReadonlyArray<PlayerProfile>,
  mode: RankingSortMode = 'score'
): RankedPlayerEntry[] {
  const sorted = [...profiles].sort((a, b) => {
    if (mode === 'survival') {
      if (b.survivalBestWave !== a.survivalBestWave) return b.survivalBestWave - a.survivalBestWave;
      if (b.survivalBestScore !== a.survivalBestScore) return b.survivalBestScore - a.survivalBestScore;
      if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    } else if (mode === 'progress') {
      const scoreA =
        (a.vecnaDefeated ? 10000 : 0) +
        a.ngPlusCycle * 4000 +
        a.highestChapter * 500 +
        a.highestLevel * 100 +
        a.mostMapsDiscovered * 40;
      const scoreB =
        (b.vecnaDefeated ? 10000 : 0) +
        b.ngPlusCycle * 4000 +
        b.highestChapter * 500 +
        b.highestLevel * 100 +
        b.mostMapsDiscovered * 40;
      if (scoreB !== scoreA) return scoreB - scoreA;
      if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    } else {
      if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
      if (b.survivalBestWave !== a.survivalBestWave) return b.survivalBestWave - a.survivalBestWave;
      if (b.highestChapter !== a.highestChapter) return b.highestChapter - a.highestChapter;
      if (b.highestLevel !== a.highestLevel) return b.highestLevel - a.highestLevel;
      if (b.totalEnemiesDefeated !== a.totalEnemiesDefeated) {
        return b.totalEnemiesDefeated - a.totalEnemiesDefeated;
      }
    }
    return a.name.localeCompare(b.name, 'pt-BR');
  });

  return sorted.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export function getPlayerRankPosition(
  profiles: ReadonlyArray<PlayerProfile>,
  playerId: string | null | undefined,
  mode: RankingSortMode = 'score'
): number | null {
  if (!playerId) return null;
  const board = buildRankingBoard(profiles, mode);
  const found = board.find((entry) => entry.id === playerId);
  return found ? found.rank : null;
}

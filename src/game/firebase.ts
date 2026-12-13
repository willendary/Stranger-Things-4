import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { CHARACTERS } from './characters';
import {
  mergeSaveIntoProfile,
  normalizePlayerNameKey,
  type PlayerProfile,
  sanitizePlayerNameInput,
  validatePlayerName,
} from './playerProfile';
import type { CharacterId, GameDifficulty, SaveGameData } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

export async function signInWithGoogle(): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { ok: true, user: result.user };
  } catch (error: unknown) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { ok: false, error: 'Login cancelado antes de concluir.' };
    }
    if (code === 'auth/popup-blocked') {
      return {
        ok: false,
        error: 'O navegador bloqueou a janela de login do Google. Permita pop-ups e tente novamente.',
      };
    }
    if (code === 'auth/network-request-failed') {
      return { ok: false, error: 'Sem conexão com a internet para conectar ao Ranking Global.' };
    }
    return {
      ok: false,
      error: 'Não foi possível concluir o login com o Google. Tente novamente.',
    };
  }
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

function clampInt(val: unknown, min: number, max: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : min;
  return Math.max(min, Math.min(max, n));
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function docToPlayerProfile(id: string, data: Record<string, unknown>): PlayerProfile | null {
  if (typeof data.name !== 'string') return null;
  const cleanName = sanitizePlayerNameInput(data.name);
  if (cleanName.length < 3 || cleanName.length > 20) return null;
  const nameKey =
    typeof data.nameKey === 'string' && data.nameKey.length >= 3
      ? data.nameKey
      : normalizePlayerNameKey(cleanName);
  const favChar: CharacterId =
    typeof data.favoriteCharacter === 'string' && data.favoriteCharacter in CHARACTERS
      ? (data.favoriteCharacter as CharacterId)
      : 'eleven';
  const diff: GameDifficulty =
    data.difficulty === 'historia' || data.difficulty === 'normal' || data.difficulty === 'pesadelo'
      ? data.difficulty
      : 'normal';

  return {
    id,
    name: cleanName,
    nameKey,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    favoriteCharacter: favChar,
    bestScore: clampInt(data.bestScore, 0, 9999999),
    lastScore: clampInt(data.lastScore, 0, 9999999),
    highestChapter: clampInt(data.highestChapter, 1, 7),
    highestLevel: clampInt(data.highestLevel, 1, 30),
    mostMapsDiscovered: clampInt(data.mostMapsDiscovered, 1, 20),
    totalEnemiesDefeated: clampInt(data.totalEnemiesDefeated, 0, 9999999),
    survivalBestWave: clampInt(data.survivalBestWave, 0, 999),
    survivalBestScore: clampInt(data.survivalBestScore, 0, 9999999),
    ngPlusCycle: clampInt(data.ngPlusCycle, 0, 10),
    difficulty: diff,
    vecnaDefeated: Boolean(data.vecnaDefeated),
    elapsedSeconds: clampInt(data.elapsedSeconds, 0, 99999999),
  };
}

export async function fetchGlobalRankingBoard(maxResults = 100): Promise<PlayerProfile[]> {
  const path = 'rankings';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(maxResults));
    const snap = await getDocs(q);
    const profiles: PlayerProfile[] = [];
    snap.forEach((docSnap) => {
      const converted = docToPlayerProfile(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (converted) profiles.push(converted);
    });
    return profiles;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyGlobalProfile(uid: string): Promise<PlayerProfile | null> {
  const path = `rankings/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'rankings', uid));
    if (!snap.exists()) return null;
    return docToPlayerProfile(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkGlobalUsernameAvailability(
  rawName: string,
  excludeUid?: string
): Promise<{
  available: boolean;
  normalizedName: string;
  nameKey: string;
  error?: string;
}> {
  const validation = validatePlayerName(rawName, []);
  if (!validation.valid) {
    return {
      available: false,
      normalizedName: validation.normalizedName,
      nameKey: validation.nameKey,
      error: validation.error,
    };
  }

  const path = `usernames/${validation.nameKey}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', validation.nameKey));
    if (snap.exists()) {
      const data = snap.data() as { uid?: string };
      if (!excludeUid || data.uid !== excludeUid) {
        return {
          available: false,
          normalizedName: validation.normalizedName,
          nameKey: validation.nameKey,
          error: 'Este nome de jogador já está em uso no Ranking Global. Escolha outro apelido único.',
        };
      }
    }
    return {
      available: true,
      normalizedName: validation.normalizedName,
      nameKey: validation.nameKey,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function buildSanitizedStatsFields(profile: PlayerProfile) {
  return {
    favoriteCharacter: profile.favoriteCharacter,
    bestScore: clampInt(profile.bestScore, 0, 9999999),
    lastScore: clampInt(profile.lastScore, 0, 9999999),
    highestChapter: clampInt(profile.highestChapter, 1, 7),
    highestLevel: clampInt(profile.highestLevel, 1, 30),
    mostMapsDiscovered: clampInt(profile.mostMapsDiscovered, 1, 20),
    totalEnemiesDefeated: clampInt(profile.totalEnemiesDefeated, 0, 9999999),
    survivalBestWave: clampInt(profile.survivalBestWave, 0, 999),
    survivalBestScore: clampInt(profile.survivalBestScore, 0, 9999999),
    ngPlusCycle: clampInt(profile.ngPlusCycle, 0, 10),
    difficulty: profile.difficulty,
    vecnaDefeated: Boolean(profile.vecnaDefeated),
    elapsedSeconds: clampInt(profile.elapsedSeconds, 0, 99999999),
  };
}

export async function claimGlobalPlayerProfile(
  uid: string,
  rawName: string,
  initialSave?: SaveGameData | null
): Promise<{ ok: true; profile: PlayerProfile } | { ok: false; error: string }> {
  const check = await checkGlobalUsernameAvailability(rawName, uid);
  if (!check.available) {
    return { ok: false, error: check.error || 'Nome de jogador indisponível.' };
  }

  const now = new Date().toISOString();
  let draft: PlayerProfile = {
    id: uid,
    name: check.normalizedName,
    nameKey: check.nameKey,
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
    draft = mergeSaveIntoProfile(draft, initialSave);
  }

  const statsPayload = buildSanitizedStatsFields(draft);
  const path = `rankings/${uid}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'usernames', check.nameKey), {
      uid,
      displayName: check.normalizedName,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'rankings', uid), {
      uid,
      name: check.normalizedName,
      nameKey: check.nameKey,
      ...statsPayload,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, profile: draft };
  } catch (error) {
    // Re-check if a concurrent player claimed the same username during the commit
    try {
      const raceCheck = await getDoc(doc(db, 'usernames', check.nameKey));
      if (raceCheck.exists() && (raceCheck.data() as { uid?: string }).uid !== uid) {
        return {
          ok: false,
          error: 'Outro jogador acabou de registrar este nome. Escolha outro apelido único.',
        };
      }
    } catch {
      // Fall through to structured error handler
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function renameGlobalPlayerProfile(
  uid: string,
  currentProfile: PlayerProfile,
  newRawName: string
): Promise<{ ok: true; profile: PlayerProfile } | { ok: false; error: string }> {
  const check = await checkGlobalUsernameAvailability(newRawName, uid);
  if (!check.available) {
    return { ok: false, error: check.error || 'Nome indisponível.' };
  }

  const updatedProfile: PlayerProfile = {
    ...currentProfile,
    name: check.normalizedName,
    nameKey: check.nameKey,
    updatedAt: new Date().toISOString(),
  };

  if (check.nameKey === currentProfile.nameKey) {
    if (check.normalizedName === currentProfile.name) {
      return { ok: true, profile: currentProfile };
    }
    const path = `rankings/${uid}`;
    try {
      await updateDoc(doc(db, 'rankings', uid), {
        name: check.normalizedName,
        updatedAt: serverTimestamp(),
      });
      return { ok: true, profile: updatedProfile };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const path = `rankings/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'usernames', currentProfile.nameKey));
    batch.set(doc(db, 'usernames', check.nameKey), {
      uid,
      displayName: check.normalizedName,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'rankings', uid), {
      name: check.normalizedName,
      nameKey: check.nameKey,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, profile: updatedProfile };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function hasRankingStatsChanged(prev: PlayerProfile, next: PlayerProfile): boolean {
  return (
    prev.favoriteCharacter !== next.favoriteCharacter ||
    prev.bestScore !== next.bestScore ||
    prev.lastScore !== next.lastScore ||
    prev.highestChapter !== next.highestChapter ||
    prev.highestLevel !== next.highestLevel ||
    prev.mostMapsDiscovered !== next.mostMapsDiscovered ||
    prev.totalEnemiesDefeated !== next.totalEnemiesDefeated ||
    prev.survivalBestWave !== next.survivalBestWave ||
    prev.survivalBestScore !== next.survivalBestScore ||
    prev.ngPlusCycle !== next.ngPlusCycle ||
    prev.difficulty !== next.difficulty ||
    prev.vecnaDefeated !== next.vecnaDefeated ||
    Math.abs(prev.elapsedSeconds - next.elapsedSeconds) >= 30
  );
}

export async function syncGlobalRankingFromSave(
  uid: string,
  currentProfile: PlayerProfile,
  save: SaveGameData
): Promise<PlayerProfile> {
  const merged = mergeSaveIntoProfile(currentProfile, save);
  if (!hasRankingStatsChanged(currentProfile, merged)) {
    return currentProfile;
  }

  const path = `rankings/${uid}`;
  try {
    await updateDoc(doc(db, 'rankings', uid), {
      ...buildSanitizedStatsFields(merged),
      updatedAt: serverTimestamp(),
    });
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export type ReducedMotionMode = 'system' | 'on' | 'off';

export type DialogueSpeed = 'normal' | 'fast' | 'instant';

export type SoundCueTone = 'info' | 'warning' | 'danger' | 'success';

export type SoundCueEvent =
  | 'clock_chime'
  | 'telegraph'
  | 'player_hurt'
  | 'portal'
  | 'checkpoint'
  | 'level_up'
  | 'boss_phase'
  | 'curse'
  | 'puzzle_ok'
  | 'victory'
  | 'heal'
  | 'item_pickup';

export interface VisualSoundCue {
  id: number;
  label: string;
  tone: SoundCueTone;
}

export interface UserPreferences {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  reducedMotion: ReducedMotionMode;
  largeText: boolean;
  visualCues: boolean;
  dialogueSpeed: DialogueSpeed;
  /** Accessibility: dampen lightning/hit flashes and ambient particle flashes. */
  reduceFlashing: boolean;
}

export const PREFERENCES_STORAGE_KEY = 'stranger_things_upside_down_prefs_v1';

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  musicVolume: 0.75,
  sfxVolume: 0.85,
  muted: false,
  reducedMotion: 'system',
  largeText: false,
  visualCues: true,
  dialogueSpeed: 'normal',
  reduceFlashing: false,
};

export function clampUnitVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

export function normalizeReducedMotionMode(value: unknown): ReducedMotionMode {
  if (value === 'on' || value === 'off' || value === 'system') {
    return value;
  }
  return DEFAULT_USER_PREFERENCES.reducedMotion;
}

export function normalizeDialogueSpeed(value: unknown): DialogueSpeed {
  if (value === 'normal' || value === 'fast' || value === 'instant') {
    return value;
  }
  return DEFAULT_USER_PREFERENCES.dialogueSpeed;
}

export function getDialogueCharsPerSecond(
  speed: DialogueSpeed,
  reducedMotion: boolean
): number {
  if (reducedMotion || speed === 'instant') {
    return Number.POSITIVE_INFINITY;
  }
  return speed === 'fast' ? 110 : 52;
}

export function getDialogueSpeedLabel(speed: DialogueSpeed): string {
  if (speed === 'fast') return 'Rápida';
  if (speed === 'instant') return 'Instantânea';
  return 'Normal';
}

export function normalizeUserPreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_USER_PREFERENCES };
  }
  const obj = raw as Record<string, unknown>;
  return {
    musicVolume: clampUnitVolume(obj.musicVolume, DEFAULT_USER_PREFERENCES.musicVolume),
    sfxVolume: clampUnitVolume(obj.sfxVolume, DEFAULT_USER_PREFERENCES.sfxVolume),
    muted: typeof obj.muted === 'boolean' ? obj.muted : DEFAULT_USER_PREFERENCES.muted,
    reducedMotion: normalizeReducedMotionMode(obj.reducedMotion),
    largeText:
      typeof obj.largeText === 'boolean' ? obj.largeText : DEFAULT_USER_PREFERENCES.largeText,
    visualCues:
      typeof obj.visualCues === 'boolean' ? obj.visualCues : DEFAULT_USER_PREFERENCES.visualCues,
    dialogueSpeed: normalizeDialogueSpeed(obj.dialogueSpeed),
    reduceFlashing:
      typeof obj.reduceFlashing === 'boolean'
        ? obj.reduceFlashing
        : DEFAULT_USER_PREFERENCES.reduceFlashing,
  };
}

export function resolveReducedMotion(
  mode: ReducedMotionMode,
  systemPrefersReduced: boolean
): boolean {
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return Boolean(systemPrefersReduced);
}

export function getSystemPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getBrowserLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadUserPreferences(
  storage?: Pick<Storage, 'getItem'> | null
): UserPreferences {
  const store = storage !== undefined ? storage : getBrowserLocalStorage();
  if (!store) return { ...DEFAULT_USER_PREFERENCES };
  try {
    const raw = store.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_PREFERENCES };
    return normalizeUserPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_USER_PREFERENCES };
  }
}

export function saveUserPreferences(
  prefs: UserPreferences,
  storage?: Pick<Storage, 'setItem'> | null
): boolean {
  const store = storage !== undefined ? storage : getBrowserLocalStorage();
  if (!store) return false;
  try {
    store.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(normalizeUserPreferences(prefs)));
    return true;
  } catch {
    return false;
  }
}

const SOUND_CUE_DESCRIPTIONS: Record<SoundCueEvent, { label: string; tone: SoundCueTone }> = {
  clock_chime: { label: 'Badalada do Relógio Creel', tone: 'danger' },
  telegraph: { label: 'Ataque inimigo iminente', tone: 'warning' },
  player_hurt: { label: 'Impacto sofrido', tone: 'danger' },
  portal: { label: 'Travessia dimensional', tone: 'info' },
  checkpoint: { label: 'Checkpoint salvo', tone: 'success' },
  level_up: { label: 'Nível aumentado', tone: 'success' },
  boss_phase: { label: 'Nova fase do chefe', tone: 'danger' },
  curse: { label: 'Maldição psíquica ativa', tone: 'warning' },
  puzzle_ok: { label: 'Mecanismo destravado', tone: 'success' },
  victory: { label: 'Fenda dimensional selada', tone: 'success' },
  heal: { label: 'Saúde restaurada', tone: 'success' },
  item_pickup: { label: 'Item obtido', tone: 'info' },
};

export function describeSoundCue(event: SoundCueEvent): { label: string; tone: SoundCueTone } {
  return SOUND_CUE_DESCRIPTIONS[event];
}

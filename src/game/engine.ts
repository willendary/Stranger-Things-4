import { synthAudio } from './audio';
import { CHARACTERS } from './characters';
import { GAME_MAPS } from './maps';
import { onHdTexturesChange } from './hdAssets';
import {
  clearArtCaches,
  drawBakedSceneryProp,
  drawCharacterSprite,
  drawEnemySprite,
  drawInteractableProp,
  drawSeamlessWorldTextureTile,
  getBiomeTileCanvas,
} from './pixelArt';
import {
  addItemToInventory,
  applyPartyXpGain,
  calculateDamage,
  canAcquireAttackToken,
  computeCharacterStats,
  computeProjectileMaxLife,
  computeVecnaLightningTargets,
  resolveAutoAimAngle,
  resolveCircleTileMovement,
  selectBestQuickHealItem,
  writeStoredSaveSafely,
} from './rules';
import {
  computeEnemyMaterialDrop,
  computeInvestigationBonuses,
  countReadyRpgNotifications,
  getDifficultyMultipliers,
} from './rpgSystems';
import {
  computeCampaignChapter,
  computeObjectiveGuidance,
  DIALOGUES,
  ITEM_CATALOG,
  LORE_DOCUMENTS,
} from './story';
import type { SoundCueEvent } from './preferences';
import {
  BIOME_PALETTES,
  computeEffectiveCanvasDimensions,
  type GraphicsQuality,
  GRAPHICS_QUALITY_PRESETS,
  isWithinCameraViewport,
  loadGraphicsQualityPreference,
  shouldKeepGameLoopAlive,
} from './visualBible';
import type {
  CharacterId,
  Direction,
  EnemyKind,
  EnemyRuntime,
  FloatingText,
  GameDifficulty,
  GameMapDefinition,
  HazardZone,
  MapId,
  MapInteractable,
  MapPortal,
  Particle,
  PlayerRuntime,
  ProjectileRuntime,
  PuzzleId,
  RunSummarySnapshot,
  SaveGameData,
} from './types';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  ghostHp: number;
  energy: number;
  maxEnergy: number;
  characterId: CharacterId;
  level: number;
  xp: number;
  xpToNext: number;
  skillPoints: number;
  specialCooldown: number;
  specialMaxCooldown: number;
  specialEnergyCost: number;
  dodgeCooldown: number;
  mapId: MapId;
  mapName: string;
  mapSubtitle: string;
  chapter: number;
  objectiveText: string;
  objectiveRouteHint: string | null;
  objectiveTargetMap: MapId;
  interactPrompt: string | null;
  quickHealItem: { id: string; name: string; quantity: number } | null;
  activeBoss: { name: string; hp: number; maxHp: number; phase: number; shielded?: boolean } | null;
  curseActive: boolean;
  shieldActive: boolean;
  speedBuffActive: boolean;
  score: number;
  difficulty: GameDifficulty;
  ngPlusCycle: number;
  survival: {
    active: boolean;
    wave: number;
    enemiesRemaining: number;
    score: number;
  } | null;
  rpgBadges: {
    readySideQuests: number;
    readyInvestigations: number;
    readyContracts: number;
  };
  minimap: {
    width: number;
    height: number;
    terrainUrl: string | null;
    playerTx: number;
    playerTy: number;
    enemies: Array<{ tx: number; ty: number; isBoss: boolean }>;
    portals: Array<{ tx: number; ty: number }>;
    interactables: Array<{ tx: number; ty: number; kind: string }>;
    objectiveTarget: { tx: number; ty: number } | null;
  };
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onOpenDialogue: (dialogueId: string) => void;
  onOpenPuzzle: (puzzleId: PuzzleId) => void;
  onOpenDocument: (docId: string) => void;
  onNotice: (message: string, tone?: 'info' | 'warning' | 'success') => void;
  onSoundCue?: (event: SoundCueEvent) => void;
  onSaveChanged: (save: SaveGameData) => void;
  onGameOver: (summary: RunSummarySnapshot) => void;
  onPauseRequest: () => void;
}

const PARTICLE_POOL_SIZE = 260;
const MAX_FLOATING_TEXTS = 36;

export class StrangerThingsEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private worldTime = 0;
  private hudThrottle = 0;
  private running = false;
  private paused = false;
  private titleOnlyMode = true;

  private save: SaveGameData;
  private map: GameMapDefinition;
  private player: PlayerRuntime;
  private enemies: EnemyRuntime[] = [];
  private projectiles: ProjectileRuntime[] = [];
  private hazards: HazardZone[] = [];
  private floatingTexts: FloatingText[] = [];
  private particles: Particle[] = [];
  private particleCursor = 0;
  private nextEntityId = 1;

  // Camera & Juice
  private camX = 0;
  private camY = 0;
  private trauma = 0;
  private hitstopTimer = 0;
  private lightningAlpha = 0;
  private lightningCooldown = 5;
  private mapFadeAlpha = 0;
  private defeatBeatTimer = 0;
  private pendingDefeat = false;

  // Unified Input State
  private keysHeld = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private attackBuffer = 0;
  private dodgeBuffer = 0;
  private specialBuffer = 0;
  private interactBuffer = 0;
  // Gamepad (standard mapping) state, polled each frame in loop()
  private gamepadMoveX = 0;
  private gamepadMoveY = 0;
  private gamepadAimActive = false;
  private gamepadConnected = false;
  private gamepadPrevButtons: boolean[] = [];
  private meleeSwingArc: { angle: number; timer: number; maxTimer: number; color: string; radius: number } | null = null;

  // Viewport sizing & cached glow/terrain sprites
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;
  private resizeObserver: ResizeObserver | null = null;
  private glowSpriteCache = new Map<string, HTMLCanvasElement>();
  private mapTerrainCanvas: HTMLCanvasElement | null = null;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private vignetteCanvas: HTMLCanvasElement | null = null;
  private terrainBakedForMapId: MapId | null = null;
  private minimapTerrainUrl: string | null = null;
  private cachedObjectiveGuidance: ReturnType<typeof computeObjectiveGuidance> | null = null;
  private graphicsQuality: GraphicsQuality = loadGraphicsQualityPreference();
  private reducedMotion = false;
  private reduceFlashing = false;
  private lastTelegraphCueAt = 0;
  private needsPausedRender = false;
  private storageWarned = false;
  private vecnaShieldHintShown = false;
  private lastPointerAimTime = -10;
  private unsubscribeHdTextures: (() => void) | null = null;
  private survivalActive = false;
  private survivalWave = 0;
  private survivalScore = 0;

  constructor(canvas: HTMLCanvasElement, initialSave: SaveGameData, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d')!;
    this.callbacks = callbacks;
    this.save = initialSave;
    this.map = GAME_MAPS[initialSave.currentMap];

    // Pre-allocate zero-GC particle ring buffer
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 2,
        color: '#ffffff',
        alpha: 1,
        life: 0,
        maxLife: 1,
        gravity: 0,
        additive: false,
      });
    }

    this.player = this.createPlayerFromSave(initialSave);
    this.handleResize();
    this.loadMap(initialSave.currentMap, initialSave.playerX, initialSave.playerY, false);
    this.attachListeners();
    this.unsubscribeHdTextures = onHdTexturesChange(() => {
      clearArtCaches();
      this.terrainBakedForMapId = null;
      this.needsPausedRender = true;
      this.scheduleNextFrame();
    });
  }

  private getGlowSprite(color: string): HTMLCanvasElement {
    const existing = this.glowSpriteCache.get(color);
    if (existing) return existing;
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const gctx = c.getContext('2d')!;
    const g = gctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    if (color === 'cutout') {
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      g.addColorStop(0, color + '58');
      g.addColorStop(0.5, color + '24');
      g.addColorStop(1, color + '00');
    }
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, size, size);
    this.glowSpriteCache.set(color, c);
    return c;
  }

  private createPlayerFromSave(save: SaveGameData): PlayerRuntime {
    const stats = computeCharacterStats(
      save.activeCharacter,
      save.characterProgress[save.activeCharacter],
      save.inventory,
      save.solvedInvestigations
    );
    const hp = Math.min(stats.maxHp, Math.max(1, save.playerHp || stats.maxHp));
    const energy = Math.min(stats.maxEnergy, save.playerEnergy || stats.maxEnergy);
    return {
      x: save.playerX,
      y: save.playerY,
      vx: 0,
      vy: 0,
      facing: 'down',
      aimAngle: Math.PI / 2,
      hp,
      maxHp: stats.maxHp,
      ghostHp: hp,
      energy,
      maxEnergy: stats.maxEnergy,
      walkPhase: 0,
      attackTimer: 0,
      attackDuration: 0.18,
      attackCooldownTimer: 0,
      specialCooldownTimer: 0,
      dodgeTimer: 0,
      dodgeCooldownTimer: 0,
      dodgeDirX: 0,
      dodgeDirY: 1,
      invulnTimer: 0.4,
      hitFlashTimer: 0,
      buffSpeedTimer: 0,
      shieldTimer: 0,
      scaleX: 1,
      scaleY: 1,
      curseSlowTimer: 0,
    };
  }

  private attachListeners(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    window.addEventListener('gamepadconnected', this.onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  public destroy(): void {
    this.stop();
    this.clearInputs();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    window.removeEventListener('gamepadconnected', this.onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.unsubscribeHdTextures?.();
    this.unsubscribeHdTextures = null;

    // Release offscreen canvas backing stores cleanly
    for (const c of [this.mapTerrainCanvas, this.minimapCanvas, this.vignetteCanvas, this.lightCanvas]) {
      if (c) {
        c.width = 0;
        c.height = 0;
      }
    }
    for (const sprite of this.glowSpriteCache.values()) {
      sprite.width = 0;
      sprite.height = 0;
    }
    this.glowSpriteCache.clear();
    this.mapTerrainCanvas = null;
    this.minimapCanvas = null;
    this.vignetteCanvas = null;
    this.terrainBakedForMapId = null;
    this.minimapTerrainUrl = null;
  }

  private handleResize(): void {
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
    const div = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].lightmapScaleDivisor;
    const dims = computeEffectiveCanvasDimensions(rect.width, rect.height, div);

    this.viewW = dims.viewW;
    this.viewH = dims.viewH;
    // Keep 1x pixel buffer so pixel-art stays razor-sharp with 4x lower mobile fill-rate
    this.dpr = 1;

    let sizeChanged = false;
    if (this.canvas.width !== this.viewW || this.canvas.height !== this.viewH) {
      sizeChanged = true;
      this.canvas.width = this.viewW;
      this.canvas.height = this.viewH;
      if (this.vignetteCanvas) {
        this.vignetteCanvas.width = 0;
        this.vignetteCanvas.height = 0;
        this.vignetteCanvas = null;
      }
    }

    // Resolution-scaled lightmap tuned by graphics quality preset
    if (this.lightCanvas.width !== dims.lightW || this.lightCanvas.height !== dims.lightH) {
      this.lightCanvas.width = dims.lightW;
      this.lightCanvas.height = dims.lightH;
    }

    // Re-center camera immediately on orientation change or mobile viewport resize
    if (sizeChanged && this.player && this.map) {
      this.camX = this.player.x - this.viewW / 2;
      this.camY = this.player.y - this.viewH / 2;
      this.clampCamera();
    }

    this.needsPausedRender = true;
    this.scheduleNextFrame();
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    if (this.graphicsQuality === quality) return;
    this.graphicsQuality = quality;
    const cap = GRAPHICS_QUALITY_PRESETS[quality].maxActiveParticles;
    for (let i = cap; i < PARTICLE_POOL_SIZE; i++) {
      this.particles[i].active = false;
    }
    this.handleResize();
    this.needsPausedRender = true;
    this.scheduleNextFrame();
  }

  public setReducedMotion(enabled: boolean): void {
    if (this.reducedMotion === enabled) return;
    this.reducedMotion = enabled;
    if (enabled) {
      this.trauma = 0;
      this.lightningAlpha = 0;
    }
    this.needsPausedRender = true;
    this.scheduleNextFrame();
  }

  public setReduceFlashing(enabled: boolean): void {
    if (this.reduceFlashing === enabled) return;
    this.reduceFlashing = enabled;
    if (enabled) {
      this.lightningAlpha = Math.min(this.lightningAlpha, 0.1);
      this.player.hitFlashTimer = 0;
      for (const e of this.enemies) e.hitFlashTimer = 0;
    }
    this.needsPausedRender = true;
    this.scheduleNextFrame();
  }

  private shouldKeepLoopAlive(): boolean {
    // Keep polling (without simulating) while paused so a gamepad Start
    // press can resume; the loop still halts when no gamepad is connected.
    if (this.running && this.paused && !this.titleOnlyMode && this.gamepadConnected) {
      return typeof document === 'undefined' || !document.hidden;
    }
    return shouldKeepGameLoopAlive({
      running: this.running,
      documentHidden: typeof document !== 'undefined' && document.hidden,
      titleOnlyMode: this.titleOnlyMode,
      paused: this.paused,
      needsPausedRender: this.needsPausedRender,
    });
  }

  private scheduleNextFrame(resetClock = false): void {
    if (!this.shouldKeepLoopAlive()) return;
    if (resetClock) {
      this.lastTimestamp = performance.now();
    }
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public start(titleOnly = false): void {
    this.titleOnlyMode = titleOnly;
    this.running = true;
    this.paused = false;
    this.needsPausedRender = true;
    if (!titleOnly) {
      this.ensureMapTerrainBaked();
      this.emitHud();
    } else {
      synthAudio.setPaused(true);
    }
    this.scheduleNextFrame(true);
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setTitleMode(titleOnly: boolean): void {
    const wasTitleOnly = this.titleOnlyMode;
    this.titleOnlyMode = titleOnly;
    this.clearInputs();
    this.needsPausedRender = true;
    if (!titleOnly) {
      this.ensureMapTerrainBaked();
      if (wasTitleOnly) {
        const seedCount = Math.round(
          45 * GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].ambientMoteRateMultiplier
        );
        for (let i = 0; i < seedCount; i++) {
          this.spawnAmbientMote();
        }
      }
      synthAudio.unlock();
      synthAudio.setPaused(this.paused);
      synthAudio.setMood(this.map.musicTrack);
      this.emitHud();
    } else {
      synthAudio.setPaused(true);
    }
    this.scheduleNextFrame(true);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    synthAudio.setPaused(paused || this.titleOnlyMode);
    if (paused) {
      this.clearInputs();
      this.needsPausedRender = true;
      this.scheduleNextFrame();
    } else {
      this.scheduleNextFrame(true);
    }
  }

  public clearInputs(): void {
    this.keysHeld.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.gamepadMoveX = 0;
    this.gamepadMoveY = 0;
    this.gamepadAimActive = false;
    this.attackBuffer = 0;
    this.dodgeBuffer = 0;
    this.specialBuffer = 0;
    this.interactBuffer = 0;
  }

  public applySave(nextSave: SaveGameData, reloadCurrentMap = false): void {
    this.save = nextSave;
    const stats = computeCharacterStats(
      nextSave.activeCharacter,
      nextSave.characterProgress[nextSave.activeCharacter],
      nextSave.inventory,
      nextSave.solvedInvestigations
    );
    const prevRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
    this.player.maxHp = stats.maxHp;
    this.player.maxEnergy = stats.maxEnergy;
    if (reloadCurrentMap) {
      this.pendingDefeat = false;
      this.defeatBeatTimer = 0;
      this.player = this.createPlayerFromSave(nextSave);
      this.loadMap(nextSave.currentMap, nextSave.playerX, nextSave.playerY, false);
    } else {
      this.player.hp = Math.min(stats.maxHp, Math.max(1, Math.round(nextSave.playerHp || prevRatio * stats.maxHp)));
      this.player.energy = Math.min(stats.maxEnergy, nextSave.playerEnergy ?? this.player.energy);
    }
    this.needsPausedRender = true;
    this.scheduleNextFrame();
    this.emitHud();
  }

  public getSaveSnapshot(): SaveGameData {
    const syncedChapter = computeCampaignChapter(
      this.save.flags,
      this.save.solvedPuzzles,
      this.save.defeatedBosses,
      this.save.collectedDocuments,
      this.save.chapter
    );
    return {
      ...this.save,
      chapter: syncedChapter,
      currentMap: this.map.id,
      playerX: Math.round(this.player.x),
      playerY: Math.round(this.player.y),
      playerHp: Math.round(this.player.hp),
      playerEnergy: Math.round(this.player.energy),
    };
  }

  public persistAutoSave(): void {
    const snap = this.getSaveSnapshot();
    this.save = snap;
    const result = writeStoredSaveSafely(snap);
    if (!result.ok) {
      if (import.meta.env.DEV) {
        console.warn('[save] Falha ao gravar autosave no localStorage:', result.reason);
      }
      if (!this.storageWarned) {
        this.storageWarned = true;
        this.callbacks.onNotice(
          result.reason === 'quota'
            ? 'Espaço de armazenamento local cheio — use Exportar Save JSON na pausa para guardar seu progresso.'
            : 'Armazenamento local indisponível — use Exportar Save JSON na pausa para guardar seu progresso.',
          'warning'
        );
      }
    }
    this.callbacks.onSaveChanged(snap);
  }

  public travelToMap(mapId: MapId): void {
    const dest = GAME_MAPS[mapId];
    if (!dest) return;
    this.survivalActive = false;
    this.loadMap(mapId, dest.checkpointPos.x, dest.checkpointPos.y, true);
    synthAudio.playSfx('portal');
    this.callbacks.onSoundCue?.('portal');
    this.callbacks.onNotice(`Viagem rápida: ${dest.name}`, 'info');
  }

  public startSurvivalMode(): void {
    const arena = GAME_MAPS.dimension_x;
    this.survivalActive = true;
    this.survivalWave = 1;
    this.survivalScore = 0;
    this.loadMap('dimension_x', 17 * arena.tileSize, 12 * arena.tileSize, false);
    this.player.hp = this.player.maxHp;
    this.player.energy = this.player.maxEnergy;
    this.player.curseSlowTimer = 0;
    this.enemies = [];
    this.spawnSurvivalWave(1);
    synthAudio.playSfx('clock_chime');
    this.callbacks.onSoundCue?.('boss_phase');
    this.callbacks.onNotice(
      'Modo Sobrevivência iniciado na Dimensão X! Onda 1 — resista às Ondas da Fenda!',
      'warning'
    );
    this.emitHud();
  }

  public stopSurvivalMode(): void {
    if (!this.survivalActive) return;
    this.survivalActive = false;
    const dest = GAME_MAPS.hawkins;
    this.loadMap('hawkins', dest.checkpointPos.x, dest.checkpointPos.y, true);
    this.callbacks.onNotice('Você saiu da Arena das Ondas da Fenda e retornou a Hawkins.', 'info');
    this.emitHud();
  }

  private spawnSurvivalWave(wave: number): void {
    const ts = this.map.tileSize;
    const ringPoints = [
      { x: 12.5 * ts, y: 8.5 * ts },
      { x: 21.5 * ts, y: 8.5 * ts },
      { x: 12.5 * ts, y: 15.5 * ts },
      { x: 21.5 * ts, y: 15.5 * ts },
      { x: 17 * ts, y: 7 * ts },
      { x: 17 * ts, y: 17 * ts },
    ];
    const pool: EnemyKind[] =
      wave <= 2
        ? ['demodog', 'mist_hound', 'demobat', 'spore_spider']
        : wave <= 4
        ? ['mist_hound', 'spore_spider', 'bunker_sentry', 'demogorgon']
        : ['mist_hound', 'spore_spider', 'demogorgon', 'crimson_demogorgon', 'henry_echo'];
    const count = Math.min(6, 2 + wave);
    for (let i = 0; i < count; i++) {
      const pt = ringPoints[i % ringPoints.length];
      const kind = pool[(wave + i) % pool.length];
      const spawned = this.spawnEnemy(`surv_w${wave}_${i}`, kind, pt.x, pt.y, false);
      const waveScale = 1 + (wave - 1) * 0.14;
      spawned.hp = Math.round(spawned.hp * waveScale);
      spawned.maxHp = spawned.hp;
      spawned.damage = Math.round(spawned.damage * (1 + (wave - 1) * 0.08));
      this.enemies.push(spawned);
      this.spawnParticles(pt.x, pt.y, 12, '#f97316', 120, true);
    }
  }

  public healAndClearCurse(
    hp: number,
    energy: number,
    clearsCurse: boolean,
    explicitHpGain?: number,
    explicitEnGain?: number
  ): void {
    const prevHp = this.player.hp;
    const prevEn = this.player.energy;
    this.player.hp = Math.min(this.player.maxHp, hp);
    this.player.energy = Math.min(this.player.maxEnergy, energy);
    const hpGain = Math.max(
      0,
      Math.round(explicitHpGain !== undefined ? explicitHpGain : this.player.hp - prevHp)
    );
    const enGain = Math.max(
      0,
      Math.round(explicitEnGain !== undefined ? explicitEnGain : this.player.energy - prevEn)
    );
    if (clearsCurse) {
      this.player.curseSlowTimer = 0;
    }
    this.spawnParticles(this.player.x, this.player.y - 8, 16, '#34d399', 85, true);
    const label = clearsCurse
      ? 'TRANSE CURADO!'
      : hpGain > 0
      ? `+${hpGain} HP`
      : enGain > 0
      ? `+${enGain} EN`
      : 'RESTAURADO';
    this.spawnFloatingText(this.player.x, this.player.y - 32, label, '#6ee7b7', true);
    synthAudio.playSfx('heal');
    this.callbacks.onSoundCue?.('heal');
    this.persistAutoSave();
    this.emitHud();
  }

  // Mobile Virtual Controls API
  public setJoystick(nx: number, ny: number): void {
    this.joyX = nx;
    this.joyY = ny;
  }

  public triggerAttack(): void {
    synthAudio.unlock();
    this.attackBuffer = 0.14;
  }

  public triggerDodge(): void {
    synthAudio.unlock();
    this.dodgeBuffer = 0.14;
  }

  public triggerSpecial(): void {
    synthAudio.unlock();
    this.specialBuffer = 0.14;
  }

  public checkFinalVictory(): boolean {
    const f = this.save.flags;
    if (f.boss_heart_vecna_defeated && (f.ending_seal_seen || f.ending_sacrifice_seen || f.ending_guardian_seen)) {
      synthAudio.playSfx('victory');
      this.callbacks.onSoundCue?.('victory');
      this.finishRun('victory');
      return true;
    }
    return false;
  }

  public triggerInteract(): void {
    synthAudio.unlock();
    this.interactBuffer = 0.18;
  }

  private onGamepadConnected = (): void => {
    this.gamepadConnected = true;
    // Wake the loop so polling starts even if the game is paused.
    this.scheduleNextFrame(true);
  };

  private onGamepadDisconnected = (): void => {
    this.gamepadConnected = false;
    this.gamepadMoveX = 0;
    this.gamepadMoveY = 0;
    this.gamepadAimActive = false;
    this.gamepadPrevButtons = [];
  };

  /**
   * Gamepad support (standard mapping), polled once per frame from loop().
   * Left stick / D-pad move, right stick aims, A interact, X/RT attack,
   * B dodge, Y/LT special, Start pause/resume. Buttons are edge-triggered
   * against the previous frame so holding a button fires only once.
   */
  private pollGamepad(): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    let pad: Gamepad | null = null;
    try {
      for (const candidate of navigator.getGamepads()) {
        if (candidate && candidate.connected) {
          pad = candidate;
          break;
        }
      }
    } catch {
      return;
    }
    this.gamepadConnected = pad !== null;
    if (!pad) {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadAimActive = false;
      this.gamepadPrevButtons = [];
      return;
    }

    const pressed = pad.buttons.map((b) => b.pressed || b.value > 0.5);
    const edge = (index: number): boolean => Boolean(pressed[index]) && !this.gamepadPrevButtons[index];
    const deadzone = (value: number): number => (Math.abs(value) < 0.18 ? 0 : value);

    if (this.titleOnlyMode) {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadAimActive = false;
      this.gamepadPrevButtons = pressed;
      return;
    }

    // Start toggles pause (same path as Escape/KeyP), including resuming.
    if (edge(9)) {
      synthAudio.unlock();
      this.gamepadPrevButtons = pressed;
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadAimActive = false;
      this.callbacks.onPauseRequest();
      return;
    }

    if (this.paused) {
      this.gamepadMoveX = 0;
      this.gamepadMoveY = 0;
      this.gamepadAimActive = false;
      this.gamepadPrevButtons = pressed;
      return;
    }

    // Movement: left stick + D-pad (12 up, 13 down, 14 left, 15 right)
    let mx = deadzone(pad.axes[0] ?? 0);
    let my = deadzone(pad.axes[1] ?? 0);
    if (pressed[14]) mx -= 1;
    if (pressed[15]) mx += 1;
    if (pressed[12]) my -= 1;
    if (pressed[13]) my += 1;
    const moveLen = Math.hypot(mx, my);
    if (moveLen > 1) {
      mx /= moveLen;
      my /= moveLen;
    }
    this.gamepadMoveX = mx;
    this.gamepadMoveY = my;

    // Aim: right stick overrides movement-facing and soft auto-aim
    const rx = deadzone(pad.axes[2] ?? 0);
    const ry = deadzone(pad.axes[3] ?? 0);
    this.gamepadAimActive = Math.hypot(rx, ry) > 0.18;
    if (this.gamepadAimActive) {
      this.player.aimAngle = Math.atan2(ry, rx);
      this.updateFacingFromAngle(this.player.aimAngle);
      this.lastPointerAimTime = this.worldTime;
    }

    if (edge(0) || edge(1) || edge(2) || edge(3) || edge(6) || edge(7)) {
      synthAudio.unlock();
    }
    if (edge(0)) this.interactBuffer = 0.18;
    if (edge(2) || edge(7)) this.attackBuffer = 0.14;
    if (edge(1)) this.dodgeBuffer = 0.14;
    if (edge(3) || edge(6)) this.specialBuffer = 0.14;

    this.gamepadPrevButtons = pressed;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.titleOnlyMode) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

    const code = e.code;
    if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault();
      this.callbacks.onPauseRequest();
      return;
    }

    if (this.paused) return;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    synthAudio.unlock();
    const isFresh = !this.keysHeld.has(code);
    this.keysHeld.add(code);

    if (isFresh) {
      if (code === 'Space' || code === 'KeyJ') this.attackBuffer = 0.14;
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') this.dodgeBuffer = 0.14;
      if (code === 'KeyQ' || code === 'KeyL') this.specialBuffer = 0.14;
      if (code === 'KeyE' || code === 'KeyF') this.interactBuffer = 0.18;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.clearInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearInputs();
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    } else {
      this.needsPausedRender = true;
      this.scheduleNextFrame(true);
    }
  };

  private onCanvasPointerDown = (e: PointerEvent): void => {
    if (this.titleOnlyMode || this.paused) return;
    // Ignore touch taps on virtual controls (canvas only receives direct canvas clicks)
    if (e.pointerType === 'touch') return;
    synthAudio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const wx = e.clientX - rect.left + this.camX;
    const wy = e.clientY - rect.top + this.camY;
    this.player.aimAngle = Math.atan2(wy - this.player.y, wx - this.player.x);
    this.updateFacingFromAngle(this.player.aimAngle);
    this.lastPointerAimTime = this.worldTime;
    this.attackBuffer = 0.14;
  };

  private updateFacingFromAngle(angle: number): void {
    const deg = (angle * 180) / Math.PI;
    if (deg >= -45 && deg < 45) this.player.facing = 'right';
    else if (deg >= 45 && deg < 135) this.player.facing = 'down';
    else if (deg >= -135 && deg < -45) this.player.facing = 'up';
    else this.player.facing = 'left';
  }

  public loadMap(mapId: MapId, spawnX: number, spawnY: number, saveAfter = true): void {
    this.map = GAME_MAPS[mapId];
    this.player.x = spawnX;
    this.player.y = spawnY;
    this.player.invulnTimer = 0.55;
    this.projectiles = [];
    this.hazards = [];
    this.floatingTexts = [];
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles[i].active = false;
    }
    this.particleCursor = 0;
    this.mapFadeAlpha = 0.9;
    this.vecnaShieldHintShown = false;
    this.terrainBakedForMapId = null;

    if (!this.save.discoveredMaps.includes(mapId)) {
      this.save.discoveredMaps = [...this.save.discoveredMaps, mapId];
    }

    // Defer heavy terrain baking while sitting on the opaque Title Screen (faster cold start)
    if (!this.titleOnlyMode) {
      this.ensureMapTerrainBaked();
    }

    if (mapId !== 'dimension_x') {
      this.survivalActive = false;
    }

    // Spawn enemies for this map (skip already defeated bosses; survival spawns its own waves)
    this.enemies = [];
    if (!this.survivalActive) {
      for (const sp of this.map.enemySpawns) {
        if (sp.isBoss && sp.id.startsWith('boss_') ? this.save.flags[`${sp.id}_defeated`] : sp.isBoss && this.save.defeatedBosses.includes(sp.kind)) continue;
        this.enemies.push(this.spawnEnemy(sp.id, sp.kind, sp.x, sp.y, !!sp.isBoss));
      }
    }

    // Snap camera immediately
    this.camX = this.player.x - this.viewW / 2;
    this.camY = this.player.y - this.viewH / 2;
    this.clampCamera();

    if (!this.titleOnlyMode) {
      synthAudio.setMood(this.map.musicTrack);
      // Ambient ash spores seed scaled by graphics quality preset
      const seedCount = Math.round(45 * GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].ambientMoteRateMultiplier);
      for (let i = 0; i < seedCount; i++) {
        this.spawnAmbientMote();
      }
    }

    if (saveAfter) {
      this.persistAutoSave();
    }
    this.emitHud();
  }

  private ensureMapTerrainBaked(): void {
    if (this.terrainBakedForMapId === this.map.id && this.mapTerrainCanvas) {
      return;
    }
    this.bakeMapTerrain();
  }

  private bakeMapTerrain(): void {
    const ts = this.map.tileSize;
    const w = this.map.width;
    const h = this.map.height;
    const tiles = this.map.tiles;
    const targetW = w * ts;
    const targetH = h * ts;
    const c = this.mapTerrainCanvas || document.createElement('canvas');
    if (c.width !== targetW || c.height !== targetH) {
      c.width = targetW;
      c.height = targetH;
    }
    const tctx = c.getContext('2d')!;
    tctx.clearRect(0, 0, targetW, targetH);
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = 'high';

    const isSolidTile = (r: number, col: number): boolean => {
      if (r < 0 || r >= h || col < 0 || col >= w) return true;
      const t = tiles[r][col];
      return t === 1 || t === 3 || t === 6 || t === 8;
    };

    const getTile = (r: number, col: number): number => {
      if (r < 0 || r >= h || col < 0 || col >= w) return 1;
      return tiles[r][col];
    };

    // Pass 1: World-aligned seamless HD terrain textures + architectural facades/props
    const biomePalette = BIOME_PALETTES[this.map.id];
    for (let r = 0; r < h; r++) {
      for (let col = 0; col < w; col++) {
        const tile = tiles[r][col];
        const wx = col * ts;
        const wy = r * ts;
        const variant = (col * 5 + r * 11 + ((col * r) >> 1)) & 3;
        const isFrontWall = tile === 1 ? !isSolidTile(r + 1, col) : true;

        let usedSeamless = false;
        if (tile === 0) {
          usedSeamless = drawSeamlessWorldTextureTile(tctx, 'wetAsphalt', wx, wy, ts, 288);
          if (usedSeamless) {
            tctx.fillStyle = 'rgba(18, 25, 42, 0.30)';
            tctx.fillRect(wx, wy, ts, ts);
          }
        } else if (tile === 1 && !isFrontWall) {
          usedSeamless = drawSeamlessWorldTextureTile(tctx, 'vintageRoof', wx, wy, ts, 288);
          if (usedSeamless) {
            tctx.fillStyle = biomePalette.wallTop;
            tctx.globalAlpha = 0.5;
            tctx.fillRect(wx, wy, ts, ts);
            tctx.globalAlpha = 1;
          }
        } else if (tile === 2) {
          usedSeamless = drawSeamlessWorldTextureTile(tctx, 'darkForest', wx, wy, ts, 288);
          if (usedSeamless) {
            tctx.fillStyle = this.map.biome === 'cemetery' ? 'rgba(24, 48, 56, 0.42)' : 'rgba(10, 26, 20, 0.24)';
            tctx.fillRect(wx, wy, ts, ts);
          }
        } else if (tile === 4) {
          usedSeamless = drawSeamlessWorldTextureTile(tctx, 'interiorFloor', wx, wy, ts, 240);
          if (usedSeamless) {
            tctx.fillStyle = 'rgba(18, 10, 6, 0.14)';
            tctx.fillRect(wx, wy, ts, ts);
          }
        } else if (tile === 7) {
          usedSeamless = drawSeamlessWorldTextureTile(tctx, 'upsideDown', wx, wy, ts, 288);
          if (usedSeamless) {
            tctx.fillStyle = this.map.biome === 'underground' ? 'rgba(26, 16, 36, 0.42)' : 'rgba(38, 6, 20, 0.30)';
            tctx.fillRect(wx, wy, ts, ts);
          }
        } else if (tile === 10) {
          usedSeamless = drawSeamlessWorldTextureTile(tctx, 'darkForest', wx, wy, ts, 288);
          if (usedSeamless) {
            tctx.fillStyle = 'rgba(92, 74, 58, 0.54)';
            tctx.fillRect(wx, wy, ts, ts);
          }
        } else if (tile === 11) {
          const isUpside = this.map.biome === 'upside_down';
          usedSeamless = drawSeamlessWorldTextureTile(
            tctx,
            isUpside ? 'upsideDown' : 'townCobble',
            wx,
            wy,
            ts,
            240
          );
          if (usedSeamless) {
            tctx.fillStyle = isUpside ? 'rgba(24, 6, 18, 0.38)' : 'rgba(20, 26, 44, 0.28)';
            tctx.fillRect(wx, wy, ts, ts);
          }
        }

        if (!usedSeamless) {
          const tileImg = getBiomeTileCanvas(this.map.biome, tile, variant, isFrontWall);
          tctx.drawImage(tileImg, wx, wy);
        }
      }
    }

    // Pass 2: Roof parapets, plaza curbs, crosswalks, road lines, & wall/tree AO shadows
    for (let r = 0; r < h; r++) {
      for (let col = 0; col < w; col++) {
        const tile = tiles[r][col];
        const x = col * ts;
        const y = r * ts;

        // Crisp architectural roof parapet trim around building roof blocks
        if (tile === 1 && isSolidTile(r + 1, col)) {
          tctx.fillStyle = biomePalette.wallParapet;
          if (getTile(r - 1, col) !== 1) tctx.fillRect(x, y, ts, 4);
          if (getTile(r, col - 1) !== 1) tctx.fillRect(x, y, 4, ts);
          if (getTile(r, col + 1) !== 1) tctx.fillRect(x + ts - 4, y, 4, ts);
          tctx.fillStyle = '#0b0812';
          if (getTile(r - 1, col) !== 1) tctx.fillRect(x, y, ts, 2);
          if (getTile(r, col - 1) !== 1) tctx.fillRect(x, y, 2, ts);
          if (getTile(r, col + 1) !== 1) tctx.fillRect(x + ts - 2, y, 2, ts);
        }

        // Ambient occlusion drop shadow cast south & east from walls/trees onto walkable floors
        if (!isSolidTile(r, col)) {
          if (isSolidTile(r - 1, col)) {
            const grad = tctx.createLinearGradient(x, y, x, y + 18);
            grad.addColorStop(0, 'rgba(6, 5, 14, 0.52)');
            grad.addColorStop(1, 'rgba(6, 5, 14, 0)');
            tctx.fillStyle = grad;
            tctx.fillRect(x, y, ts, 18);
          }
          if (isSolidTile(r, col - 1)) {
            const grad = tctx.createLinearGradient(x, y, x + 12, y);
            grad.addColorStop(0, 'rgba(6, 5, 14, 0.34)');
            grad.addColorStop(1, 'rgba(6, 5, 14, 0)');
            tctx.fillStyle = grad;
            tctx.fillRect(x, y, 12, ts);
          }
        }

        // Plaza cobblestone edge bevel where plaza meets asphalt or grass
        if (tile === 11 && this.map.biome !== 'upside_down') {
          tctx.fillStyle = '#687394';
          if (getTile(r - 1, col) !== 11) tctx.fillRect(x, y, ts, 3);
          if (getTile(r, col - 1) !== 11) tctx.fillRect(x, y, 3, ts);
          tctx.fillStyle = '#191d2b';
          if (getTile(r + 1, col) !== 11) tctx.fillRect(x, y + ts - 3, ts, 3);
          if (getTile(r, col + 1) !== 11) tctx.fillRect(x + ts - 3, y, 3, ts);
        }

        // Realistic asphalt curbs & center road dashes
        if (tile === 0) {
          const upAsph = getTile(r - 1, col) === 0;
          const downAsph = getTile(r + 1, col) === 0;
          const leftAsph = getTile(r, col - 1) === 0;
          const rightAsph = getTile(r, col + 1) === 0;

          tctx.fillStyle = '#5c6682';
          if (!upAsph) tctx.fillRect(x, y, ts, 4);
          if (!downAsph) tctx.fillRect(x, y + ts - 4, ts, 4);
          if (!leftAsph) tctx.fillRect(x, y, 4, ts);
          if (!rightAsph) tctx.fillRect(x + ts - 4, y, 4, ts);

          if (leftAsph && rightAsph && upAsph && downAsph && r % 2 === 0 && col % 2 === 0) {
            tctx.fillStyle = 'rgba(234, 179, 8, 0.8)';
            tctx.fillRect(x + 8, y + ts / 2 - 2, 26, 4);
          } else if (upAsph && downAsph && !leftAsph && rightAsph && r % 2 === 1) {
            tctx.fillStyle = 'rgba(234, 179, 8, 0.68)';
            tctx.fillRect(x + ts - 3, y + 10, 3, 24);
          }
        }
      }
    }

    // Pass 3: Baked environmental storytelling props (avoiding interactables, portals & spawn)
    const isClearForProp = (wx: number, wy: number, pad = 74): boolean => {
      if (
        Math.hypot(wx - this.map.checkpointPos.x, wy - this.map.checkpointPos.y) <
        pad + 20
      ) {
        return false;
      }
      for (const item of this.map.interactables) {
        if (Math.hypot(wx - item.x, wy - item.y) < pad) return false;
      }
      for (const p of this.map.portals) {
        if (Math.hypot(wx - p.x, wy - p.y) < pad + 24) return false;
      }
      return true;
    };

    if (this.map.id === 'hawkins') {
      // Crosswalk zebra stripes framing Hawkins Plaza
      tctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
      for (let s = 0; s < 5; s++) {
        tctx.fillRect(14 * ts + 8 + s * 52, 7.2 * ts, 24, 10);
        tctx.fillRect(14 * ts + 8 + s * 52, 18.2 * ts, 24, 10);
      }

      // Curated organic rainwater puddles on wet Hawkins Main Street
      const streetPuddles = [
        { x: 16.4 * ts, y: 5.4 * ts, rx: 34, ry: 17, rot: -0.18 },
        { x: 18.2 * ts, y: 2.8 * ts, rx: 28, ry: 13, rot: 0.12 },
        { x: 9.2 * ts, y: 12.6 * ts, rx: 38, ry: 18, rot: 0.1 },
        { x: 25.4 * ts, y: 13.8 * ts, rx: 36, ry: 16, rot: -0.14 },
        { x: 15.8 * ts, y: 20.6 * ts, rx: 32, ry: 15, rot: 0.08 },
      ];
      for (const pd of streetPuddles) {
        tctx.save();
        tctx.translate(pd.x, pd.y);
        tctx.rotate(pd.rot);
        const pg = tctx.createRadialGradient(0, 0, 3, 0, 0, pd.rx);
        pg.addColorStop(0, 'rgba(96, 165, 250, 0.22)');
        pg.addColorStop(0.55, 'rgba(30, 58, 102, 0.16)');
        pg.addColorStop(1, 'rgba(15, 23, 42, 0)');
        tctx.fillStyle = pg;
        tctx.beginPath();
        tctx.ellipse(0, 0, pd.rx, pd.ry, 0, 0, Math.PI * 2);
        tctx.fill();
        tctx.restore();
      }

      // Handcrafted architectural rooftop details (2-3 varied AC units & skylights per building)
      const drawRoofUnit = (rx: number, ry: number, rw: number, rh: number, hasFan: boolean) => {
        tctx.fillStyle = 'rgba(4, 4, 10, 0.54)';
        tctx.beginPath();
        tctx.roundRect(rx + 4, ry + 5, rw, rh, 4);
        tctx.fill();
        const ug = tctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
        ug.addColorStop(0, '#5a687d');
        ug.addColorStop(0.55, '#3b4659');
        ug.addColorStop(1, '#1e2636');
        tctx.fillStyle = ug;
        tctx.beginPath();
        tctx.roundRect(rx, ry, rw, rh, 4);
        tctx.fill();
        tctx.strokeStyle = '#0f172a';
        tctx.lineWidth = 1.4;
        tctx.stroke();
        if (hasFan) {
          const cx = rx + rw * 0.5;
          const cy = ry + rh * 0.5;
          const rad = Math.min(rw, rh) * 0.34;
          tctx.fillStyle = '#0f172a';
          tctx.beginPath();
          tctx.arc(cx, cy, rad, 0, Math.PI * 2);
          tctx.fill();
          tctx.strokeStyle = '#64748b';
          tctx.lineWidth = 1.4;
          tctx.beginPath();
          tctx.moveTo(cx - rad + 2, cy);
          tctx.lineTo(cx + rad - 2, cy);
          tctx.moveTo(cx, cy - rad + 2);
          tctx.lineTo(cx, cy + rad - 2);
          tctx.stroke();
        } else {
          // Skylight glass pane
          const sk = tctx.createLinearGradient(rx + 4, ry + 4, rx + rw - 4, ry + rh - 4);
          sk.addColorStop(0, '#38bdf844');
          sk.addColorStop(1, '#0f172acc');
          tctx.fillStyle = sk;
          tctx.fillRect(rx + 5, ry + 5, rw - 10, rh - 10);
        }
      };
      // Family Video rooftop
      drawRoofUnit(4.3 * ts, 3.6 * ts, 52, 36, true);
      drawRoofUnit(8.5 * ts, 4.1 * ts, 44, 28, false);
      // Palace Arcade rooftop
      drawRoofUnit(25.2 * ts, 3.8 * ts, 54, 38, true);
      drawRoofUnit(29.1 * ts, 4.2 * ts, 40, 26, false);
      // Hawkins Post rooftop
      drawRoofUnit(5.1 * ts, 19.3 * ts, 48, 32, true);

      // Soft shimmering neon puddle reflections spilled onto wet curbs beneath storefronts
      const neonSpills = [
        { x: 7.5 * ts, y: 8.6 * ts, rx: 2.3 * ts, ry: 28, c0: 'rgba(56, 189, 248, 0.28)', c1: 'rgba(56, 189, 248, 0)' },
        { x: 26.5 * ts, y: 8.6 * ts, rx: 2.3 * ts, ry: 28, c0: 'rgba(244, 114, 182, 0.28)', c1: 'rgba(244, 114, 182, 0)' },
        { x: 7 * ts, y: 22.5 * ts, rx: 2.3 * ts, ry: 26, c0: 'rgba(251, 191, 36, 0.26)', c1: 'rgba(251, 191, 36, 0)' },
      ];
      for (const sp of neonSpills) {
        const g = tctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, sp.rx);
        g.addColorStop(0, sp.c0);
        g.addColorStop(1, sp.c1);
        tctx.fillStyle = g;
        tctx.beginPath();
        tctx.ellipse(sp.x, sp.y, sp.rx, sp.ry, 0, 0, Math.PI * 2);
        tctx.fill();
      }

      // Striped 3D 1986 storefront awnings under Hawkins landmarks (aligned to south facades)
      const awnings: Array<{ x: number; y: number; w: number; col1: string; col2: string }> = [
        { x: 5.5 * ts, y: 8 * ts, w: 4 * ts, col1: '#0284c7', col2: '#e0f2fe' },
        { x: 24.5 * ts, y: 8 * ts, w: 4 * ts, col1: '#db2777', col2: '#fce7f3' },
        { x: 5 * ts, y: 22 * ts, w: 4 * ts, col1: '#d97706', col2: '#fef3c7' },
      ];
      for (const aw of awnings) {
        const sh = tctx.createLinearGradient(0, aw.y + 7, 0, aw.y + 18);
        sh.addColorStop(0, 'rgba(4, 4, 10, 0.62)');
        sh.addColorStop(1, 'rgba(4, 4, 10, 0)');
        tctx.fillStyle = sh;
        tctx.fillRect(aw.x, aw.y + 7, aw.w, 11);

        for (let sx = 0; sx < aw.w; sx += 12) {
          tctx.fillStyle = (sx / 12) % 2 === 0 ? aw.col1 : aw.col2;
          tctx.fillRect(aw.x + sx, aw.y - 4, 12, 11);
        }
        // Subtle 3D cloth shading across awning slope
        const foldGrad = tctx.createLinearGradient(0, aw.y - 4, 0, aw.y + 7);
        foldGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
        foldGrad.addColorStop(0.7, 'rgba(0,0,0,0)');
        foldGrad.addColorStop(1, 'rgba(0,0,0,0.42)');
        tctx.fillStyle = foldGrad;
        tctx.fillRect(aw.x, aw.y - 4, aw.w, 11);
      }

      // Hawkins Plaza park benches flanking the central square
      for (const [bx, by] of [
        [12.4 * ts, 9.4 * ts],
        [21.6 * ts, 15.8 * ts],
        [12.4 * ts, 15.8 * ts],
      ]) {
        if (isClearForProp(bx, by, 58)) {
          drawBakedSceneryProp(tctx, 'hawkins_bench', bx, by);
        }
      }

      // Parked 1986 retro cars along north and south street curbs (clear of roofs)
      const carSpots: Array<{ cx: number; cy: number; color: string }> = [
        { cx: 6.5 * ts, cy: 9.35 * ts, color: '#991b1b' },
        { cx: 27.5 * ts, cy: 9.35 * ts, color: '#1d4ed8' },
        { cx: 6.8 * ts, cy: 15.8 * ts, color: '#b45309' },
        { cx: 26.5 * ts, cy: 15.8 * ts, color: '#3f6212' },
      ];
      for (const car of carSpots) {
        if (isClearForProp(car.cx, car.cy, 62)) {
          drawBakedSceneryProp(tctx, 'retro_car', car.cx, car.cy, car.color);
        }
      }

      // Sodium-vapor streetlamps along Hawkins plaza corners
      for (const light of this.map.lights) {
        if (light.color === '#fbbf24' && isClearForProp(light.x, light.y, 44)) {
          drawBakedSceneryProp(tctx, 'streetlamp', light.x, light.y);
        }
      }
    } else if (this.map.biome === 'school') {
      // Classroom desks in counselor & archive wings
      for (const [dx, dy] of [
        [4.5 * ts, 6.2 * ts],
        [8.5 * ts, 6.2 * ts],
        [25.2 * ts, 6.4 * ts],
        [29.2 * ts, 6.4 * ts],
      ]) {
        if (isClearForProp(dx, dy, 58)) {
          drawBakedSceneryProp(tctx, 'school_desk', dx, dy);
        }
      }
    } else if (this.map.biome === 'cemetery') {
      for (let r = 2; r < h - 2; r += 3) {
        for (let col = 2; col < w - 2; col += 4) {
          if (tiles[r][col] === 2) {
            const wx = col * ts + ts / 2;
            const wy = r * ts + ts / 2;
            if (isClearForProp(wx, wy, 72)) {
              drawBakedSceneryProp(tctx, 'gravestone', wx, wy);
            }
          }
        }
      }
      drawBakedSceneryProp(tctx, 'rift_crack', 17 * ts, 20.6 * ts);
    } else if (this.map.biome === 'creel_house') {
      const spots = [
        [6.5 * ts, 5.5 * ts],
        [26.5 * ts, 5.5 * ts],
        [6.5 * ts, 17.5 * ts],
        [26.5 * ts, 17.5 * ts],
      ];
      for (const [wx, wy] of spots) {
        if (isClearForProp(wx, wy, 70)) {
          drawBakedSceneryProp(tctx, 'creel_table', wx, wy);
        }
      }
    } else if (this.map.biome === 'lab') {
      const spots = [
        [6.5 * ts, 6.5 * ts],
        [26.5 * ts, 6.5 * ts],
        [6.5 * ts, 16.5 * ts],
        [26.5 * ts, 16.5 * ts],
      ];
      for (const [wx, wy] of spots) {
        if (isClearForProp(wx, wy, 70)) {
          drawBakedSceneryProp(tctx, 'lab_pod', wx, wy);
        }
      }
    } else if (this.map.biome === 'upside_down' || this.map.biome === 'underground') {
      for (let r = 2; r < h - 2; r += 3) {
        for (let col = 3; col < w - 3; col += 5) {
          if (tiles[r][col] === 7) {
            const wx = col * ts + ts / 2;
            const wy = r * ts + ts / 2;
            if (isClearForProp(wx, wy, 64)) {
              drawBakedSceneryProp(
                tctx,
                (r + col) % 2 === 0 ? 'vine_cluster' : 'rift_crack',
                wx,
                wy
              );
            }
          }
        }
      }
      if (this.map.biome === 'upside_down') {
        // Etched crimson Creel Clock sigil inside the central Upside Down sanctum
        tctx.save();
        tctx.translate(17 * ts, 12 * ts);
        tctx.strokeStyle = 'rgba(225, 29, 72, 0.32)';
        tctx.lineWidth = 4;
        tctx.beginPath();
        tctx.arc(0, 0, 4.2 * ts, 0, Math.PI * 2);
        tctx.stroke();
        tctx.lineWidth = 2;
        tctx.beginPath();
        tctx.arc(0, 0, 3.2 * ts, 0, Math.PI * 2);
        tctx.stroke();
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          tctx.beginPath();
          tctx.moveTo(Math.cos(a) * 3.2 * ts, Math.sin(a) * 3.2 * ts);
          tctx.lineTo(Math.cos(a) * 4.2 * ts, Math.sin(a) * 4.2 * ts);
          tctx.stroke();
        }
        tctx.restore();
      }
    } else if (this.map.biome === 'arcade_interior') {
      const cabinets: Array<{ x: number; y: number; color: string }> = [
        { x: 4.5 * ts, y: 15.8 * ts, color: '#ec4899' },
        { x: 7.5 * ts, y: 15.8 * ts, color: '#38bdf8' },
        { x: 26.5 * ts, y: 15.8 * ts, color: '#a855f7' },
        { x: 29.5 * ts, y: 15.8 * ts, color: '#f59e0b' },
        { x: 13.5 * ts, y: 4.5 * ts, color: '#22c55e' },
        { x: 20.5 * ts, y: 4.5 * ts, color: '#ec4899' },
      ];
      for (const cab of cabinets) {
        if (isClearForProp(cab.x, cab.y, 58)) {
          drawBakedSceneryProp(tctx, 'arcade_cabinet', cab.x, cab.y, cab.color);
        }
      }
    } else if (this.map.biome === 'starcourt_mall') {
      for (const [mx, my] of [
        [11.5 * ts, 9.5 * ts],
        [22.5 * ts, 9.5 * ts],
        [11.5 * ts, 16.5 * ts],
        [22.5 * ts, 16.5 * ts],
      ]) {
        if (isClearForProp(mx, my, 58)) {
          drawBakedSceneryProp(tctx, 'hawkins_bench', mx, my);
        }
      }
      if (isClearForProp(6 * ts, 7.6 * ts, 40)) {
        drawBakedSceneryProp(tctx, 'mall_counter', 6 * ts, 7.6 * ts);
      }
      if (isClearForProp(27.5 * ts, 8.2 * ts, 56)) {
        drawBakedSceneryProp(tctx, 'mall_counter', 27.5 * ts, 8.2 * ts);
      }
    } else if (this.map.biome === 'police_station') {
      for (const [px, py] of [
        [4.5 * ts, 6.2 * ts],
        [12 * ts, 16.5 * ts],
        [22 * ts, 16.5 * ts],
        [26 * ts, 17 * ts],
      ]) {
        if (isClearForProp(px, py, 56)) {
          drawBakedSceneryProp(tctx, 'police_desk', px, py);
        }
      }
    } else if (this.map.biome === 'byers_house') {
      for (const [bx, by] of [
        [10 * ts, 13.5 * ts],
        [17.5 * ts, 13.5 * ts],
      ]) {
        if (isClearForProp(bx, by, 58)) {
          drawBakedSceneryProp(tctx, 'creel_table', bx, by);
        }
      }
      if (isClearForProp(26.5 * ts, 11.8 * ts, 56)) {
        drawBakedSceneryProp(tctx, 'hawkins_bench', 26.5 * ts, 11.8 * ts);
      }
    } else if (this.map.biome === 'hawkins_library') {
      for (const [lx, ly] of [
        [12.5 * ts, 14.5 * ts],
        [21.5 * ts, 14.5 * ts],
        [4 * ts, 6.5 * ts],
        [30 * ts, 6.5 * ts],
        [4 * ts, 17.5 * ts],
        [30 * ts, 17.5 * ts],
      ]) {
        if (isClearForProp(lx, ly, 58)) {
          drawBakedSceneryProp(tctx, 'library_shelf', lx, ly);
        }
      }
    } else if (this.map.biome === 'russian_bunker') {
      for (const [bx, by] of [
        [5.5 * ts, 9.5 * ts],
        [27.5 * ts, 9.5 * ts],
        [5.5 * ts, 15.5 * ts],
        [27.5 * ts, 15.5 * ts],
      ]) {
        if (isClearForProp(bx, by, 62)) {
          drawBakedSceneryProp(tctx, 'lab_pod', bx, by);
        }
      }
    } else if (this.map.biome === 'creel_attic') {
      for (const [cx, cy] of [
        [9.5 * ts, 8 * ts],
        [24.5 * ts, 8 * ts],
        [9.5 * ts, 16 * ts],
        [24.5 * ts, 16 * ts],
      ]) {
        if (isClearForProp(cx, cy, 62)) {
          drawBakedSceneryProp(tctx, 'creel_table', cx, cy);
        }
      }
    } else if (this.map.biome === 'mirkwood_depths' || this.map.biome === 'lovers_lake_rift') {
      for (const [rx, ry] of [
        [11 * ts, 7 * ts],
        [23 * ts, 7 * ts],
        [11 * ts, 16 * ts],
        [23 * ts, 16 * ts],
      ]) {
        if (isClearForProp(rx, ry, 64)) {
          drawBakedSceneryProp(tctx, 'rift_crack', rx, ry);
        }
      }
    } else if (
      this.map.biome === 'upside_down_town' ||
      this.map.biome === 'dimension_x' ||
      this.map.biome === 'mind_lair'
    ) {
      for (let r = 3; r < h - 3; r += 4) {
        for (let col = 4; col < w - 4; col += 6) {
          if (tiles[r][col] === 7) {
            const wx = col * ts + ts / 2;
            const wy = r * ts + ts / 2;
            if (isClearForProp(wx, wy, 64)) {
              drawBakedSceneryProp(
                tctx,
                (r + col) % 2 === 0 ? 'vine_cluster' : 'rift_crack',
                wx,
                wy
              );
            }
          }
        }
      }
      if (this.map.biome === 'mind_lair' || this.map.biome === 'dimension_x') {
        tctx.save();
        tctx.translate(17 * ts, 12 * ts);
        tctx.strokeStyle =
          this.map.biome === 'dimension_x'
            ? 'rgba(249, 115, 22, 0.34)'
            : 'rgba(225, 29, 72, 0.38)';
        tctx.lineWidth = 3.5;
        tctx.beginPath();
        tctx.arc(0, 0, 4.4 * ts, 0, Math.PI * 2);
        tctx.stroke();
        tctx.lineWidth = 1.8;
        tctx.beginPath();
        tctx.arc(0, 0, 3.1 * ts, 0, Math.PI * 2);
        tctx.stroke();
        tctx.restore();
      }
    }

    this.mapTerrainCanvas = c;
    this.terrainBakedForMapId = this.map.id;

    // Pass 4: Reuse a single minimap canvas to bake crisp 1px-per-tile silhouette
    const mc = this.minimapCanvas || document.createElement('canvas');
    if (mc.width !== w || mc.height !== h) {
      mc.width = w;
      mc.height = h;
    }
    this.minimapCanvas = mc;
    const mctx = mc.getContext('2d')!;
    mctx.clearRect(0, 0, w, h);
    mctx.imageSmoothingEnabled = false;
    for (let r = 0; r < h; r++) {
      for (let col = 0; col < w; col++) {
        const t = tiles[r][col];
        if (t === 1 || t === 3 || t === 8) {
          mctx.fillStyle = biomePalette.minimapWall;
        } else if (t === 6) {
          mctx.fillStyle = biomePalette.minimapWater;
        } else if (t === 7) {
          mctx.fillStyle = this.map.isUpsideDown ? biomePalette.minimapFloor : biomePalette.minimapRift;
        } else if (t === 0 || t === 9 || t === 10 || t === 11) {
          mctx.fillStyle = biomePalette.minimapRoad;
        } else {
          mctx.fillStyle = biomePalette.minimapFloor;
        }
        mctx.fillRect(col, r, 1, 1);
      }
    }
    this.minimapTerrainUrl = mc.toDataURL();
  }

  private spawnEnemy(
    spawnId: string,
    kind: EnemyKind,
    x: number,
    y: number,
    isBoss: boolean
  ): EnemyRuntime {
    const configs: Record<
      EnemyKind,
      { name: string; hp: number; speed: number; damage: number; radius: number; xp: number; windup: number }
    > = {
      demodog: { name: 'Demodog', hp: 72, speed: 128, damage: 13, radius: 16, xp: 34, windup: 0.42 },
      demobat: { name: 'Demobat', hp: 54, speed: 145, damage: 11, radius: 15, xp: 30, windup: 0.46 },
      thrall: { name: 'Controlado por Vecna', hp: 82, speed: 94, damage: 15, radius: 16, xp: 45, windup: 0.58 },
      mind_vine: { name: 'Esporo da Colmeia', hp: 90, speed: 0, damage: 14, radius: 18, xp: 40, windup: 0.65 },
      demogorgon: { name: 'Demogorgon', hp: 165, speed: 105, damage: 21, radius: 22, xp: 85, windup: 0.6 },
      alpha_demogorgon: {
        name: 'Demogorgon Alfa',
        hp: 420,
        speed: 118,
        damage: 24,
        radius: 28,
        xp: 260,
        windup: 0.62,
      },
      vecna: {
        name: 'Vecna (Sujeito 001)',
        hp: 680,
        speed: 98,
        damage: 26,
        radius: 30,
        xp: 600,
        windup: 0.68,
      },
      mist_hound: {
        name: 'Cão da Névoa',
        hp: 105,
        speed: 154,
        damage: 17,
        radius: 16,
        xp: 58,
        windup: 0.38,
      },
      bunker_sentry: {
        name: 'Sentinela do Bunker',
        hp: 120,
        speed: 62,
        damage: 18,
        radius: 16,
        xp: 64,
        windup: 0.54,
      },
      spore_spider: {
        name: 'Aranha de Esporos',
        hp: 128,
        speed: 124,
        damage: 19,
        radius: 17,
        xp: 72,
        windup: 0.5,
      },
      crimson_demogorgon: {
        name: 'Demogorgon Carmesim',
        hp: 460,
        speed: 122,
        damage: 25,
        radius: 26,
        xp: 320,
        windup: 0.58,
      },
      henry_echo: {
        name: 'Eco de Henry (001)',
        hp: 510,
        speed: 106,
        damage: 25,
        radius: 24,
        xp: 360,
        windup: 0.62,
      },
    };

    const cfg = configs[kind];
    const diffMults = getDifficultyMultipliers(this.save.difficulty, this.save.ngPlusCycle);
    const scaledHp = Math.max(20, Math.round(cfg.hp * diffMults.enemyHpMult));
    const scaledDmg = Math.max(5, Math.round(cfg.damage * diffMults.enemyDamageMult));
    const scaledXp = Math.max(10, Math.round(cfg.xp * diffMults.xpMult));
    return {
      id: `${spawnId}_${this.nextEntityId++}`,
      spawnId,
      kind,
      name: cfg.name,
      isBoss,
      x,
      y,
      vx: 0,
      vy: 0,
      homeX: x,
      homeY: y,
      radius: cfg.radius,
      hp: scaledHp,
      maxHp: scaledHp,
      speed: cfg.speed,
      damage: scaledDmg,
      xpReward: scaledXp,
      state: 'idle',
      stateTimer: 0,
      attackCooldown: 0.6 + Math.random() * 0.7,
      windupDuration: cfg.windup,
      targetX: x,
      targetY: y,
      facing: 'down',
      walkPhase: Math.random() * Math.PI * 2,
      hitFlashTimer: 0,
      koTimer: 0,
      bossPhase: 1,
      orbitSign: Math.random() > 0.5 ? 1 : -1,
      hasAttackToken: false,
      stunTimer: 0,
    };
  }

  private loop = (ts: number): void => {
    this.rafId = null;
    if (!this.running) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const rawDt = (ts - this.lastTimestamp) / 1000;
    this.lastTimestamp = ts;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.worldTime += dt;

    this.pollGamepad();

    if (this.titleOnlyMode) {
      // TitleScreen is an opaque z-20 key-art view; clear canvas once and stop idle RAF
      if (this.needsPausedRender) {
        this.needsPausedRender = false;
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.ctx.clearRect(0, 0, this.viewW, this.viewH);
      }
    } else if (!this.paused) {
      this.update(dt);
      this.render();
    } else if (this.needsPausedRender) {
      this.needsPausedRender = false;
      this.render();
    }

    this.scheduleNextFrame();
  };

  private update(dt: number): void {
    // Track play time
    this.save.stats.elapsedSeconds += dt;

    // Fade in map transition & lightning
    if (this.mapFadeAlpha > 0) {
      this.mapFadeAlpha = Math.max(0, this.mapFadeAlpha - dt * 2.2);
    }

    if (this.map.isUpsideDown) {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningAlpha = this.reduceFlashing ? 0.1 : 0.42;
        this.lightningCooldown = 4.5 + Math.random() * 6.5;
      }
      if (this.lightningAlpha > 0) {
        this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 1.8);
      }
    } else {
      this.lightningAlpha = 0;
    }

    // Trauma shake decay (always runs in real dt even during hitstop)
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dt * 1.9);
    }

    // Trailing damage ghost HP bar
    if (this.player.ghostHp > this.player.hp) {
      this.player.ghostHp = Math.max(this.player.hp, this.player.ghostHp - dt * 42);
    } else {
      this.player.ghostHp = this.player.hp;
    }

    // Hit flash timers tick in real dt
    if (this.player.hitFlashTimer > 0) this.player.hitFlashTimer -= dt;
    for (const e of this.enemies) {
      if (e.hitFlashTimer > 0) e.hitFlashTimer -= dt;
    }

    // Defeat final beat before modal
    if (this.pendingDefeat) {
      this.defeatBeatTimer -= dt;
      this.updateParticles(dt);
      if (this.defeatBeatTimer <= 0) {
        this.pendingDefeat = false;
        this.finishRun('defeat');
      }
      return;
    }

    // Hitstop freeze frame (pauses sim physics briefly on heavy impact!)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticles(dt);
      return;
    }

    // Input buffers decay
    if (this.attackBuffer > 0) this.attackBuffer -= dt;
    if (this.dodgeBuffer > 0) this.dodgeBuffer -= dt;
    if (this.specialBuffer > 0) this.specialBuffer -= dt;
    if (this.interactBuffer > 0) this.interactBuffer -= dt;

    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Ambient Upside Down spores / Hawkins mist motes scaled by graphics quality preset
    const qPreset = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality];
    if (
      Math.random() <
      (this.map.isUpsideDown ? 0.52 : 0.2) *
        qPreset.ambientMoteRateMultiplier *
        (this.reduceFlashing ? 0.3 : 1)
    ) {
      this.spawnAmbientMote();
    }

    // Smooth damped camera tracking
    const targetCamX = this.player.x - this.viewW / 2;
    const targetCamY = this.player.y - this.viewH / 2;
    const damp = 1 - Math.exp(-8.5 * dt);
    this.camX += (targetCamX - this.camX) * damp;
    this.camY += (targetCamY - this.camY) * damp;
    this.clampCamera();

    // Dynamic combat music crossfade
    const bossAggro = this.enemies.some(
      (e) => e.isBoss && e.state !== 'ko' && Math.hypot(e.x - this.player.x, e.y - this.player.y) < 440
    );
    const aggro = this.enemies.some(
      (e) =>
        e.state !== 'ko' &&
        Math.hypot(e.x - this.player.x, e.y - this.player.y) < (e.isBoss ? 440 : 280)
    );
    synthAudio.setMood(bossAggro ? 'boss' : aggro ? 'combat' : this.map.musicTrack);

    // Smart throttled HUD updates (~4Hz)
    this.hudThrottle -= dt;
    if (this.hudThrottle <= 0) {
      this.hudThrottle = 0.25;
      this.emitHud();
    }
  }

  private clampCamera(): void {
    const mapPxW = this.map.width * this.map.tileSize;
    const mapPxH = this.map.height * this.map.tileSize;
    if (mapPxW <= this.viewW) {
      this.camX = (mapPxW - this.viewW) / 2;
    } else {
      this.camX = Math.max(0, Math.min(mapPxW - this.viewW, this.camX));
    }
    if (mapPxH <= this.viewH) {
      this.camY = (mapPxH - this.viewH) / 2;
    } else {
      this.camY = Math.max(0, Math.min(mapPxH - this.viewH, this.camY));
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    const charId = this.save.activeCharacter;
    const charDef = CHARACTERS[charId];
    const stats = computeCharacterStats(
      charId,
      this.save.characterProgress[charId],
      this.save.inventory,
      this.save.solvedInvestigations
    );

    p.maxHp = stats.maxHp;
    p.maxEnergy = stats.maxEnergy;

    // Timers
    if (p.attackTimer > 0) p.attackTimer -= dt;
    if (p.attackCooldownTimer > 0) p.attackCooldownTimer -= dt;
    if (p.specialCooldownTimer > 0) p.specialCooldownTimer -= dt;
    if (p.dodgeCooldownTimer > 0) p.dodgeCooldownTimer -= dt;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.buffSpeedTimer > 0) p.buffSpeedTimer -= dt;
    if (p.shieldTimer > 0) p.shieldTimer -= dt;
    if (p.curseSlowTimer > 0) p.curseSlowTimer -= dt;
    if (this.meleeSwingArc) {
      this.meleeSwingArc.timer -= dt;
      if (this.meleeSwingArc.timer <= 0) this.meleeSwingArc = null;
    }

    // Exponentially damp squash-and-stretch back to 1
    const sDamp = 1 - Math.exp(-14 * dt);
    p.scaleX += (1 - p.scaleX) * sDamp;
    p.scaleY += (1 - p.scaleY) * sDamp;

    // Passive energy regeneration
    const regenRate = p.buffSpeedTimer > 0 ? 22 : 11;
    p.energy = Math.min(p.maxEnergy, p.energy + regenRate * dt);

    // Compute 8-directional movement vector (Keyboard + Virtual Joystick + Gamepad)
    let ix = this.joyX + this.gamepadMoveX;
    let iy = this.joyY + this.gamepadMoveY;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) iy -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) iy += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) ix -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) ix += 1;

    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }

    // Dodge Roll Execution
    if (this.dodgeBuffer > 0 && p.dodgeCooldownTimer <= 0 && p.energy >= 18) {
      this.dodgeBuffer = 0;
      p.energy -= 18;
      p.dodgeTimer = 0.22;
      p.dodgeCooldownTimer = 0.72;
      p.invulnTimer = 0.34;
      p.scaleX = 1.24;
      p.scaleY = 0.8;
      if (len > 0.15) {
        p.dodgeDirX = ix / Math.max(len, 0.001);
        p.dodgeDirY = iy / Math.max(len, 0.001);
      } else {
        p.dodgeDirX = Math.cos(p.aimAngle);
        p.dodgeDirY = Math.sin(p.aimAngle);
      }
      synthAudio.playSfx('dodge');
      this.spawnParticles(p.x, p.y, 10, charDef.accentColor, 100, true);
      this.emitHud();
    }

    let moveX = 0;
    let moveY = 0;
    if (p.dodgeTimer > 0) {
      p.dodgeTimer -= dt;
      const dashSpeed = stats.speed * 2.55;
      moveX = p.dodgeDirX * dashSpeed * dt;
      moveY = p.dodgeDirY * dashSpeed * dt;
      if (Math.random() < 0.7) {
        this.spawnParticles(p.x, p.y - 6, 1, charDef.accentColor, 20, true);
      }
    } else if (len > 0.08) {
      let spd = stats.speed;
      if (p.buffSpeedTimer > 0) spd *= 1.38;
      if (p.shieldTimer > 0) spd *= 1.18;
      if (p.curseSlowTimer > 0) spd *= 0.62;
      moveX = ix * spd * dt;
      moveY = iy * spd * dt;
      if (!this.gamepadAimActive) {
        p.aimAngle = Math.atan2(iy, ix);
        this.updateFacingFromAngle(p.aimAngle);
      }
      p.walkPhase += Math.hypot(moveX, moveY) * 0.11;
      synthAudio.playSfx('footstep');
    }

    const res = resolveCircleTileMovement(this.map, p.x, p.y, moveX, moveY, 13);
    p.x = res.x;
    p.y = res.y;

    const useSoftAutoAim = this.worldTime - this.lastPointerAimTime > 0.45;

    // Primary Attack
    if (this.attackBuffer > 0 && p.attackCooldownTimer <= 0 && p.dodgeTimer <= 0) {
      this.attackBuffer = 0;
      p.attackCooldownTimer = stats.attackCooldown;
      p.attackTimer = 0.18;
      p.scaleX = 1.15;
      p.scaleY = 0.88;
      if (useSoftAutoAim) {
        p.aimAngle = resolveAutoAimAngle(
          p.x,
          p.y,
          p.aimAngle,
          this.enemies,
          stats.attackRange + 75
        );
        this.updateFacingFromAngle(p.aimAngle);
      }
      this.performPrimaryAttack(charDef.attackStyle, stats, charDef.accentColor);
    }

    // Special Ability
    if (
      this.specialBuffer > 0 &&
      p.specialCooldownTimer <= 0 &&
      p.energy >= stats.specialEnergyCost
    ) {
      this.specialBuffer = 0;
      p.energy -= stats.specialEnergyCost;
      p.specialCooldownTimer = stats.specialCooldown;
      p.attackTimer = 0.25;
      p.scaleX = 0.84;
      p.scaleY = 1.22;
      if (useSoftAutoAim) {
        p.aimAngle = resolveAutoAimAngle(
          p.x,
          p.y,
          p.aimAngle,
          this.enemies,
          Math.max(260, stats.attackRange + 85)
        );
        this.updateFacingFromAngle(p.aimAngle);
      }
      this.performSpecialAbility(charId, stats, charDef.accentColor);
      this.emitHud();
    }

    // Interact with nearby NPC / Document / Puzzle / Chest / Checkpoint / Anchor / Portal
    if (this.interactBuffer > 0) {
      this.interactBuffer = 0;
      this.handleInteraction();
    }

    // Check Portal Crossing
    for (const portal of this.map.portals) {
      if (
        Math.abs(p.x - portal.x) < portal.width * 0.5 &&
        Math.abs(p.y - portal.y) < portal.height * 0.5
      ) {
        if (portal.requiredFlag && !this.save.flags[portal.requiredFlag]) {
          // Gently nudge back through tile collision so player can never be shoved into a wall
          const pushAngle = Math.atan2(p.y - portal.y, p.x - portal.x);
          const pushed = resolveCircleTileMovement(
            this.map,
            p.x,
            p.y,
            Math.cos(pushAngle) * 28,
            Math.sin(pushAngle) * 28,
            13
          );
          p.x = pushed.x;
          p.y = pushed.y;
          synthAudio.playSfx('puzzle_fail');
          this.callbacks.onNotice(portal.lockedMessage || 'Área bloqueada.', 'warning');
        } else {
          this.loadMap(portal.targetMap, portal.targetX, portal.targetY, true);
          synthAudio.playSfx('portal');
          this.callbacks.onSoundCue?.('portal');
          this.callbacks.onNotice(`Entrando em: ${GAME_MAPS[portal.targetMap].name}`, 'info');
          break;
        }
      }
    }
  }

  private performPrimaryAttack(
    style: 'psychic' | 'melee' | 'ranged' | 'shotgun' | 'gadget',
    stats: ReturnType<typeof computeCharacterStats>,
    accent: string
  ): void {
    const p = this.player;
    const angle = p.aimAngle;

    if (style === 'melee') {
      synthAudio.playSfx('attack_melee');
      this.meleeSwingArc = {
        angle,
        timer: 0.16,
        maxTimer: 0.16,
        color: accent,
        radius: stats.attackRange,
      };
      this.spawnParticles(
        p.x + Math.cos(angle) * 32,
        p.y + Math.sin(angle) * 32,
        7,
        '#fde68a',
        110,
        true
      );
      for (const e of this.enemies) {
        if (e.state === 'ko') continue;
        const dist = Math.hypot(e.x - p.x, e.y - p.y);
        if (dist <= stats.attackRange + e.radius) {
          const angToEnemy = Math.atan2(e.y - p.y, e.x - p.x);
          const diff = Math.abs(Math.atan2(Math.sin(angToEnemy - angle), Math.cos(angToEnemy - angle)));
          if (diff < 1.15 || dist < 38) {
            this.damageEnemy(e, stats.attack, stats.critChance, 1, Math.cos(angToEnemy) * 210, Math.sin(angToEnemy) * 210);
          }
        }
      }
    } else if (style === 'shotgun') {
      synthAudio.playSfx('attack_shot');
      this.trauma = Math.min(1, this.trauma + 0.16);
      const pellets = 4;
      const pelletSpeed = 480;
      const pelletLife = computeProjectileMaxLife(stats.attackRange, pelletSpeed);
      for (let i = 0; i < pellets; i++) {
        const spread = (i - (pellets - 1) / 2) * 0.105;
        const a = angle + spread;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * pelletSpeed,
          vy: Math.sin(a) * pelletSpeed,
          radius: 5,
          damage: Math.round(stats.attack * 0.48),
          color: '#fde68a',
          glowColor: accent,
          life: 0,
          maxLife: pelletLife,
          kind: 'shotgun',
          defenseFactor: 0.25,
        });
      }
      this.spawnParticles(p.x + Math.cos(angle) * 20, p.y + Math.sin(angle) * 20, 8, '#fbbf24', 150, true);
    } else if (style === 'psychic') {
      synthAudio.playSfx('attack_psychic');
      const speed = 390;
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        x: p.x + Math.cos(angle) * 20,
        y: p.y + Math.sin(angle) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 10,
        damage: stats.attack,
        color: '#fda4af',
        glowColor: '#e11d48',
        life: 0,
        maxLife: computeProjectileMaxLife(stats.attackRange, speed),
        piercing: true,
        kind: 'psychic',
        hitIds: new Set(),
      });
    } else if (style === 'gadget') {
      synthAudio.playSfx('attack_psychic');
      const speed = 380;
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        x: p.x + Math.cos(angle) * 18,
        y: p.y + Math.sin(angle) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 9,
        damage: stats.attack,
        color: '#bae6fd',
        glowColor: '#38bdf8',
        life: 0,
        maxLife: computeProjectileMaxLife(stats.attackRange, speed),
        kind: 'sonic',
      });
    } else {
      // Ranged slingshot (Max / Lucas) — honors each character's distinct attackRange
      synthAudio.playSfx('attack_shot');
      const speed = 470;
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        x: p.x + Math.cos(angle) * 18,
        y: p.y + Math.sin(angle) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 6,
        damage: stats.attack,
        color: '#ffffff',
        glowColor: accent,
        life: 0,
        maxLife: computeProjectileMaxLife(stats.attackRange, speed),
        kind: 'slingshot',
      });
    }
  }

  private performSpecialAbility(
    charId: CharacterId,
    stats: ReturnType<typeof computeCharacterStats>,
    accent: string
  ): void {
    const p = this.player;
    synthAudio.playSfx('special');
    this.trauma = Math.min(1, this.trauma + 0.34);

    if (charId === 'eleven') {
      // 360 Telekinetic Shockwave + Stun
      this.spawnParticles(p.x, p.y, 28, '#f43f5e', 240, true);
      // Visual expanding shockwave ring (damage is applied deterministically below)
      this.hazards.push({
        id: this.nextEntityId++,
        x: p.x,
        y: p.y,
        radius: 20,
        maxRadius: 170,
        warningTimer: 0,
        activeTimer: 0.3,
        damage: 0,
        color: '#e11d48',
        kind: 'sonic_trap',
        fromPlayer: true,
      });
      for (const e of this.enemies) {
        if (e.state === 'ko') continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= 185) {
          const a = Math.atan2(e.y - p.y, e.x - p.x);
          e.stunTimer = 1.25;
          this.damageEnemy(
            e,
            stats.attack * 1.65 + stats.specialPowerBonus,
            stats.critChance + 0.15,
            1,
            Math.cos(a) * 320,
            Math.sin(a) * 320
          );
        }
      }
      this.spawnFloatingText(p.x, p.y - 28, 'CHOQUE TELECINÉTICO!', '#fda4af');
    } else if (charId === 'steve') {
      // 360 Whirlwind Nail Bat + Protective Shield (with forward pace boost)
      p.shieldTimer = 4.5;
      this.meleeSwingArc = { angle: p.aimAngle, timer: 0.28, maxTimer: 0.28, color: '#f59e0b', radius: 138 };
      this.spawnParticles(p.x, p.y, 24, '#fbbf24', 190, true);
      for (const e of this.enemies) {
        if (e.state === 'ko') continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= 152) {
          const a = Math.atan2(e.y - p.y, e.x - p.x);
          this.damageEnemy(
            e,
            stats.attack * 1.85 + stats.specialPowerBonus,
            stats.critChance + 0.12,
            1,
            Math.cos(a) * 300,
            Math.sin(a) * 300
          );
        }
      }
      this.spawnFloatingText(p.x, p.y - 28, 'ESCUDO PROTETOR!', '#fde68a');
    } else if (charId === 'max') {
      // Cassette Tape Surge: speed boost, clears Vecna curse, burst heal + sonic pulse
      p.buffSpeedTimer = 6.0;
      p.curseSlowTimer = 0;
      p.hp = Math.min(p.maxHp, p.hp + 18);
      this.spawnParticles(p.x, p.y, 24, '#fb7185', 180, true);
      for (const e of this.enemies) {
        if (e.state === 'ko') continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= 155) {
          this.damageEnemy(e, stats.attack + stats.specialPowerBonus, stats.critChance, 1, 0, 0);
        }
      }
      this.spawnFloatingText(p.x, p.y - 28, 'FITA CASSETE ATIVA!', '#fda4af');
    } else if (charId === 'dustin') {
      // Deploy deterministic Sonic Electric Trap at player position
      this.hazards.push({
        id: this.nextEntityId++,
        x: p.x,
        y: p.y,
        radius: 135,
        maxRadius: 135,
        warningTimer: 0,
        activeTimer: 3.6,
        damage: Math.round((stats.attack * 1.35 + stats.specialPowerBonus) * 0.52),
        color: '#38bdf8',
        kind: 'sonic_trap',
        fromPlayer: true,
        tickCooldown: 0.08,
      });
      this.spawnParticles(p.x, p.y, 20, '#38bdf8', 160, true);
      this.spawnFloatingText(p.x, p.y - 28, 'ARMADILHA SÔNICA!', '#7dd3fc');
    } else if (charId === 'lucas') {
      // 3 Piercing Firework Rockets
      for (let i = -1; i <= 1; i++) {
        const a = p.aimAngle + i * 0.2;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 470,
          vy: Math.sin(a) * 470,
          radius: 9,
          damage: Math.round(stats.attack * 1.45 + stats.specialPowerBonus),
          color: '#fef08a',
          glowColor: '#34d399',
          life: 0,
          maxLife: 0.85,
          piercing: true,
          kind: 'firework',
          hitIds: new Set(),
        });
      }
      this.spawnFloatingText(p.x, p.y - 28, 'DISPARO EXPLOSIVO!', '#6ee7b7');
    } else if (charId === 'nancy') {
      // Concentrated Armor-Piercing Shotgun Fan
      for (let i = -2; i <= 2; i++) {
        const a = p.aimAngle + i * 0.1;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 540,
          vy: Math.sin(a) * 540,
          radius: 6,
          damage: Math.round(stats.attack * 0.85 + stats.specialPowerBonus * 0.45),
          color: '#f5d0fe',
          glowColor: accent,
          life: 0,
          maxLife: 0.6,
          piercing: true,
          kind: 'shotgun',
          hitIds: new Set(),
          defenseFactor: 0.28,
        });
      }
      this.spawnFloatingText(p.x, p.y - 28, 'RAJADA INVESTIGATIVA!', '#e9d5ff');
    }
  }

  private handleInteraction(): void {
    const target = this.findNearestInteractable(96);
    if (!target) return;

    if (target.kind === 'npc' || target.kind === 'lore_prop') {
      if (target.dialogueId) {
        synthAudio.playSfx('interact');
        this.callbacks.onOpenDialogue(target.dialogueId);
      }
    } else if (target.kind === 'checkpoint') {
      this.player.hp = this.player.maxHp;
      this.player.energy = this.player.maxEnergy;
      this.player.curseSlowTimer = 0;
      this.spawnParticles(target.x, target.y - 10, 22, '#34d399', 120, true);
      synthAudio.playSfx('interact');
      this.callbacks.onSoundCue?.('checkpoint');
      this.persistAutoSave();
      this.callbacks.onNotice('Checkpoint ativado! Vida, Energia e progresso salvos.', 'success');
    } else if (target.kind === 'chest') {
      if (this.save.openedChests.includes(target.id)) {
        this.callbacks.onNotice('Este baú já foi saqueado.', 'info');
        return;
      }
      this.save.openedChests = [...this.save.openedChests, target.id];
      if (target.itemId) {
        this.save.inventory = addItemToInventory(
          this.save.inventory,
          target.itemId,
          target.itemQty || 1
        );
        // Bonus workshop material in every supply chest to fuel crafting & upgrades
        const chestMatPool = ['scrap_metal', 'alkaline_battery', 'magnetic_tape'];
        const bonusMatId = chestMatPool[this.save.openedChests.length % chestMatPool.length];
        this.save.inventory = addItemToInventory(this.save.inventory, bonusMatId, 1);
        const itemDef = ITEM_CATALOG[target.itemId];
        const bonusMatDef = ITEM_CATALOG[bonusMatId];
        this.spawnParticles(target.x, target.y, 18, '#fbbf24', 130, true);
        this.spawnFloatingText(
          target.x,
          target.y - 26,
          `+${itemDef?.name || target.itemId}`,
          '#fde68a',
          false
        );
        synthAudio.playSfx('pickup');
        this.callbacks.onSoundCue?.('item_pickup');
        this.persistAutoSave();
        this.callbacks.onNotice(
          `Coletado: ${itemDef?.name || target.itemId} x${target.itemQty || 1} (+1 ${bonusMatDef?.name || 'Material'})`,
          'success'
        );
      }
    } else if (target.kind === 'document' && target.documentId) {
      if (!this.save.collectedDocuments.includes(target.documentId)) {
        this.save.collectedDocuments = [...this.save.collectedDocuments, target.documentId];
        this.grantPartyXp(35);
        synthAudio.playSfx('interact');
        this.persistAutoSave();
      } else {
        synthAudio.playSfx('interact');
      }
      this.callbacks.onOpenDocument(target.documentId);
    } else if (target.kind === 'puzzle' && target.puzzleId) {
      if (this.save.solvedPuzzles.includes(target.puzzleId)) {
        this.callbacks.onNotice('Este enigma já foi resolvido.', 'info');
        return;
      }
      synthAudio.playSfx('interact');
      this.callbacks.onOpenPuzzle(target.puzzleId);
    } else if (target.kind === 'anchor' && target.flagToSet) {
      if (this.save.flags[target.flagToSet]) {
        this.callbacks.onNotice('Esta Âncora Psíquica já foi purificada.', 'info');
        return;
      }
      this.save.flags = { ...this.save.flags, [target.flagToSet]: true };
      this.grantPartyXp(65);
      this.trauma = Math.min(1, this.trauma + 0.45);
      this.spawnParticles(target.x, target.y - 12, 30, '#38bdf8', 200, true);
      synthAudio.playSfx('puzzle_ok');
      this.callbacks.onSoundCue?.('puzzle_ok');
      const count =
        (this.save.flags.anchor_1 ? 1 : 0) +
        (this.save.flags.anchor_2 ? 1 : 0) +
        (this.save.flags.anchor_3 ? 1 : 0);
      this.save.chapter = computeCampaignChapter(
        this.save.flags,
        this.save.solvedPuzzles,
        this.save.defeatedBosses,
        this.save.collectedDocuments,
        this.save.chapter
      );
      if (count >= 3) {
        this.callbacks.onNotice(
          'Todas as 3 Âncoras Psíquicas purificadas! O escudo de Vecna caiu!',
          'success'
        );
      } else {
        this.callbacks.onNotice(`Âncora Psíquica purificada (${count}/3)!`, 'success');
      }
      this.persistAutoSave();
    } else if (target.kind === 'dynamic_rift') {
      const prevCleared = this.save.clearedRifts || [];
      if (prevCleared.includes(target.id)) {
        this.callbacks.onNotice('Esta Fenda Dinâmica já foi selada.', 'info');
        return;
      }
      this.save.clearedRifts = [...prevCleared, target.id];
      this.save.inventory = addItemToInventory(this.save.inventory, 'dimension_shard', 1);
      this.save.inventory = addItemToInventory(this.save.inventory, 'rift_crystal', 1);
      this.save.stats.score += 550;
      this.save.stats.bestScore = Math.max(this.save.stats.bestScore, this.save.stats.score);
      this.grantPartyXp(140);
      this.trauma = Math.min(1, this.trauma + 0.48);
      this.spawnParticles(target.x, target.y - 10, 32, '#f97316', 210, true);
      this.spawnFloatingText(target.x, target.y - 28, 'FENDA SELADA! +Fragmento X', '#fde047', true);
      synthAudio.playSfx('puzzle_ok');
      this.callbacks.onSoundCue?.('puzzle_ok');
      this.callbacks.onNotice(
        `Fenda Dinâmica purificada (${this.save.clearedRifts.length}/5)! +1 Fragmento da Dimensão X e +1 Cristal de Fenda.`,
        'success'
      );
      this.persistAutoSave();
    }
    this.emitHud();
  }

  private updateEnemies(dt: number): void {
    const p = this.player;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      if (e.state === 'ko') {
        e.koTimer -= dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vx *= Math.exp(-6 * dt);
        e.vy *= Math.exp(-6 * dt);
        if (e.koTimer <= 0) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        const mv = resolveCircleTileMovement(this.map, e.x, e.y, e.vx * dt, e.vy * dt, e.radius);
        e.x = mv.x;
        e.y = mv.y;
        continue;
      }

      if (e.attackCooldown > 0) e.attackCooldown -= dt;

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      const angToPlayer = Math.atan2(dy, dx);

      // Boss & Sub-Boss phase transitions with crisp readable roar beat
      if (
        (e.kind === 'alpha_demogorgon' || e.kind === 'crimson_demogorgon') &&
        e.hp < e.maxHp * 0.5 &&
        e.bossPhase === 1
      ) {
        e.bossPhase = 2;
        e.state = 'recover';
        e.stateTimer = 0.55;
        e.hasAttackToken = false;
        this.trauma = Math.min(1, this.trauma + 0.5);
        this.spawnParticles(
          e.x,
          e.y,
          26,
          e.kind === 'crimson_demogorgon' ? '#f97316' : '#f43f5e',
          190,
          true
        );
        this.spawnFloatingText(
          e.x,
          e.y - 36,
          e.kind === 'crimson_demogorgon' ? 'FASE 2 — FÚRIA CARMESIM!' : 'FASE 2 — FÚRIA ALFA!',
          '#f43f5e',
          true
        );
        synthAudio.playSfx('clock_chime');
        this.callbacks.onSoundCue?.('boss_phase');
      } else if (e.kind === 'henry_echo' && e.hp < e.maxHp * 0.5 && e.bossPhase === 1) {
        e.bossPhase = 2;
        e.state = 'recover';
        e.stateTimer = 0.55;
        e.hasAttackToken = false;
        this.trauma = Math.min(1, this.trauma + 0.5);
        this.spawnParticles(e.x, e.y, 28, '#c026d3', 195, true);
        this.spawnFloatingText(e.x, e.y - 38, 'FASE 2 — ECO DE 001!', '#f0abfc', true);
        synthAudio.playSfx('clock_chime');
        this.callbacks.onSoundCue?.('clock_chime');
      } else if (e.kind === 'vecna') {
        if (e.hp < e.maxHp * 0.66 && e.bossPhase === 1) {
          e.bossPhase = 2;
          e.state = 'recover';
          e.stateTimer = 0.55;
          e.hasAttackToken = false;
          this.trauma = Math.min(1, this.trauma + 0.55);
          this.spawnParticles(e.x, e.y, 28, '#e11d48', 200, true);
          this.spawnFloatingText(e.x, e.y - 42, 'FASE 2 — O RELÓGIO BADALA!', '#f43f5e', true);
          synthAudio.playSfx('clock_chime');
          this.callbacks.onSoundCue?.('clock_chime');
        } else if (e.hp < e.maxHp * 0.33 && e.bossPhase === 2) {
          e.bossPhase = 3;
          e.state = 'recover';
          e.stateTimer = 0.6;
          e.hasAttackToken = false;
          this.trauma = Math.min(1, this.trauma + 0.7);
          this.spawnParticles(e.x, e.y, 34, '#fda4af', 220, true);
          this.spawnFloatingText(e.x, e.y - 42, 'FASE 3 — TEMPESTADE RUBRA!', '#fda4af', true);
          synthAudio.playSfx('clock_chime');
          this.callbacks.onSoundCue?.('boss_phase');
        }
      }

      const aggroRadius = e.isBoss ? 480 : 320;
      if (dist > aggroRadius && e.state === 'idle') {
        continue;
      }

      // Distinct AI Behavior Policies per Enemy Archetype
      if (e.state === 'windup') {
        e.stateTimer -= dt;
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.stateTimer <= 0) {
          this.executeEnemyAttack(e, angToPlayer);
        }
      } else if (e.state === 'attack') {
        e.stateTimer -= dt;
        const mv = resolveCircleTileMovement(this.map, e.x, e.y, e.vx * dt, e.vy * dt, e.radius);
        e.x = mv.x;
        e.y = mv.y;
        e.walkPhase += Math.hypot(e.vx * dt, e.vy * dt) * 0.12;
        if (dist < e.radius + 16) {
          this.damagePlayer(e.damage, Math.cos(angToPlayer) * 180, Math.sin(angToPlayer) * 180);
        }
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 0.42;
          e.hasAttackToken = false;
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        e.vx *= Math.exp(-7 * dt);
        e.vy *= Math.exp(-7 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'chase';
        }
      } else {
        // Movement Policy by Archetype
        let moveVx = 0;
        let moveVy = 0;

        if (e.kind === 'mind_vine') {
          // Policy 1: Stationary Area-Denial Hazard Turret
          if (dist < 280 && e.attackCooldown <= 0 && canAcquireAttackToken(this.enemies, 3)) {
            this.beginEnemyWindup(e, p.x, p.y);
          }
        } else if (e.kind === 'thrall' || e.kind === 'bunker_sentry') {
          // Policy 2: Ranged Psychic Kiter / Armored Bunker Sentry
          if (dist < 130) {
            moveVx = -Math.cos(angToPlayer) * e.speed * 0.85;
            moveVy = -Math.sin(angToPlayer) * e.speed * 0.85;
          } else if (dist > 245) {
            moveVx = Math.cos(angToPlayer) * e.speed;
            moveVy = Math.sin(angToPlayer) * e.speed;
          } else {
            moveVx = Math.cos(angToPlayer + (Math.PI / 2) * e.orbitSign) * e.speed * 0.55;
            moveVy = Math.sin(angToPlayer + (Math.PI / 2) * e.orbitSign) * e.speed * 0.55;
          }
          if (dist < 310 && e.attackCooldown <= 0 && canAcquireAttackToken(this.enemies, 3)) {
            this.beginEnemyWindup(e, p.x, p.y);
          }
        } else if (e.kind === 'demobat' || e.kind === 'spore_spider') {
          // Policy 3: Swooping Orbiter / Spore Flanker
          const ideal = e.kind === 'spore_spider' ? 155 : 135;
          const radial = dist > ideal ? 0.55 : -0.35;
          const tangent = angToPlayer + (Math.PI / 2) * e.orbitSign;
          moveVx = (Math.cos(angToPlayer) * radial + Math.cos(tangent) * 0.85) * e.speed;
          moveVy = (Math.sin(angToPlayer) * radial + Math.sin(tangent) * 0.85) * e.speed;
          const attackDist = e.kind === 'spore_spider' ? 235 : 185;
          if (dist < attackDist && e.attackCooldown <= 0 && canAcquireAttackToken(this.enemies, 3)) {
            this.beginEnemyWindup(e, p.x, p.y);
          }
        } else if (e.kind === 'vecna' || e.kind === 'henry_echo') {
          // Policy 4: Psychic Boss / Sub-Boss — hovers at mid-range, casts bolts & clock curses
          if (dist > 220) {
            moveVx = Math.cos(angToPlayer) * e.speed;
            moveVy = Math.sin(angToPlayer) * e.speed;
          } else if (dist < 120) {
            moveVx = -Math.cos(angToPlayer) * e.speed * 0.65;
            moveVy = -Math.sin(angToPlayer) * e.speed * 0.65;
          } else {
            moveVx = Math.cos(angToPlayer + (Math.PI / 2) * e.orbitSign) * e.speed * 0.5;
            moveVy = Math.sin(angToPlayer + (Math.PI / 2) * e.orbitSign) * e.speed * 0.5;
          }
          if (e.attackCooldown <= 0) {
            this.beginEnemyWindup(e, p.x, p.y);
          }
        } else {
          // Policy 5: Chaser / Heavy Lunge Charger (Demodog, Mist Hound, Demogorgon, Alpha, Crimson)
          moveVx = Math.cos(angToPlayer) * e.speed;
          moveVy = Math.sin(angToPlayer) * e.speed;
          const attackDist = e.kind === 'demodog' || e.kind === 'mist_hound' ? 150 : 172;
          if (dist < attackDist && e.attackCooldown <= 0 && (e.isBoss || canAcquireAttackToken(this.enemies, 3))) {
            this.beginEnemyWindup(e, p.x, p.y);
          }
        }

        const mv = resolveCircleTileMovement(this.map, e.x, e.y, moveVx * dt, moveVy * dt, e.radius);
        e.x = mv.x;
        e.y = mv.y;
        e.walkPhase += Math.hypot(moveVx * dt, moveVy * dt) * 0.1;
      }
    }
  }

  private beginEnemyWindup(e: EnemyRuntime, tx: number, ty: number): void {
    e.state = 'windup';
    e.stateTimer = e.windupDuration;
    e.targetX = tx;
    e.targetY = ty;
    e.hasAttackToken = true;
    synthAudio.playSfx('telegraph');
    if (this.worldTime - this.lastTelegraphCueAt > 2.2) {
      this.lastTelegraphCueAt = this.worldTime;
      this.callbacks.onSoundCue?.('telegraph');
    }
  }

  private executeEnemyAttack(e: EnemyRuntime, angToPlayer: number): void {
    const p = this.player;
    const aimToTarget = Math.atan2(e.targetY - e.y, e.targetX - e.x);

    if (e.kind === 'mind_vine') {
      // Expanding toxic spore hazard ring
      this.hazards.push({
        id: this.nextEntityId++,
        x: e.x,
        y: e.y,
        radius: 18,
        maxRadius: 115,
        warningTimer: 0.45,
        initialWarning: 0.45,
        activeTimer: 0.35,
        damage: e.damage,
        color: '#f43f5e',
        kind: 'spore_ring',
      });
      e.attackCooldown = 2.4;
      e.state = 'recover';
      e.stateTimer = 0.45;
      e.hasAttackToken = false;
    } else if (e.kind === 'thrall') {
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: false,
        x: e.x,
        y: e.y,
        vx: Math.cos(aimToTarget) * 300,
        vy: Math.sin(aimToTarget) * 300,
        radius: 8,
        damage: e.damage,
        color: '#fda4af',
        glowColor: '#e11d48',
        life: 0,
        maxLife: 1.4,
        kind: 'vecna_bolt',
      });
      e.attackCooldown = 1.9;
      e.state = 'recover';
      e.stateTimer = 0.4;
      e.hasAttackToken = false;
    } else if (e.kind === 'bunker_sentry') {
      // Twin laser burst
      for (const offset of [-0.1, 0.1]) {
        const a = aimToTarget + offset;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: false,
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * 355,
          vy: Math.sin(a) * 355,
          radius: 7,
          damage: Math.round(e.damage * 0.85),
          color: '#fef08a',
          glowColor: '#ef4444',
          life: 0,
          maxLife: 1.45,
          kind: 'vecna_bolt',
        });
      }
      e.attackCooldown = 1.85;
      e.state = 'recover';
      e.stateTimer = 0.42;
      e.hasAttackToken = false;
    } else if (e.kind === 'spore_spider') {
      // Fires toxic venom orb + drops spore hazard at target
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: false,
        x: e.x,
        y: e.y,
        vx: Math.cos(aimToTarget) * 320,
        vy: Math.sin(aimToTarget) * 320,
        radius: 8,
        damage: e.damage,
        color: '#f0abfc',
        glowColor: '#a855f7',
        life: 0,
        maxLife: 1.3,
        kind: 'vecna_bolt',
      });
      this.hazards.push({
        id: this.nextEntityId++,
        x: p.x,
        y: p.y,
        radius: 68,
        maxRadius: 68,
        warningTimer: 0.65,
        initialWarning: 0.65,
        activeTimer: 0.3,
        damage: Math.round(e.damage * 0.85),
        color: '#a855f7',
        kind: 'spore_ring',
      });
      e.attackCooldown = 2.1;
      e.state = 'recover';
      e.stateTimer = 0.45;
      e.hasAttackToken = false;
    } else if (e.kind === 'henry_echo') {
      const roll = Math.random();
      if (e.bossPhase >= 2 && roll < 0.5) {
        synthAudio.playSfx('clock_chime');
        this.callbacks.onSoundCue?.('clock_chime');
        this.hazards.push({
          id: this.nextEntityId++,
          x: p.x,
          y: p.y,
          radius: 86,
          maxRadius: 86,
          warningTimer: 0.72,
          initialWarning: 0.72,
          activeTimer: 0.36,
          damage: e.damage,
          color: '#c026d3',
          kind: 'clock_curse',
        });
      } else {
        const bolts = e.bossPhase >= 2 ? 4 : 3;
        for (let i = 0; i < bolts; i++) {
          const spread = (i - (bolts - 1) / 2) * 0.24;
          const a = angToPlayer + spread;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 315,
            vy: Math.sin(a) * 315,
            radius: 8,
            damage: Math.round(e.damage * 0.85),
            color: '#f5d0fe',
            glowColor: '#c026d3',
            life: 0,
            maxLife: 1.5,
            kind: 'vecna_bolt',
          });
        }
      }
      e.attackCooldown = e.bossPhase >= 2 ? 1.5 : 1.85;
      e.state = 'recover';
      e.stateTimer = 0.44;
      e.hasAttackToken = false;
    } else if (e.kind === 'vecna') {
      // Multi-phase Vecna moveset!
      const roll = Math.random();
      if (e.bossPhase >= 3 && roll < 0.45) {
        // Phase 3: 3 well-spaced Crimson Lightning Strikes (center + 2 opposite flank strikes)
        const targets = computeVecnaLightningTargets(p.x, p.y, this.map, this.worldTime * 1.7);
        for (const pt of targets) {
          this.hazards.push({
            id: this.nextEntityId++,
            x: pt.x,
            y: pt.y,
            radius: 62,
            maxRadius: 62,
            warningTimer: 0.72,
            initialWarning: 0.72,
            activeTimer: 0.28,
            damage: e.damage,
            color: '#f43f5e',
            kind: 'lightning_strike',
          });
        }
        this.lightningAlpha = this.reduceFlashing ? 0.08 : 0.35;
      } else if (e.bossPhase >= 2 && roll < 0.78) {
        // Phase 2+: Grandfather Clock Curse Ring (slows + damages if player doesn't dodge out)
        synthAudio.playSfx('clock_chime');
        this.callbacks.onSoundCue?.('clock_chime');
        this.hazards.push({
          id: this.nextEntityId++,
          x: p.x,
          y: p.y,
          radius: 92,
          maxRadius: 92,
          warningTimer: 0.75,
          initialWarning: 0.75,
          activeTimer: 0.4,
          damage: e.damage,
          color: '#e11d48',
          kind: 'clock_curse',
        });
      } else {
        // Phase 1+: Spread of Psychic Tendril Bolts
        const bolts = e.bossPhase === 1 ? 3 : 5;
        for (let i = 0; i < bolts; i++) {
          const spread = (i - (bolts - 1) / 2) * 0.22;
          const a = angToPlayer + spread;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 310,
            vy: Math.sin(a) * 310,
            radius: 9,
            damage: Math.round(e.damage * 0.85),
            color: '#ffe4e6',
            glowColor: '#e11d48',
            life: 0,
            maxLife: 1.6,
            kind: 'vecna_bolt',
          });
        }
      }
      e.attackCooldown = e.bossPhase === 3 ? 1.35 : e.bossPhase === 2 ? 1.65 : 1.95;
      e.state = 'recover';
      e.stateTimer = 0.45;
      e.hasAttackToken = false;
    } else {
      // Lunge / Dive Attack (Demodog, Mist Hound, Demobat, Demogorgon, Alpha, Crimson)
      const lungeSpd =
        e.kind === 'mist_hound'
          ? 425
          : e.kind === 'demodog'
          ? 370
          : e.kind === 'demobat'
          ? 390
          : 345;
      e.vx = Math.cos(aimToTarget) * lungeSpd;
      e.vy = Math.sin(aimToTarget) * lungeSpd;
      e.state = 'attack';
      e.stateTimer = 0.34;
      e.attackCooldown = e.isBoss ? 1.48 : 1.7;

      // Alpha & Crimson Demogorgon Phase 2 adds a ground slam shockwave
      if ((e.kind === 'alpha_demogorgon' || e.kind === 'crimson_demogorgon') && e.bossPhase === 2) {
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.x,
          y: e.y,
          radius: 112,
          maxRadius: 112,
          warningTimer: 0.5,
          initialWarning: 0.5,
          activeTimer: 0.3,
          damage: e.damage,
          color: e.kind === 'crimson_demogorgon' ? '#f97316' : '#ef4444',
          kind: 'spore_ring',
        });
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life += dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.life >= pr.maxLife) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Check solid wall hit
      const tx = Math.floor(pr.x / this.map.tileSize);
      const ty = Math.floor(pr.y / this.map.tileSize);
      if (
        tx < 0 ||
        ty < 0 ||
        tx >= this.map.width ||
        ty >= this.map.height ||
        [1, 3, 8].includes(this.map.tiles[ty][tx])
      ) {
        this.spawnParticles(pr.x, pr.y, 6, pr.glowColor, 90, true);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.fromPlayer) {
        let consumed = false;
        const stats = computeCharacterStats(
          this.save.activeCharacter,
          this.save.characterProgress[this.save.activeCharacter],
          this.save.inventory,
          this.save.solvedInvestigations
        );
        for (const e of this.enemies) {
          if (e.state === 'ko') continue;
          if (pr.hitIds?.has(e.id)) continue;
          if (Math.hypot(e.x - pr.x, e.y - pr.y) <= e.radius + pr.radius) {
            const ang = Math.atan2(pr.vy, pr.vx);
            this.damageEnemy(
              e,
              pr.damage,
              stats.critChance,
              1,
              Math.cos(ang) * 140,
              Math.sin(ang) * 140,
              pr.defenseFactor
            );
            if (pr.piercing && pr.hitIds) {
              pr.hitIds.add(e.id);
            } else {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          this.projectiles.splice(i, 1);
        }
      } else {
        if (Math.hypot(p.x - pr.x, p.y - pr.y) <= 15 + pr.radius) {
          const ang = Math.atan2(pr.vy, pr.vx);
          this.damagePlayer(pr.damage, Math.cos(ang) * 150, Math.sin(ang) * 150);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateHazards(dt: number): void {
    const p = this.player;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.warningTimer > 0) {
        h.warningTimer -= dt;
        if (h.warningTimer <= 0 && h.kind === 'lightning_strike') {
          this.trauma = Math.min(1, this.trauma + 0.28);
          this.spawnParticles(h.x, h.y, 18, '#fda4af', 180, true);
          synthAudio.playSfx('hit');
        }
        continue;
      }

      h.activeTimer -= dt;
      if (h.fromPlayer) {
        // Player sonic trap pulses deterministically every 0.45s and disrupts regular mobs
        if (h.damage > 0) {
          h.tickCooldown = (h.tickCooldown ?? 0.45) - dt;
          if (h.tickCooldown <= 0) {
            h.tickCooldown = 0.45;
            this.spawnParticles(h.x, h.y, 8, '#7dd3fc', 125, true);
            for (const e of this.enemies) {
              if (e.state === 'ko') continue;
              if (Math.hypot(e.x - h.x, e.y - h.y) <= h.maxRadius) {
                if (!e.isBoss) {
                  e.stunTimer = Math.max(e.stunTimer, 0.32);
                }
                this.damageEnemy(e, h.damage, 0.14, 1, 0, 0);
              }
            }
          }
        }
      } else if (!h.hasHitPlayer) {
        if (Math.hypot(p.x - h.x, p.y - h.y) <= h.maxRadius) {
          h.hasHitPlayer = true;
          this.damagePlayer(h.damage, 0, 0);
          if (h.kind === 'clock_curse') {
            p.curseSlowTimer = 3.2;
            this.spawnFloatingText(p.x, p.y - 32, 'TRANSE DE VECNA!', '#fda4af');
          }
        }
      }

      if (h.activeTimer <= 0) {
        this.hazards.splice(i, 1);
      }
    }
  }

  private damageEnemy(
    e: EnemyRuntime,
    baseAttack: number,
    critChance: number,
    mult: number,
    knockX: number,
    knockY: number,
    defenseFactor?: number
  ): void {
    // Vecna shield reduction if 3 psychic anchors aren't all purified yet
    let shieldMult = 1;
    if (e.kind === 'vecna') {
      const purified =
        (this.save.flags.anchor_1 ? 1 : 0) +
        (this.save.flags.anchor_2 ? 1 : 0) +
        (this.save.flags.anchor_3 ? 1 : 0);
      if (purified < 3) {
        shieldMult = 0.45;
        if (!this.vecnaShieldHintShown) {
          this.vecnaShieldHintShown = true;
          this.callbacks.onNotice(
            `Escudo de Vecna ativo (${purified}/3 Âncoras)! Purifique as 3 Âncoras Psíquicas para dano total.`,
            'warning'
          );
        }
      }
    }

    const { damage, isCrit } = calculateDamage({
      baseAttack: baseAttack * shieldMult,
      targetDefense: e.isBoss ? 8 : 3,
      critChance,
      multiplier: mult,
      defenseFactor,
    });

    e.hp = Math.max(0, e.hp - damage);
    e.hitFlashTimer = this.reduceFlashing ? 0 : 0.06;
    const kbFactor = e.isBoss ? 0.28 : 1;
    e.vx += knockX * kbFactor;
    e.vy += knockY * kbFactor;

    this.spawnFloatingText(
      e.x + (Math.random() - 0.5) * 16,
      e.y - 24,
      isCrit ? `${damage}!` : `${damage}`,
      isCrit ? '#fde047' : '#ffffff',
      isCrit
    );
    this.spawnParticles(e.x, e.y - 8, isCrit ? 16 : 9, '#f43f5e', 145, true);
    synthAudio.playSfx('hit');

    if (isCrit || e.hp <= 0) {
      this.hitstopTimer = e.hp <= 0 ? 0.065 : 0.04;
      this.trauma = Math.min(1, this.trauma + (e.hp <= 0 ? 0.36 : 0.22));
    }

    if (e.hp <= 0) {
      e.state = 'ko';
      e.koTimer = 0.42;
      e.hasAttackToken = false;
      synthAudio.playSfx('enemy_die');
      this.spawnParticles(e.x, e.y, 24, '#e11d48', 210, true);

      this.save.stats.enemiesDefeated += 1;
      const prevKills = this.save.enemyKillsByKind || {};
      this.save.enemyKillsByKind = {
        ...prevKills,
        [e.kind]: (prevKills[e.kind] || 0) + 1,
      };
      this.save.stats.score += e.xpReward * 10;
      this.save.stats.bestScore = Math.max(this.save.stats.bestScore, this.save.stats.score);
      this.grantPartyXp(e.xpReward);

      // Material loot drops for Workshop crafting & gear upgrades
      const drops = computeEnemyMaterialDrop(e.kind, e.isBoss);
      for (let dIdx = 0; dIdx < drops.length; dIdx++) {
        const drop = drops[dIdx];
        this.save.inventory = addItemToInventory(this.save.inventory, drop.itemId, drop.qty);
        const matDef = ITEM_CATALOG[drop.itemId];
        if (matDef) {
          this.spawnFloatingText(
            e.x,
            e.y - 26 - dIdx * 16,
            `+${drop.qty} ${matDef.name}`,
            '#93c5fd',
            false
          );
        }
      }

      // Boss & Sub-Boss defeat handling
      if (e.isBoss && e.spawnId.startsWith('boss_')) {
        this.save.flags = { ...this.save.flags, [`${e.spawnId}_defeated`]: true };
        this.save.chapter = computeCampaignChapter(
          this.save.flags,
          this.save.solvedPuzzles,
          this.save.defeatedBosses,
          this.save.collectedDocuments,
          this.save.chapter
        );
        this.persistAutoSave();
        this.callbacks.onNotice('Chefe do Ato II derrotado! O caminho adiante se abriu.', 'success');
      }
      if (e.spawnId === 'boss_heart_vecna') {
        this.save.stats.score += 10000;
        this.save.stats.bestScore = Math.max(this.save.stats.bestScore, this.save.stats.score);
        this.persistAutoSave();
        if (this.save.flags.ending_seal_seen || this.save.flags.ending_sacrifice_seen || this.save.flags.ending_guardian_seen) {
          synthAudio.playSfx('victory');
          this.callbacks.onSoundCue?.('victory');
          this.finishRun('victory');
        } else {
          this.callbacks.onNotice('O Coração parou, mas Hawkins precisa de um destino: escolha uma das três âncoras.', 'warning');
        }
      } else if (e.kind === 'alpha_demogorgon' && e.spawnId !== 'boss_dam_alpha') {
        if (!this.save.defeatedBosses.includes('alpha_demogorgon')) {
          this.save.defeatedBosses = [...this.save.defeatedBosses, 'alpha_demogorgon'];
        }
        this.save.flags = { ...this.save.flags, alpha_demogorgon_defeated: true };
        this.save.chapter = computeCampaignChapter(
          this.save.flags,
          this.save.solvedPuzzles,
          this.save.defeatedBosses,
          this.save.collectedDocuments,
          this.save.chapter
        );
        this.persistAutoSave();
        this.callbacks.onNotice(
          'Demogorgon Alfa derrotado! A fenda para o Mundo Invertido foi aberta!',
          'success'
        );
      } else if (e.kind === 'crimson_demogorgon' && e.isBoss) {
        if (!this.save.defeatedBosses.includes('crimson_demogorgon')) {
          this.save.defeatedBosses = [...this.save.defeatedBosses, 'crimson_demogorgon'];
        }
        this.save.flags = { ...this.save.flags, crimson_demogorgon_defeated: true };
        this.persistAutoSave();
        this.callbacks.onNotice(
          'Sub-chefe Demogorgon Carmesim derrotado! Fragmentos da Dimensão X coletados!',
          'success'
        );
      } else if (e.kind === 'henry_echo' && e.isBoss) {
        if (!this.save.defeatedBosses.includes('henry_echo')) {
          this.save.defeatedBosses = [...this.save.defeatedBosses, 'henry_echo'];
        }
        this.save.flags = { ...this.save.flags, henry_echo_defeated: true };
        this.persistAutoSave();
        this.callbacks.onNotice(
          'Sub-chefe Eco de Henry (001) dissipado! O Sótão Creel foi purificado!',
          'success'
        );
      } else if (e.kind === 'vecna') {
        if (!this.save.defeatedBosses.includes('vecna')) {
          this.save.defeatedBosses = [...this.save.defeatedBosses, 'vecna'];
        }
        this.save.flags = { ...this.save.flags, vecna_defeated: true };
        this.save.chapter = computeCampaignChapter(
          this.save.flags,
          this.save.solvedPuzzles,
          this.save.defeatedBosses,
          this.save.collectedDocuments,
          this.save.chapter
        );
        this.save.stats.score += 5000;
        this.save.stats.bestScore = Math.max(this.save.stats.bestScore, this.save.stats.score);
        this.persistAutoSave();
        synthAudio.playSfx('victory');
        this.callbacks.onSoundCue?.('victory');
        this.callbacks.onNotice('Vecna caiu... mas a fenda não fechou. Ato II: investigue o Hospital de Hawkins (portal na praça).', 'warning');
        this.emitHud();
      }

      // Survival Mode — Ondas da Fenda wave progression
      if (this.survivalActive) {
        this.survivalScore += e.xpReward * 15;
        const alive = this.enemies.filter((en) => en.state !== 'ko').length;
        if (alive === 0) {
          const clearedWave = this.survivalWave;
          this.save.survivalBestWave = Math.max(this.save.survivalBestWave || 0, clearedWave);
          this.save.survivalBestScore = Math.max(this.save.survivalBestScore || 0, this.survivalScore);
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.35));
          this.player.energy = Math.min(
            this.player.maxEnergy,
            this.player.energy + Math.round(this.player.maxEnergy * 0.45)
          );
          if (clearedWave % 2 === 0) {
            this.save.inventory = addItemToInventory(this.save.inventory, 'dimension_shard', 1);
          }
          this.grantPartyXp(85 + clearedWave * 30);
          this.survivalWave = clearedWave + 1;
          this.persistAutoSave();
          synthAudio.playSfx('puzzle_ok');
          this.callbacks.onNotice(
            `Onda ${clearedWave} concluída! Preparando Onda ${this.survivalWave} (+35% HP restaurado).`,
            'success'
          );
          this.spawnSurvivalWave(this.survivalWave);
        }
      }

      this.emitHud();
    }
  }

  private damagePlayer(rawDamage: number, knockX: number, knockY: number): void {
    const p = this.player;
    if (p.invulnTimer > 0 || this.pendingDefeat) return;

    const stats = computeCharacterStats(
      this.save.activeCharacter,
      this.save.characterProgress[this.save.activeCharacter],
      this.save.inventory,
      this.save.solvedInvestigations
    );
    const shieldFactor = p.shieldTimer > 0 ? 0.45 : 1;
    const dmg = Math.max(4, Math.round((rawDamage - stats.defense * 0.45) * shieldFactor));

    p.hp = Math.max(0, p.hp - dmg);
    p.invulnTimer = 0.65;
    p.hitFlashTimer = this.reduceFlashing ? 0 : 0.08;
    p.scaleX = 1.2;
    p.scaleY = 0.82;
    this.hitstopTimer = 0.045;
    this.trauma = Math.min(1, this.trauma + 0.42);

    const mv = resolveCircleTileMovement(this.map, p.x, p.y, knockX * 0.14, knockY * 0.14, 13);
    p.x = mv.x;
    p.y = mv.y;

    synthAudio.playSfx('player_hurt');
    this.callbacks.onSoundCue?.('player_hurt');
    this.spawnFloatingText(p.x, p.y - 26, `-${dmg}`, '#f87171', true);
    this.spawnParticles(p.x, p.y - 6, 14, '#ef4444', 150, true);
    this.emitHud();

    if (p.hp <= 0) {
      this.pendingDefeat = true;
      this.defeatBeatTimer = 0.6;
      synthAudio.playSfx('defeat');
    }
  }

  public awardExternalXp(amount: number): void {
    if (amount <= 0) return;
    this.grantPartyXp(amount);
    this.persistAutoSave();
    this.emitHud();
  }

  private grantPartyXp(amount: number): void {
    const activeId = this.save.activeCharacter;
    const xpBonus = computeInvestigationBonuses(this.save.solvedInvestigations).xpMultiplierBonus;
    const boostedAmount = Math.max(1, Math.round(amount * (1 + xpBonus)));
    const res = applyPartyXpGain(this.save.characterProgress, activeId, boostedAmount, 0.5);
    this.save.characterProgress = res.nextAll;
    const activeProg = res.nextAll[activeId];
    if (res.activeLeveledUp) {
      const stats = computeCharacterStats(
        activeId,
        activeProg,
        this.save.inventory,
        this.save.solvedInvestigations
      );
      this.player.maxHp = stats.maxHp;
      this.player.hp = stats.maxHp;
      this.player.maxEnergy = stats.maxEnergy;
      this.player.energy = stats.maxEnergy;
      synthAudio.playSfx('level_up');
      this.callbacks.onSoundCue?.('level_up');
      this.spawnParticles(this.player.x, this.player.y, 26, '#fbbf24', 170, true);
      this.spawnFloatingText(this.player.x, this.player.y - 36, `NÍVEL ${activeProg.level}!`, '#fde047', true);
      this.callbacks.onNotice(
        `${CHARACTERS[activeId].name} subiu para o Nível ${activeProg.level}! +${res.activeLevelsGained} Ponto(s) de Habilidade.`,
        'success'
      );
      this.persistAutoSave();
    }
  }

  private finishRun(outcome: 'victory' | 'defeat'): void {
    synthAudio.playStinger(outcome);
    synthAudio.setMood(outcome === 'victory' ? 'emotional' : 'horror');
    const activeBoss = this.enemies.find((e) => e.isBoss && e.state !== 'ko');
    const summary: RunSummarySnapshot = {
      outcome,
      chapterReached: this.save.chapter,
      enemiesDefeated: this.save.stats.enemiesDefeated,
      mapsDiscovered: this.save.discoveredMaps.length,
      documentsFound: this.save.collectedDocuments.length,
      elapsedSeconds: Math.round(this.save.stats.elapsedSeconds),
      characterName: CHARACTERS[this.save.activeCharacter].name,
      characterLevel: this.save.characterProgress[this.save.activeCharacter].level,
      score: this.save.stats.score,
      bestScore: Math.max(this.save.stats.bestScore, this.save.stats.score),
      bossHpRemainingPct: activeBoss ? Math.round((activeBoss.hp / activeBoss.maxHp) * 100) : undefined,
    };
    this.callbacks.onGameOver(summary);
  }

  private findNearestEnemy(x: number, y: number, maxRange: number): EnemyRuntime | null {
    let best: EnemyRuntime | null = null;
    let bestD = maxRange;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private findNearestInteractable(maxDist: number): MapInteractable | null {
    let best: MapInteractable | null = null;
    let bestD = maxDist;
    for (const item of this.map.interactables) {
      const d = Math.hypot(item.x - this.player.x, item.y - this.player.y);
      if (d < bestD) {
        bestD = d;
        best = item;
      }
    }
    return best;
  }

  private spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    speed: number,
    additive = false
  ): void {
    const cap = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].maxActiveParticles;
    const scaledCount = this.graphicsQuality === 'low' ? Math.max(2, Math.ceil(count * 0.5)) : count;
    for (let i = 0; i < scaledCount; i++) {
      const p = this.particles[this.particleCursor % cap];
      this.particleCursor = (this.particleCursor + 1) % cap;
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd;
      p.size = 2 + Math.random() * 3.5;
      p.color = color;
      p.alpha = 0.95;
      p.life = 0;
      p.maxLife = 0.25 + Math.random() * 0.35;
      p.gravity = 0;
      p.additive = additive;
    }
  }

  private spawnAmbientMote(): void {
    const cap = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].maxActiveParticles;
    const p = this.particles[this.particleCursor % cap];
    this.particleCursor = (this.particleCursor + 1) % cap;
    p.active = true;
    p.x = this.camX + Math.random() * this.viewW;
    p.y = this.camY + Math.random() * this.viewH;
    p.vx = -10 + Math.random() * 20;
    p.vy = this.map.isUpsideDown ? -12 - Math.random() * 18 : 6 + Math.random() * 12;
    p.size = this.map.isUpsideDown ? 2 + Math.random() * 2.5 : 1.5 + Math.random() * 1.5;
    p.color = this.map.isUpsideDown
      ? Math.random() > 0.3
        ? '#cbd5e1'
        : '#fb7185'
      : '#93c5fd';
    p.alpha = this.map.isUpsideDown ? 0.5 : 0.22;
    p.life = 0;
    p.maxLife = 2.8 + Math.random() * 2.6;
    p.gravity = 0;
    p.additive = this.map.isUpsideDown && p.color === '#fb7185';
  }

  private updateParticles(dt: number): void {
    const cap = Math.min(
      PARTICLE_POOL_SIZE,
      GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].maxActiveParticles
    );
    for (let i = 0; i < cap; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, isCrit = false): void {
    if (this.floatingTexts.length >= MAX_FLOATING_TEXTS) {
      this.floatingTexts.shift();
    }
    this.floatingTexts.push({
      id: this.nextEntityId++,
      x,
      y,
      vy: -38,
      text,
      color,
      life: 0,
      maxLife: isCrit ? 1.05 : 0.75,
      isCrit,
    });
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.y += ft.vy * dt;
      ft.vy *= Math.exp(-3 * dt);
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private emitHud(): void {
    const p = this.player;
    const charId = this.save.activeCharacter;
    const prog = this.save.characterProgress[charId];
    const stats = computeCharacterStats(
      charId,
      prog,
      this.save.inventory,
      this.save.solvedInvestigations
    );
    const rpgNotifications = countReadyRpgNotifications(this.save);
    const guidance = computeObjectiveGuidance({
      currentMap: this.map.id,
      flags: this.save.flags,
      solvedPuzzles: this.save.solvedPuzzles,
      defeatedBosses: this.save.defeatedBosses,
      collectedDocuments: this.save.collectedDocuments,
    });
    this.cachedObjectiveGuidance = guidance;
    const near = this.findNearestInteractable(96);
    const boss = this.enemies.find((e) => e.isBoss && e.state !== 'ko') || null;
    const anchorsDone =
      (this.save.flags.anchor_1 ? 1 : 0) +
      (this.save.flags.anchor_2 ? 1 : 0) +
      (this.save.flags.anchor_3 ? 1 : 0);
    const bestHeal = selectBestQuickHealItem(
      this.save.inventory,
      p.hp,
      p.maxHp,
      p.energy,
      p.maxEnergy,
      p.curseSlowTimer > 0
    );

    this.callbacks.onHudUpdate({
      hp: Math.round(p.hp),
      maxHp: Math.round(p.maxHp),
      ghostHp: Math.round(p.ghostHp),
      energy: Math.round(p.energy),
      maxEnergy: Math.round(p.maxEnergy),
      characterId: charId,
      level: prog.level,
      xp: Math.round(prog.xp),
      xpToNext: prog.xpToNext,
      skillPoints: prog.skillPoints,
      specialCooldown: Math.max(0, Number(p.specialCooldownTimer.toFixed(1))),
      specialMaxCooldown: stats.specialCooldown,
      specialEnergyCost: stats.specialEnergyCost,
      dodgeCooldown: Math.max(0, Number(p.dodgeCooldownTimer.toFixed(1))),
      mapId: this.map.id,
      mapName: this.map.name,
      mapSubtitle: this.map.subtitle,
      chapter: guidance.chapter,
      objectiveText: guidance.text,
      objectiveRouteHint: guidance.routeHint,
      objectiveTargetMap: guidance.targetMap,
      interactPrompt: near ? near.label : null,
      quickHealItem: bestHeal
        ? { id: bestHeal.id, name: bestHeal.name, quantity: bestHeal.quantity }
        : null,
      activeBoss: boss
        ? {
            name: boss.name,
            hp: Math.round(boss.hp),
            maxHp: Math.round(boss.maxHp),
            phase: boss.bossPhase,
            shielded: boss.kind === 'vecna' && anchorsDone < 3,
          }
        : null,
      curseActive: p.curseSlowTimer > 0,
      shieldActive: p.shieldTimer > 0,
      speedBuffActive: p.buffSpeedTimer > 0,
      score: this.save.stats.score,
      difficulty: this.save.difficulty || 'normal',
      ngPlusCycle: this.save.ngPlusCycle || 0,
      survival: this.survivalActive
        ? {
            active: true,
            wave: this.survivalWave,
            enemiesRemaining: this.enemies.filter((e) => e.state !== 'ko').length,
            score: this.survivalScore,
          }
        : null,
      rpgBadges: {
        readySideQuests: rpgNotifications.readySideQuests,
        readyInvestigations: rpgNotifications.readyInvestigations,
        readyContracts: rpgNotifications.readyContracts,
      },
      minimap: {
        width: this.map.width,
        height: this.map.height,
        terrainUrl: this.minimapTerrainUrl,
        playerTx: p.x / this.map.tileSize,
        playerTy: p.y / this.map.tileSize,
        enemies: this.enemies
          .filter((e) => e.state !== 'ko')
          .map((e) => ({
            tx: e.x / this.map.tileSize,
            ty: e.y / this.map.tileSize,
            isBoss: e.isBoss,
          })),
        portals: this.map.portals.map((pt) => ({
          tx: pt.x / this.map.tileSize,
          ty: pt.y / this.map.tileSize,
        })),
        interactables: this.map.interactables.map((it) => ({
          tx: it.x / this.map.tileSize,
          ty: it.y / this.map.tileSize,
          kind: it.kind,
        })),
        objectiveTarget: guidance.targetWorldPos
          ? {
              tx: guidance.targetWorldPos.x / this.map.tileSize,
              ty: guidance.targetWorldPos.y / this.map.tileSize,
            }
          : null,
      },
    });
  }

  private getLowHpVignetteCanvas(): HTMLCanvasElement {
    if (
      this.vignetteCanvas &&
      this.vignetteCanvas.width === this.viewW &&
      this.vignetteCanvas.height === this.viewH
    ) {
      return this.vignetteCanvas;
    }
    const vc = this.vignetteCanvas || document.createElement('canvas');
    vc.width = this.viewW;
    vc.height = this.viewH;
    const vctx = vc.getContext('2d')!;
    vctx.clearRect(0, 0, this.viewW, this.viewH);
    const vg = vctx.createRadialGradient(
      this.viewW / 2,
      this.viewH / 2,
      this.viewW * 0.25,
      this.viewW / 2,
      this.viewH / 2,
      this.viewW * 0.72
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(185, 28, 28, 1)');
    vctx.fillStyle = vg;
    vctx.fillRect(0, 0, this.viewW, this.viewH);
    this.vignetteCanvas = vc;
    return vc;
  }

  private render(): void {
    this.ensureMapTerrainBaked();
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const shakeMag = this.reducedMotion ? 0 : this.trauma * this.trauma * 14;
    const shakeX = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeY = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const ox = Math.round(this.camX + shakeX);
    const oy = Math.round(this.camY + shakeY);

    ctx.fillStyle = '#07070c';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.translate(-ox, -oy);

    // 1. Blit only the visible viewport slice of the pre-baked HD Pixel Art Tilemap
    const ts = this.map.tileSize;
    if (this.mapTerrainCanvas) {
      const sx = Math.max(0, ox);
      const sy = Math.max(0, oy);
      const sw = Math.min(this.mapTerrainCanvas.width - sx, this.viewW + Math.max(0, -ox));
      const sh = Math.min(this.mapTerrainCanvas.height - sy, this.viewH + Math.max(0, -oy));
      if (sw > 0 && sh > 0) {
        ctx.drawImage(this.mapTerrainCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
      }
    }

    // 2. Render 1986 Neon Landmark Signs in Hawkins & Interiors (viewport-culled)
    if (this.map.id === 'hawkins') {
      if (isWithinCameraViewport(7.5 * ts, 7.18 * ts, ox, oy, this.viewW, this.viewH, 120)) {
        this.renderNeonSign(ctx, 7.5 * ts, 7.18 * ts, 'DELEGACIA', '#38bdf8', '#0ea5e9');
      }
      if (isWithinCameraViewport(26.5 * ts, 7.18 * ts, ox, oy, this.viewW, this.viewH, 120)) {
        this.renderNeonSign(ctx, 26.5 * ts, 7.18 * ts, 'PALACE ARCADE', '#f472b6', '#ec4899');
      }
      if (isWithinCameraViewport(7.5 * ts, 17.5 * ts, ox, oy, this.viewW, this.viewH, 120)) {
        this.renderNeonSign(ctx, 7.5 * ts, 17.5 * ts, 'BIBLIOTECA', '#34d399', '#10b981');
      }
      if (isWithinCameraViewport(26.5 * ts, 17.5 * ts, ox, oy, this.viewW, this.viewH, 120)) {
        this.renderNeonSign(ctx, 26.5 * ts, 17.5 * ts, 'STARCOURT', '#f472b6', '#ec4899');
      }
    } else if (this.map.id === 'starcourt_mall') {
      if (isWithinCameraViewport(6 * ts, 6.6 * ts, ox, oy, this.viewW, this.viewH, 140)) {
        this.renderNeonSign(ctx, 6 * ts, 6.6 * ts, 'SCOOPS AHOY', '#38bdf8', '#0284c7');
      }
      if (isWithinCameraViewport(17 * ts, 2.6 * ts, ox, oy, this.viewW, this.viewH, 140)) {
        this.renderNeonSign(ctx, 17 * ts, 2.6 * ts, 'STARCOURT MALL', '#f472b6', '#ec4899');
      }
    } else if (this.map.id === 'arcade_interior') {
      if (isWithinCameraViewport(17 * ts, 2.5 * ts, ox, oy, this.viewW, this.viewH, 140)) {
        this.renderNeonSign(ctx, 17 * ts, 2.5 * ts, 'PALACE ARCADE', '#ec4899', '#a855f7');
      }
    } else if (this.map.id === 'police_station') {
      if (isWithinCameraViewport(17 * ts, 2.5 * ts, ox, oy, this.viewW, this.viewH, 140)) {
        this.renderNeonSign(ctx, 17 * ts, 2.5 * ts, 'HAWKINS P.D.', '#93c5fd', '#2563eb');
      }
    } else if (this.map.id === 'hawkins_library') {
      if (isWithinCameraViewport(17 * ts, 2.5 * ts, ox, oy, this.viewW, this.viewH, 140)) {
        this.renderNeonSign(ctx, 17 * ts, 2.5 * ts, 'ARQUIVOS 1959', '#6ee7b7', '#059669');
      }
    } else if (this.map.id === 'russian_bunker') {
      if (isWithinCameraViewport(17 * ts, 2.5 * ts, ox, oy, this.viewW, this.viewH, 140)) {
        this.renderNeonSign(ctx, 17 * ts, 2.5 * ts, 'SETOR B — REATOR', '#fca5a5', '#dc2626');
      }
    } else if (this.map.id === 'upside_down_town') {
      if (isWithinCameraViewport(17 * ts, 2.5 * ts, ox, oy, this.viewW, this.viewH, 140)) {
        this.renderNeonSign(ctx, 17 * ts, 2.5 * ts, 'HAWKINS · 1983', '#f0abfc', '#a21caf');
      }
    } else if (this.map.id === 'dimension_x') {
      if (isWithinCameraViewport(17 * ts, 2.5 * ts, ox, oy, this.viewW, this.viewH, 140)) {
        this.renderNeonSign(ctx, 17 * ts, 2.5 * ts, 'DIMENSÃO X', '#fdba74', '#ea580c');
      }
    }

    // 3. Render Visible Portals & Directional Floor Glows
    for (const portal of this.map.portals) {
      if (isWithinCameraViewport(portal.x, portal.y, ox, oy, this.viewW, this.viewH, 128)) {
        this.renderPortalMarker(ctx, portal);
      }
    }

    // 4. Render Telegraphed Hazard Zones & Attack Sight Lines
    for (const h of this.hazards) {
      if (isWithinCameraViewport(h.x, h.y, ox, oy, this.viewW, this.viewH, h.maxRadius + 32)) {
        this.renderHazardZone(ctx, h);
      }
    }
    for (const e of this.enemies) {
      if (e.state === 'windup') {
        this.renderEnemyTelegraph(ctx, e);
      }
    }

    // 5. Depth-sorted Visible Actors & Interactive Props (Y-sort for crisp top-down overlap)
    type DrawItem = { y: number; draw: () => void };
    const drawList: DrawItem[] = [];

    for (const item of this.map.interactables) {
      if (!isWithinCameraViewport(item.x, item.y, ox, oy, this.viewW, this.viewH, 110)) {
        continue;
      }
      const dlgFlag = item.dialogueId ? DIALOGUES[item.dialogueId]?.onCompleteFlag : undefined;
      const done =
        (item.kind === 'chest' && this.save.openedChests.includes(item.id)) ||
        (item.kind === 'document' && !!item.documentId && this.save.collectedDocuments.includes(item.documentId)) ||
        (item.kind === 'puzzle' && !!item.puzzleId && this.save.solvedPuzzles.includes(item.puzzleId)) ||
        (item.kind === 'anchor' && !!item.flagToSet && !!this.save.flags[item.flagToSet]) ||
        (item.kind === 'dynamic_rift' && (this.save.clearedRifts || []).includes(item.id)) ||
        ((item.kind === 'npc' || item.kind === 'lore_prop') && !!dlgFlag && !!this.save.flags[dlgFlag]);
      drawList.push({
        y: item.y,
        draw: () => {
          drawInteractableProp(ctx, item.spriteId, item.x, item.y, this.worldTime, done);
          const d = Math.hypot(item.x - this.player.x, item.y - this.player.y);
          if (d < 84) {
            ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            const text = `[E] ${item.label}`;
            const w = ctx.measureText(text).width + 16;
            ctx.fillStyle = 'rgba(10, 9, 16, 0.88)';
            ctx.fillRect(Math.round(item.x - w / 2), Math.round(item.y - 52), Math.round(w), 20);
            ctx.strokeStyle = 'rgba(225, 29, 72, 0.7)';
            ctx.lineWidth = 1;
            ctx.strokeRect(Math.round(item.x - w / 2), Math.round(item.y - 52), Math.round(w), 20);
            ctx.fillStyle = '#fef2f2';
            ctx.fillText(text, Math.round(item.x), Math.round(item.y - 38));
          }
        },
      });
    }

    for (const e of this.enemies) {
      if (!isWithinCameraViewport(e.x, e.y, ox, oy, this.viewW, this.viewH, 110)) {
        continue;
      }
      drawList.push({
        y: e.y,
        draw: () => {
          drawEnemySprite(
            ctx,
            e.kind,
            e.x,
            e.y,
            e.walkPhase,
            e.state,
            e.hitFlashTimer > 0,
            e.koTimer,
            e.bossPhase,
            this.worldTime
          );
          if (!e.isBoss && e.state !== 'ko' && e.hp < e.maxHp) {
            const bw = 34;
            const ratio = Math.max(0, e.hp / e.maxHp);
            ctx.fillStyle = 'rgba(0,0,0,0.75)';
            ctx.fillRect(Math.round(e.x - bw / 2), Math.round(e.y - 32), bw, 5);
            ctx.fillStyle = '#e11d48';
            ctx.fillRect(Math.round(e.x - bw / 2 + 1), Math.round(e.y - 31), Math.round((bw - 2) * ratio), 3);
          }
        },
      });
    }

    drawList.push({
      y: this.player.y,
      draw: () => {
        // Protective Shield Ring (Steve special)
        if (this.player.shieldTimer > 0) {
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(this.player.x, this.player.y - 4, 24 + Math.sin(this.worldTime * 8) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Max's Cassette Speed Boost Ring
        if (this.player.buffSpeedTimer > 0) {
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(this.player.x, this.player.y + 8, 18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        // Melee swing slash VFX with bright inner highlight arc
        if (this.meleeSwingArc) {
          const prog = 1 - this.meleeSwingArc.timer / this.meleeSwingArc.maxTimer;
          ctx.save();
          ctx.translate(this.player.x, this.player.y - 4);
          ctx.strokeStyle = this.meleeSwingArc.color;
          ctx.globalAlpha = 1 - prog;
          ctx.lineWidth = 8 * (1 - prog * 0.45);
          ctx.beginPath();
          ctx.arc(0, 0, this.meleeSwingArc.radius * 0.75, this.meleeSwingArc.angle - 1.05, this.meleeSwingArc.angle + 1.05);
          ctx.stroke();
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 2.5 * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.arc(0, 0, this.meleeSwingArc.radius * 0.8, this.meleeSwingArc.angle - 0.85, this.meleeSwingArc.angle + 0.85);
          ctx.stroke();
          ctx.restore();
        }
        // Crisp invulnerability blink after hit / dodge roll
        const blinkAlpha =
          this.player.invulnTimer > 0 && Math.floor(this.worldTime * 22) % 2 === 0 ? 0.6 : 1;
        ctx.save();
        ctx.globalAlpha = blinkAlpha;
        drawCharacterSprite(
          ctx,
          this.save.activeCharacter,
          this.player.x,
          this.player.y,
          this.player.facing,
          this.player.walkPhase,
          this.player.attackTimer > 0,
          this.player.hitFlashTimer > 0,
          this.player.scaleX,
          this.player.scaleY
        );
        ctx.restore();
      },
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) {
      item.draw();
    }

    // 6. Render Visible Projectiles
    for (const pr of this.projectiles) {
      if (!isWithinCameraViewport(pr.x, pr.y, ox, oy, this.viewW, this.viewH, 48)) {
        continue;
      }
      ctx.save();
      ctx.fillStyle = pr.glowColor + '55';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Render Pooled Particles (bounded by quality preset & viewport-culled)
    const particleCap = Math.min(
      PARTICLE_POOL_SIZE,
      GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].maxActiveParticles
    );
    for (let i = 0; i < particleCap; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      if (!isWithinCameraViewport(pt.x, pt.y, ox, oy, this.viewW, this.viewH, 24)) continue;
      const alpha = pt.alpha * (1 - pt.life / pt.maxLife);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.ceil(pt.size), Math.ceil(pt.size));
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 8. Dynamic Lighting & Volumetric Fog Pass
    this.renderDynamicLighting(ox, oy);

    // 9. World-space Objective Waypoint Compass & Floating Combat Numbers (crisp above lightmap!)
    ctx.save();
    ctx.translate(-ox, -oy);
    this.renderObjectiveCompass(ctx);
    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = ft.isCrit
        ? '700 15px "JetBrains Mono", monospace'
        : '600 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 10. Upside Down Crimson Lightning Flash, Cached Low-HP Vignette & Map Transition Fade
    if (!this.reducedMotion && this.lightningAlpha > 0.01) {
      ctx.fillStyle = `rgba(225, 29, 72, ${this.lightningAlpha * 0.45})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    const hpRatio = this.player.hp / Math.max(1, this.player.maxHp);
    if (hpRatio < 0.32 || this.player.curseSlowTimer > 0) {
      const pulse =
        this.reducedMotion || this.reduceFlashing
          ? 0.24
          : 0.25 + Math.sin(this.worldTime * 7) * 0.1;
      const vignette = this.getLowHpVignetteCanvas();
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.drawImage(vignette, 0, 0);
      ctx.restore();
    }

    if (this.mapFadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(7, 7, 12, ${this.mapFadeAlpha})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }

  private renderNeonSign(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    label: string,
    color: string,
    glow: string
  ): void {
    const flicker = Math.sin(this.worldTime * 19 + x) > -0.85 ? 1 : 0.45;
    ctx.save();
    ctx.globalAlpha = flicker;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 18;
    const rx = Math.round(x - w / 2);
    const ry = Math.round(y - 12);

    // Outer volumetric neon tube aura
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(8, 8, 16, 0.92)';
    ctx.beginPath();
    ctx.roundRect(rx, ry, Math.round(w), 19, 3);
    ctx.fill();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.fillText(label, Math.round(x), Math.round(y + 1));
    ctx.restore();
  }

  private renderObjectiveCompass(ctx: CanvasRenderingContext2D): void {
    const guidance =
      this.cachedObjectiveGuidance ||
      (this.cachedObjectiveGuidance = computeObjectiveGuidance({
        currentMap: this.map.id,
        flags: this.save.flags,
        solvedPuzzles: this.save.solvedPuzzles,
        defeatedBosses: this.save.defeatedBosses,
        collectedDocuments: this.save.collectedDocuments,
      }));
    if (!guidance.targetWorldPos) return;

    const dx = guidance.targetWorldPos.x - this.player.x;
    const dy = guidance.targetWorldPos.y - this.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 88) return;

    const angle = Math.atan2(dy, dx);
    const orbit = 38 + Math.sin(this.worldTime * 4.5) * 3;
    const cx = this.player.x + Math.cos(angle) * orbit;
    const cy = this.player.y - 4 + Math.sin(angle) * orbit;
    const isBossOrRift = this.map.isUpsideDown || guidance.targetMap === 'upside_down';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = isBossOrRift ? '#f43f5e' : '#fbbf24';
    ctx.strokeStyle = '#090910';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private renderPortalMarker(ctx: CanvasRenderingContext2D, portal: MapPortal): void {
    const locked = Boolean(portal.requiredFlag && !this.save.flags[portal.requiredFlag]);
    const isRift = portal.targetMap === 'upside_down' || this.map.isUpsideDown;
    const color = locked ? '#ef4444' : isRift ? '#f43f5e' : '#38bdf8';
    const pulse = 0.6 + Math.sin(this.worldTime * 4) * 0.25;
    const qPreset = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality];

    ctx.save();
    if (isRift) {
      // Swirling crimson dimensional rift vortex
      const rx = Math.min(portal.width, portal.height) * 0.44;
      ctx.fillStyle = locked ? 'rgba(127, 29, 29, 0.36)' : 'rgba(159, 18, 57, 0.42)';
      ctx.beginPath();
      ctx.ellipse(portal.x, portal.y, portal.width * 0.46, portal.height * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      if (qPreset.enablePortalVortexRings) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = pulse;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(
          portal.x,
          portal.y,
          rx * (0.78 + Math.sin(this.worldTime * 5) * 0.12),
          this.worldTime * 1.8,
          this.worldTime * 1.8 + Math.PI * 1.4
        );
        ctx.stroke();
      }
      ctx.fillStyle = '#090307';
      ctx.beginPath();
      ctx.ellipse(portal.x, portal.y, rx * 0.48, rx * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      // Clean street/doorway transition threshold with animated directional chevron
      ctx.fillStyle = color + '28';
      ctx.fillRect(
        Math.round(portal.x - portal.width / 2),
        Math.round(portal.y - portal.height / 2),
        Math.round(portal.width),
        Math.round(portal.height)
      );
      ctx.strokeStyle = color;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        Math.round(portal.x - portal.width / 2 + 2),
        Math.round(portal.y - portal.height / 2 + 2),
        Math.round(portal.width - 4),
        Math.round(portal.height - 4)
      );
    }

    // High-contrast label pill above/inside portal
    ctx.globalAlpha = 0.96;
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const text = locked ? `🔒 ${portal.label}` : portal.label;
    const tw = ctx.measureText(text).width + 12;
    ctx.fillStyle = 'rgba(9, 8, 16, 0.86)';
    ctx.fillRect(Math.round(portal.x - tw / 2), Math.round(portal.y - 9), Math.round(tw), 18);
    ctx.strokeStyle = locked ? 'rgba(239, 68, 68, 0.7)' : color + '99';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(portal.x - tw / 2), Math.round(portal.y - 9), Math.round(tw), 18);
    ctx.fillStyle = locked ? '#fecaca' : isRift ? '#ffe4e6' : '#e0f2fe';
    ctx.fillText(text, Math.round(portal.x), Math.round(portal.y + 4));
    ctx.restore();
  }

  private renderHazardZone(ctx: CanvasRenderingContext2D, h: HazardZone): void {
    ctx.save();
    if (h.warningTimer > 0) {
      const totalWarn = Math.max(0.1, h.initialWarning ?? 0.75);
      const progress = 1 - Math.max(0, Math.min(1, h.warningTimer / totalWarn));
      // Outer danger boundary
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.maxRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Expanding fill telegraph showing exact detonation moment
      ctx.fillStyle = h.color + '30';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.maxRadius * progress, 0, Math.PI * 2);
      ctx.fill();

      // Center warning reticle
      ctx.strokeStyle = '#ffe4e6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(h.x - 8, h.y);
      ctx.lineTo(h.x + 8, h.y);
      ctx.moveTo(h.x, h.y - 8);
      ctx.lineTo(h.x, h.y + 8);
      ctx.stroke();
    } else if (h.fromPlayer && h.kind === 'sonic_trap' && h.damage > 0) {
      // Friendly Dustin electric area-denial field (visually distinct from enemy hazards)
      const pulse = 0.55 + Math.sin(this.worldTime * 14) * 0.2;
      ctx.fillStyle = `rgba(56, 189, 248, ${(0.18 * pulse).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.maxRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.maxRadius, this.worldTime * 1.4, this.worldTime * 1.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.maxRadius * (0.4 + ((this.worldTime * 2.2) % 0.55)), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = h.color + '5c';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.maxRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.maxRadius * 0.92, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderEnemyTelegraph(ctx: CanvasRenderingContext2D, e: EnemyRuntime): void {
    const progress = 1 - Math.max(0, Math.min(1, e.stateTimer / Math.max(0.05, e.windupDuration)));
    ctx.save();
    // Rising crimson danger charge ring under the winding-up enemy
    ctx.fillStyle = 'rgba(225, 29, 72, 0.24)';
    ctx.beginPath();
    ctx.arc(e.x, e.y + 4, (e.radius + 14) * progress, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y + 4, e.radius + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();

    // Directional strike corridor & target impact reticle
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.targetX, e.targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
    ctx.beginPath();
    ctx.arc(e.targetX, e.targetY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  private renderDynamicLighting(ox: number, oy: number): void {
    const lctx = this.lightCtx;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const sx = lw / this.viewW;
    const sy = lh / this.viewH;
    const palette = BIOME_PALETTES[this.map.id];
    const qPreset = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality];

    // Fill balanced ambient darkness from the visual bible (readable yet dramatic)
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = palette.ambientTint;
    lctx.globalAlpha = palette.ambientDarkness;
    lctx.fillRect(0, 0, lw, lh);

    // Punch warm/neon light pools with cached radial cutout sprite
    lctx.globalCompositeOperation = 'destination-out';
    const cutoutSprite = this.getGlowSprite('cutout');

    const punchLight = (wx: number, wy: number, radius: number, strength = 1) => {
      const lx = (wx - ox) * sx;
      const ly = (wy - oy) * sy;
      const lr = radius * sx;
      if (lx + lr < 0 || ly + lr < 0 || lx - lr > lw || ly - lr > lh) return;
      lctx.globalAlpha = strength;
      lctx.drawImage(cutoutSprite, lx - lr, ly - lr, lr * 2, lr * 2);
    };

    // Player flashlight halo + directional beam
    punchLight(this.player.x, this.player.y - 6, 250, 0.96);
    punchLight(
      this.player.x + Math.cos(this.player.aimAngle) * 90,
      this.player.y + Math.sin(this.player.aimAngle) * 90,
      165,
      0.78
    );

    for (const light of this.map.lights) {
      const flick =
        light.flicker && !this.reducedMotion
          ? 0.88 + Math.sin(this.worldTime * 11 + light.x) * 0.12
          : 1;
      punchLight(light.x, light.y, light.radius * 1.12 * flick, light.intensity);
    }
    lctx.globalAlpha = 1;

    // Composite smooth atmospheric darkness mask onto main canvas
    this.ctx.save();
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.ctx.drawImage(this.lightCanvas, 0, 0, this.viewW, this.viewH);

    // Colored neon / crimson light bloom (enabled in High quality)
    if (qPreset.enableBloomPass) {
      for (const light of this.map.lights) {
        const sxPos = light.x - ox;
        const syPos = light.y - oy;
        const r = light.radius * 0.78;
        if (sxPos + r < 0 || syPos + r < 0 || sxPos - r > this.viewW || syPos - r > this.viewH) {
          continue;
        }
        const flick =
          light.flicker && !this.reducedMotion
            ? 0.82 + Math.sin(this.worldTime * 13 + light.y) * 0.18
            : 1;
        const glowSprite = this.getGlowSprite(light.color);
        this.ctx.globalAlpha = flick * 0.88;
        this.ctx.drawImage(glowSprite, sxPos - r, syPos - r, r * 2, r * 2);
      }
    }

    // Nocturnal rain streaks in outdoor Normal-world biomes (skipped under Reduced Motion or Low quality)
    if (
      !this.reducedMotion &&
      qPreset.enableWeatherStreaks &&
      (this.map.biome === 'hawkins' ||
        this.map.biome === 'forest' ||
        this.map.biome === 'cemetery' ||
        this.map.biome === 'mirkwood_depths' ||
        this.map.biome === 'lovers_lake_rift')
    ) {
      this.ctx.strokeStyle = 'rgba(186, 230, 253, 0.15)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      const dropCount = 30;
      for (let i = 0; i < dropCount; i++) {
        const rx = ((i * 97 + this.worldTime * 110) % (this.viewW + 80)) - 40;
        const ry = ((i * 151 + this.worldTime * 540) % (this.viewH + 60)) - 30;
        this.ctx.moveTo(rx, ry);
        this.ctx.lineTo(rx - 5, ry + 16);
      }
      this.ctx.stroke();
    }

    // Layered atmospheric tint + drifting fog wisps (wisps skipped in Low quality)
    this.ctx.globalAlpha = palette.fogDensity * 0.13;
    this.ctx.fillStyle = palette.fogColor;
    this.ctx.fillRect(0, 0, this.viewW, this.viewH);

    if (qPreset.enableFogWisps) {
      const fogSprite = this.getGlowSprite(
        this.map.isUpsideDown ? '#9f1239' : '#64748b'
      );
      this.ctx.globalAlpha = palette.fogDensity * 0.22;
      for (let i = 0; i < 4; i++) {
        const fx = ((i * 390 + this.worldTime * (14 + i * 3)) % (this.viewW + 460)) - 230;
        const fy = (i * 210 + Math.sin(this.worldTime * 0.4 + i) * 36) % this.viewH;
        this.ctx.drawImage(fogSprite, fx - 180, fy - 95, 360, 190);
      }
    }

    this.ctx.restore();
  }
}

export function getDocumentById(id: string) {
  return LORE_DOCUMENTS[id] || null;
}

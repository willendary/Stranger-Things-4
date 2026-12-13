export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOutcome = 'none' | 'victory' | 'defeat';

export type CharacterId = 'eleven' | 'max' | 'dustin' | 'lucas' | 'steve' | 'nancy';

export type MapId =
  | 'hawkins'
  | 'school'
  | 'forest'
  | 'cemetery'
  | 'creel_house'
  | 'lab'
  | 'underground'
  | 'upside_down'
  | 'starcourt_mall'
  | 'police_station'
  | 'byers_house'
  | 'hawkins_library'
  | 'arcade_interior'
  | 'mirkwood_depths'
  | 'russian_bunker'
  | 'creel_attic'
  | 'lovers_lake_rift'
  | 'upside_down_town'
  | 'dimension_x'
  | 'mind_lair'
  | 'hawkins_hospital'
  | 'wheeler_house'
  | 'sinclair_house'
  | 'harrington_house'
  | 'trailer_park'
  | 'quarry'
  | 'steelworks'
  | 'quarry_depths'
  | 'hawkins_dam'
  | 'water_tower'
  | 'upside_down_school'
  | 'upside_down_lab'
  | 'abyss_gate'
  | 'heart_of_hive';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type GameDifficulty = 'historia' | 'normal' | 'pesadelo';

export type EnemyKind =
  | 'demodog'
  | 'demobat'
  | 'thrall'
  | 'mind_vine'
  | 'demogorgon'
  | 'alpha_demogorgon'
  | 'vecna'
  | 'mist_hound'
  | 'bunker_sentry'
  | 'spore_spider'
  | 'crimson_demogorgon'
  | 'henry_echo';

export type PuzzleId =
  | 'school_lock'
  | 'creel_clock'
  | 'lab_terminal'
  | 'byers_lights'
  | 'arcade_cipher'
  | 'bunker_reactor'
  | 'creel_attic_chimes';

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface SkillNode {
  id: string;
  name: string;
  branch: 'combate' | 'sobrevivencia' | 'especial';
  tier?: 1 | 2;
  requiresSkillId?: string;
  requiresRank?: number;
  description: string;
  cost: number;
  maxRank: number;
  effect: {
    attackBonus?: number;
    maxHpBonus?: number;
    maxEnergyBonus?: number;
    speedBonus?: number;
    critBonus?: number;
    specialPowerBonus?: number;
    cooldownReduction?: number;
  };
}

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  role: string;
  weaponName: string;
  specialName: string;
  specialDesc: string;
  attackStyle: 'psychic' | 'melee' | 'ranged' | 'shotgun' | 'gadget';
  accentColor: string;
  baseStats: {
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
  };
  skills: SkillNode[];
}

export interface CharacterProgress {
  level: number;
  xp: number;
  xpToNext: number;
  skillPoints: number;
  unlockedSkills: Record<string, number>;
  equippedWeapon: string;
  equippedAccessory: string;
  weaponTier?: number;
  armorTier?: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'consumable' | 'equipment' | 'key' | 'material';
  rarity?: ItemRarity;
  description: string;
  quantity: number;
  healHp?: number;
  healEnergy?: number;
  slot?: 'weapon' | 'accessory';
  attackBonus?: number;
  defenseBonus?: number;
  speedBonus?: number;
  maxHpBonus?: number;
  maxEnergyBonus?: number;
  critBonus?: number;
  icon:
    | 'waffle'
    | 'medkit'
    | 'soda'
    | 'cassette'
    | 'key'
    | 'bat'
    | 'amulet'
    | 'flashlight'
    | 'radio'
    | 'ammo'
    | 'scrap'
    | 'battery'
    | 'spore'
    | 'crystal'
    | 'visor';
}

export interface LoreDocument {
  id: string;
  title: string;
  location: string;
  date: string;
  excerpt: string;
  body: string;
  hint?: string;
}

export interface QuestObjective {
  id: string;
  text: string;
  completed: boolean;
}

export interface QuestDefinition {
  id: string;
  chapter: number;
  title: string;
  type: 'main' | 'side';
  summary: string;
  rewardXp: number;
  rewardItem?: string;
  targetMap: MapId;
  objectives: QuestObjective[];
}

export interface DialogueLine {
  speaker: string;
  portraitId:
    | CharacterId
    | 'joyce'
    | 'hopper'
    | 'eddie'
    | 'robin'
    | 'vecna'
    | 'owens'
    | 'murray'
    | 'erica'
    | 'narrator';
  text: string;
}

export interface DialogueSequence {
  id: string;
  title: string;
  lines: DialogueLine[];
  onCompleteFlag?: string;
  grantItemId?: string;
  grantDocumentId?: string;
  advanceChapter?: number;
}

export type TileType =
  | 0 // asphalt / dark stone walkable
  | 1 // wall / building solid
  | 2 // grass / forest floor walkable
  | 3 // tree / dense foliage solid
  | 4 // wood floor walkable
  | 5 // lab / school tile walkable
  | 6 // water / chasm solid
  | 7 // upside down crust walkable
  | 8 // upside down vine wall solid
  | 9 // carpet / rug walkable
  | 10 // dirt path / gravel walkable
  | 11; // cracked stone / stairs walkable

export interface MapPortal {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  targetMap: MapId;
  targetX: number;
  targetY: number;
  label: string;
  requiredFlag?: string;
  lockedMessage?: string;
}

export interface MapInteractable {
  id: string;
  kind: 'npc' | 'chest' | 'document' | 'puzzle' | 'checkpoint' | 'anchor' | 'lore_prop' | 'dynamic_rift';
  x: number;
  y: number;
  label: string;
  spriteId: string;
  dialogueId?: string;
  documentId?: string;
  puzzleId?: PuzzleId;
  itemId?: string;
  itemQty?: number;
  flagToSet?: string;
  requiredFlag?: string;
  chapterMin?: number;
}

export interface MapLight {
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
  flicker?: boolean;
}

export interface EnemySpawn {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  isBoss?: boolean;
  requiredFlag?: string;
}

export interface GameMapDefinition {
  id: MapId;
  name: string;
  subtitle: string;
  biome: MapId;
  width: number;
  height: number;
  tileSize: number;
  ambientDarkness: number;
  ambientTint: string;
  fogColor: string;
  fogDensity: number;
  isUpsideDown: boolean;
  musicTrack: 'hawkins' | 'horror' | 'upside_down';
  defaultSpawn: { x: number; y: number };
  checkpointPos: { x: number; y: number };
  tiles: TileType[][];
  portals: MapPortal[];
  interactables: MapInteractable[];
  lights: MapLight[];
  enemySpawns: EnemySpawn[];
}

export interface PlayerRuntime {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Direction;
  aimAngle: number;
  hp: number;
  maxHp: number;
  ghostHp: number;
  energy: number;
  maxEnergy: number;
  walkPhase: number;
  attackTimer: number;
  attackDuration: number;
  attackCooldownTimer: number;
  specialCooldownTimer: number;
  dodgeTimer: number;
  dodgeCooldownTimer: number;
  dodgeDirX: number;
  dodgeDirY: number;
  invulnTimer: number;
  hitFlashTimer: number;
  buffSpeedTimer: number;
  shieldTimer: number;
  scaleX: number;
  scaleY: number;
  curseSlowTimer: number;
}

export interface EnemyRuntime {
  id: string;
  spawnId: string;
  kind: EnemyKind;
  name: string;
  isBoss: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xpReward: number;
  state: 'idle' | 'chase' | 'orbit' | 'windup' | 'attack' | 'recover' | 'ko';
  stateTimer: number;
  attackCooldown: number;
  windupDuration: number;
  targetX: number;
  targetY: number;
  facing: Direction;
  walkPhase: number;
  hitFlashTimer: number;
  koTimer: number;
  bossPhase: 1 | 2 | 3;
  orbitSign: number;
  hasAttackToken: boolean;
  stunTimer: number;
}

export interface ProjectileRuntime {
  id: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  glowColor: string;
  life: number;
  maxLife: number;
  piercing?: boolean;
  kind: 'psychic' | 'slingshot' | 'shotgun' | 'firework' | 'sonic' | 'vecna_bolt' | 'spore' | 'lightning';
  hitIds?: Set<string>;
  defenseFactor?: number;
}

export interface HazardZone {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  warningTimer: number;
  initialWarning?: number;
  activeTimer: number;
  damage: number;
  color: string;
  kind: 'spore_ring' | 'clock_curse' | 'lightning_strike' | 'sonic_trap';
  fromPlayer?: boolean;
  hasHitPlayer?: boolean;
  tickCooldown?: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  isCrit?: boolean;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  additive: boolean;
}

export interface RunSummarySnapshot {
  outcome: GameOutcome;
  chapterReached: number;
  enemiesDefeated: number;
  mapsDiscovered: number;
  documentsFound: number;
  elapsedSeconds: number;
  characterName: string;
  characterLevel: number;
  score: number;
  bestScore: number;
  bossHpRemainingPct?: number;
  playerName?: string;
}

export interface SaveGameData {
  version: number;
  savedAt: string;
  playerId?: string;
  playerName?: string;
  activeCharacter: CharacterId;
  currentMap: MapId;
  playerX: number;
  playerY: number;
  playerHp: number;
  playerEnergy: number;
  chapter: number;
  flags: Record<string, boolean>;
  discoveredMaps: MapId[];
  collectedDocuments: string[];
  openedChests: string[];
  solvedPuzzles: PuzzleId[];
  defeatedBosses: string[];
  characterProgress: Record<CharacterId, CharacterProgress>;
  inventory: InventoryItem[];
  claimedSideQuests?: string[];
  solvedInvestigations?: string[];
  enemyKillsByKind?: Partial<Record<EnemyKind, number>>;
  craftedCount?: number;
  difficulty?: GameDifficulty;
  ngPlusCycle?: number;
  huntingContractsClaimed?: string[];
  clearedRifts?: string[];
  survivalBestWave?: number;
  survivalBestScore?: number;
  stats: {
    enemiesDefeated: number;
    elapsedSeconds: number;
    score: number;
    bestScore: number;
  };
}

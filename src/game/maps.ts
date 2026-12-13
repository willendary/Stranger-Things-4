import { EXPANSION_MAPS } from './expansionMaps';
import type { GameMapDefinition, MapId, TileType } from './types';

const TILE_SIZE = 48;
const W = 34;
const H = 24;

function makeGrid(fill: TileType): TileType[][] {
  return Array.from({ length: H }, () => Array.from({ length: W }, () => fill));
}

function fillRect(
  grid: TileType[][],
  x: number,
  y: number,
  w: number,
  h: number,
  tile: TileType
): void {
  for (let row = y; row < y + h; row++) {
    for (let col = x; col < x + w; col++) {
      if (row >= 0 && row < H && col >= 0 && col < W) {
        grid[row][col] = tile;
      }
    }
  }
}

function borderWall(grid: TileType[][], wallTile: TileType): void {
  for (let x = 0; x < W; x++) {
    grid[0][x] = wallTile;
    grid[1][x] = wallTile;
    grid[H - 1][x] = wallTile;
  }
  for (let y = 0; y < H; y++) {
    grid[y][0] = wallTile;
    grid[y][W - 1] = wallTile;
  }
}

function createHawkinsMap(): GameMapDefinition {
  const tiles = makeGrid(2); // Grass outer
  borderWall(tiles, 3); // Trees at edges

  // Main street asphalt crossroad
  fillRect(tiles, 2, 10, 30, 5, 0);
  fillRect(tiles, 14, 2, 6, 20, 0);

  // Central Hawkins Plaza (wide open spawn area)
  fillRect(tiles, 11, 8, 12, 10, 11);

  // Buildings (Family Video, Palace Arcade, Hawkins Post, Town Hall)
  fillRect(tiles, 3, 3, 9, 5, 1); // Family Video
  fillRect(tiles, 22, 3, 9, 5, 1); // Palace Arcade
  fillRect(tiles, 3, 17, 8, 5, 1); // Hawkins Post
  fillRect(tiles, 23, 17, 8, 5, 1); // Creel Approach Gatehouse

  // Openings / paths to portals
  fillRect(tiles, 15, 0, 4, 3, 0); // North to School
  fillRect(tiles, 31, 11, 3, 3, 10); // East to Mirkwood Forest
  fillRect(tiles, 15, 21, 4, 3, 10); // South to Cemetery
  fillRect(tiles, 0, 11, 3, 3, 10); // West to Creel House Road

  // Paved doorway aprons for downtown Hawkins interiors
  fillRect(tiles, 6, 8, 3, 2, 11); // Police Station / Family Video wing
  fillRect(tiles, 25, 8, 3, 2, 11); // Palace Arcade entrance
  fillRect(tiles, 6, 15, 3, 2, 11); // Hawkins Public Library entrance
  fillRect(tiles, 25, 15, 3, 2, 11); // Starcourt Mall approach

  return {
    id: 'hawkins',
    name: 'Centro de Hawkins (1986)',
    subtitle: 'Rua Principal · Family Video & Arcade',
    biome: 'hawkins',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.28,
    ambientTint: '#0e1429',
    fogColor: '#1e2948',
    fogDensity: 0.16,
    isUpsideDown: false,
    musicTrack: 'hawkins',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 14 * TILE_SIZE },
    checkpointPos: { x: 14 * TILE_SIZE, y: 12 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_hawkins_school',
        x: 17 * TILE_SIZE,
        y: 1.4 * TILE_SIZE,
        width: TILE_SIZE * 3,
        height: TILE_SIZE * 1.4,
        targetMap: 'school',
        targetX: 17 * TILE_SIZE,
        targetY: 20.5 * TILE_SIZE,
        label: 'Hawkins High School',
      },
      {
        id: 'p_hawkins_forest',
        x: 32.5 * TILE_SIZE,
        y: 12.5 * TILE_SIZE,
        width: TILE_SIZE * 1.6,
        height: TILE_SIZE * 3,
        targetMap: 'forest',
        targetX: 2.8 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Floresta Mirkwood',
      },
      {
        id: 'p_hawkins_cemetery',
        x: 17 * TILE_SIZE,
        y: 22.6 * TILE_SIZE,
        width: TILE_SIZE * 3,
        height: TILE_SIZE * 1.4,
        targetMap: 'cemetery',
        targetX: 17 * TILE_SIZE,
        targetY: 3.2 * TILE_SIZE,
        label: 'Cemitério de Roane Hill',
      },
      {
        id: 'p_hawkins_creel',
        x: 1.4 * TILE_SIZE,
        y: 12.5 * TILE_SIZE,
        width: TILE_SIZE * 1.6,
        height: TILE_SIZE * 3,
        targetMap: 'creel_house',
        targetX: 30.5 * TILE_SIZE,
        targetY: 12.5 * TILE_SIZE,
        label: 'Casa Creel',
      },
      {
        id: 'p_hawkins_police',
        x: 7.5 * TILE_SIZE,
        y: 8.4 * TILE_SIZE,
        width: TILE_SIZE * 2.2,
        height: TILE_SIZE * 1.0,
        targetMap: 'police_station',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Delegacia de Hawkins',
      },
      {
        id: 'p_hawkins_arcade',
        x: 26.5 * TILE_SIZE,
        y: 8.4 * TILE_SIZE,
        width: TILE_SIZE * 2.2,
        height: TILE_SIZE * 1.0,
        targetMap: 'arcade_interior',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Palace Arcade',
      },
      {
        id: 'p_hawkins_library',
        x: 7.5 * TILE_SIZE,
        y: 16.5 * TILE_SIZE,
        width: TILE_SIZE * 2.2,
        height: TILE_SIZE * 1.0,
        targetMap: 'hawkins_library',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Biblioteca Pública',
      },
      {
        id: 'p_hawkins_starcourt',
        x: 26.5 * TILE_SIZE,
        y: 16.5 * TILE_SIZE,
        width: TILE_SIZE * 2.2,
        height: TILE_SIZE * 1.0,
        targetMap: 'starcourt_mall',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Shopping Starcourt',
      },
    ],
    interactables: [
      {
        id: 'npc_robin',
        kind: 'npc',
        x: 17 * TILE_SIZE,
        y: 10.6 * TILE_SIZE,
        label: 'Robin Buckley',
        spriteId: 'robin',
        dialogueId: 'intro_robin',
      },
      {
        id: 'cp_hawkins',
        kind: 'checkpoint',
        x: 13.5 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Rádio Cerebro (Checkpoint)',
        spriteId: 'checkpoint',
      },
      {
        id: 'chest_hawkins_1',
        kind: 'chest',
        x: 21 * TILE_SIZE,
        y: 9.2 * TILE_SIZE,
        label: 'Caixa do Arcade',
        spriteId: 'chest',
        itemId: 'eggo',
        itemQty: 2,
      },
    ],
    lights: [
      { x: 7.5 * TILE_SIZE, y: 8.4 * TILE_SIZE, radius: 220, color: '#38bdf8', intensity: 0.9, flicker: true },
      { x: 26.5 * TILE_SIZE, y: 8.4 * TILE_SIZE, radius: 240, color: '#ec4899', intensity: 0.95, flicker: true },
      { x: 7.5 * TILE_SIZE, y: 16.5 * TILE_SIZE, radius: 210, color: '#34d399', intensity: 0.85 },
      { x: 26.5 * TILE_SIZE, y: 16.5 * TILE_SIZE, radius: 230, color: '#f472b6', intensity: 0.9, flicker: true },
      { x: 17 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 260, color: '#f59e0b', intensity: 0.85 },
      { x: 17 * TILE_SIZE, y: 2.5 * TILE_SIZE, radius: 180, color: '#fbbf24', intensity: 0.7 },
      { x: 2.5 * TILE_SIZE, y: 12.5 * TILE_SIZE, radius: 180, color: '#ef4444', intensity: 0.75, flicker: true },
      { x: 31.5 * TILE_SIZE, y: 12.5 * TILE_SIZE, radius: 170, color: '#fbbf24', intensity: 0.7 },
      { x: 17 * TILE_SIZE, y: 21.5 * TILE_SIZE, radius: 180, color: '#93c5fd', intensity: 0.65 },
    ],
    enemySpawns: [
      { id: 'hk_dog_1', kind: 'demodog', x: 17.0 * TILE_SIZE, y: 7.2 * TILE_SIZE },
      { id: 'hk_bat_1', kind: 'demobat', x: 21.8 * TILE_SIZE, y: 12.2 * TILE_SIZE },
    ],
  };
}

function createSchoolMap(): GameMapDefinition {
  const tiles = makeGrid(5); // Checkered linoleum
  borderWall(tiles, 1);

  // Classrooms & hallway dividers
  fillRect(tiles, 1, 2, 11, 7, 1);
  fillRect(tiles, 22, 2, 11, 7, 1);
  fillRect(tiles, 3, 4, 7, 4, 4); // Counselor room floor
  fillRect(tiles, 24, 4, 7, 4, 4); // Archive room floor

  // Doorways into rooms
  fillRect(tiles, 6, 8, 2, 2, 5);
  fillRect(tiles, 26, 8, 2, 2, 5);

  // Central gym / locker hall columns
  fillRect(tiles, 10, 13, 2, 3, 1);
  fillRect(tiles, 22, 13, 2, 3, 1);

  // South exit to Hawkins & West walkway to Hawkins Public Library
  fillRect(tiles, 15, 22, 4, 2, 5);
  fillRect(tiles, 0, 11, 2, 3, 5);

  return {
    id: 'school',
    name: 'Hawkins High School',
    subtitle: 'Corredores Noturnos · Sala da Conselheira',
    biome: 'school',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.36,
    ambientTint: '#111927',
    fogColor: '#1b283a',
    fogDensity: 0.14,
    isUpsideDown: false,
    musicTrack: 'horror',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 20 * TILE_SIZE },
    checkpointPos: { x: 17 * TILE_SIZE, y: 18.5 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_school_hawkins',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.4,
        height: TILE_SIZE * 1.4,
        targetMap: 'hawkins',
        targetX: 17 * TILE_SIZE,
        targetY: 3.4 * TILE_SIZE,
        label: 'Voltar para Hawkins',
      },
      {
        id: 'p_school_library',
        x: 1.2 * TILE_SIZE,
        y: 12.5 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 2.8,
        targetMap: 'hawkins_library',
        targetX: 30.2 * TILE_SIZE,
        targetY: 12.5 * TILE_SIZE,
        label: 'Biblioteca Pública',
      },
    ],
    interactables: [
      {
        id: 'doc_school_notes',
        kind: 'document',
        x: 6.5 * TILE_SIZE,
        y: 5.8 * TILE_SIZE,
        label: 'Fichas da Conselheira Kelley',
        spriteId: 'document',
        documentId: 'doc_counselor_notes',
      },
      {
        id: 'puz_school_lock',
        kind: 'puzzle',
        x: 27 * TILE_SIZE,
        y: 5.8 * TILE_SIZE,
        label: 'Cadeado de Frequência do Arquivo',
        spriteId: 'terminal',
        puzzleId: 'school_lock',
      },
      {
        id: 'chest_school_1',
        kind: 'chest',
        x: 17 * TILE_SIZE,
        y: 4.5 * TILE_SIZE,
        label: 'Armário de Suprimentos',
        spriteId: 'chest',
        itemId: 'medkit',
        itemQty: 2,
      },
      {
        id: 'cp_school',
        kind: 'checkpoint',
        x: 14 * TILE_SIZE,
        y: 18 * TILE_SIZE,
        label: 'Rádio da Escola (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 220, color: '#93c5fd', intensity: 0.85, flicker: true },
      { x: 6.5 * TILE_SIZE, y: 6 * TILE_SIZE, radius: 180, color: '#fde68a', intensity: 0.8 },
      { x: 27 * TILE_SIZE, y: 6 * TILE_SIZE, radius: 180, color: '#f87171', intensity: 0.8, flicker: true },
      { x: 17 * TILE_SIZE, y: 21 * TILE_SIZE, radius: 170, color: '#bae6fd', intensity: 0.7 },
    ],
    enemySpawns: [
      { id: 'sc_dog_1', kind: 'demodog', x: 12 * TILE_SIZE, y: 11 * TILE_SIZE },
      { id: 'sc_thrall_1', kind: 'thrall', x: 21 * TILE_SIZE, y: 11 * TILE_SIZE },
      { id: 'sc_bat_1', kind: 'demobat', x: 17 * TILE_SIZE, y: 6.5 * TILE_SIZE },
    ],
  };
}

function createForestMap(): GameMapDefinition {
  const tiles = makeGrid(2); // Forest floor
  borderWall(tiles, 3);

  // Dirt paths
  fillRect(tiles, 0, 10, 34, 4, 10);
  fillRect(tiles, 15, 2, 4, 21, 10);

  // Lover's Lake on lower right
  fillRect(tiles, 22, 15, 9, 6, 6);
  fillRect(tiles, 19, 17, 4, 2, 4); // Wooden dock

  // Tree clusters
  fillRect(tiles, 6, 3, 5, 5, 3);
  fillRect(tiles, 23, 4, 4, 4, 3);
  fillRect(tiles, 5, 16, 6, 5, 3);

  // Northeast quarry trail toward Mirkwood Depths
  fillRect(tiles, 28, 4, 6, 3, 10);
  fillRect(tiles, 28, 6, 3, 5, 10);

  // Portal exits
  fillRect(tiles, 0, 11, 2, 3, 10); // West to Hawkins
  fillRect(tiles, 32, 11, 2, 3, 10); // East to Lab
  fillRect(tiles, 15, 22, 4, 2, 10); // South to Cemetery
  fillRect(tiles, 15, 0, 4, 3, 10); // North trail to Byers House

  return {
    id: 'forest',
    name: 'Floresta Mirkwood',
    subtitle: 'Trilha Sombria · Lago dos Namorados',
    biome: 'forest',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.34,
    ambientTint: '#0b191b',
    fogColor: '#163438',
    fogDensity: 0.24,
    isUpsideDown: false,
    musicTrack: 'horror',
    defaultSpawn: { x: 4 * TILE_SIZE, y: 12 * TILE_SIZE },
    checkpointPos: { x: 13 * TILE_SIZE, y: 11 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_forest_hawkins',
        x: 1.2 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3,
        targetMap: 'hawkins',
        targetX: 30.2 * TILE_SIZE,
        targetY: 12.5 * TILE_SIZE,
        label: 'Centro de Hawkins',
      },
      {
        id: 'p_forest_lab',
        x: 32.8 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3,
        targetMap: 'lab',
        targetX: 3.2 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Laboratório de Hawkins',
      },
      {
        id: 'p_forest_cemetery',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3,
        height: TILE_SIZE * 1.4,
        targetMap: 'cemetery',
        targetX: 30.2 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Cemitério de Roane Hill',
      },
      {
        id: 'p_forest_byers',
        x: 17 * TILE_SIZE,
        y: 1.4 * TILE_SIZE,
        width: TILE_SIZE * 3,
        height: TILE_SIZE * 1.4,
        targetMap: 'byers_house',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Casa dos Byers',
      },
      {
        id: 'p_forest_depths',
        x: 32.6 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 2.6,
        targetMap: 'mirkwood_depths',
        targetX: 3.6 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Profundezas de Mirkwood',
      },
    ],
    interactables: [
      {
        id: 'npc_eddie',
        kind: 'npc',
        x: 19.5 * TILE_SIZE,
        y: 17.8 * TILE_SIZE,
        label: 'Eddie Munson',
        spriteId: 'eddie',
        dialogueId: 'eddie_forest',
      },
      {
        id: 'doc_eddie',
        kind: 'document',
        x: 17 * TILE_SIZE,
        y: 4.5 * TILE_SIZE,
        label: 'Partitura do Hellfire',
        spriteId: 'document',
        documentId: 'doc_eddie_note',
      },
      {
        id: 'chest_forest_pick',
        kind: 'chest',
        x: 21 * TILE_SIZE,
        y: 17.8 * TILE_SIZE,
        label: 'Estojo de Guitarra',
        spriteId: 'chest',
        itemId: 'eddie_pick',
        itemQty: 1,
      },
      {
        id: 'cp_forest',
        kind: 'checkpoint',
        x: 13.5 * TILE_SIZE,
        y: 11 * TILE_SIZE,
        label: 'Fogueira de Mirkwood (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 13.5 * TILE_SIZE, y: 11 * TILE_SIZE, radius: 220, color: '#f97316', intensity: 0.9, flicker: true },
      { x: 25 * TILE_SIZE, y: 17.5 * TILE_SIZE, radius: 230, color: '#ef4444', intensity: 0.75, flicker: true },
      { x: 17 * TILE_SIZE, y: 4.5 * TILE_SIZE, radius: 150, color: '#60a5fa', intensity: 0.65 },
    ],
    enemySpawns: [
      { id: 'fo_dog_1', kind: 'demodog', x: 10 * TILE_SIZE, y: 12 * TILE_SIZE },
      { id: 'fo_dog_2', kind: 'demodog', x: 24 * TILE_SIZE, y: 11 * TILE_SIZE },
      { id: 'fo_bat_1', kind: 'demobat', x: 17 * TILE_SIZE, y: 7.5 * TILE_SIZE },
      { id: 'fo_vine_1', kind: 'mind_vine', x: 27 * TILE_SIZE, y: 12.5 * TILE_SIZE },
    ],
  };
}

function createCemeteryMap(): GameMapDefinition {
  const tiles = makeGrid(2);
  borderWall(tiles, 1); // Iron stone wall

  // Gravel paths
  fillRect(tiles, 15, 2, 4, 20, 10);
  fillRect(tiles, 4, 10, 29, 4, 10);
  fillRect(tiles, 11, 14, 12, 6, 11); // Memorial plaza

  // Tombstone blocks (navigable around them)
  for (const [tx, ty] of [
    [6, 5], [10, 5], [22, 5], [26, 5],
    [6, 16], [9, 16], [24, 16], [27, 16],
  ]) {
    tiles[ty][tx] = 1;
  }

  // Portal exits
  fillRect(tiles, 15, 0, 4, 3, 10); // North to Hawkins
  fillRect(tiles, 32, 10, 2, 4, 10); // East to Forest
  fillRect(tiles, 0, 10, 4, 4, 10); // West back-road to Byers House
  fillRect(tiles, 15, 21, 4, 2, 7); // Crimson Rift crack to Upside Down

  return {
    id: 'cemetery',
    name: 'Cemitério de Roane Hill',
    subtitle: 'Memorial · A Fenda da Melodia',
    biome: 'cemetery',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.36,
    ambientTint: '#111022',
    fogColor: '#272448',
    fogDensity: 0.26,
    isUpsideDown: false,
    musicTrack: 'horror',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 4 * TILE_SIZE },
    checkpointPos: { x: 14 * TILE_SIZE, y: 8 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_cem_hawkins',
        x: 17 * TILE_SIZE,
        y: 1.4 * TILE_SIZE,
        width: TILE_SIZE * 3,
        height: TILE_SIZE * 1.4,
        targetMap: 'hawkins',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Centro de Hawkins',
      },
      {
        id: 'p_cem_forest',
        x: 32.6 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3,
        targetMap: 'forest',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Floresta Mirkwood',
      },
      {
        id: 'p_cem_byers',
        x: 1.2 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3,
        targetMap: 'byers_house',
        targetX: 3.8 * TILE_SIZE,
        targetY: 12.5 * TILE_SIZE,
        label: 'Estrada da Casa dos Byers',
      },
      {
        id: 'p_cem_upsidedown',
        x: 17 * TILE_SIZE,
        y: 21.8 * TILE_SIZE,
        width: TILE_SIZE * 3,
        height: TILE_SIZE * 1.6,
        targetMap: 'upside_down',
        targetX: 17 * TILE_SIZE,
        targetY: 20.2 * TILE_SIZE,
        label: 'Fenda do Mundo Invertido',
        requiredFlag: 'alpha_demogorgon_defeated',
        lockedMessage: 'A fenda pulsa selada! Desbloqueie o Laboratório e derrote o Demogorgon Alfa nos Túneis primeiro.',
      },
    ],
    interactables: [
      {
        id: 'npc_joyce',
        kind: 'npc',
        x: 17 * TILE_SIZE,
        y: 15.5 * TILE_SIZE,
        label: 'Joyce Byers',
        spriteId: 'joyce',
        dialogueId: 'joyce_cemetery',
      },
      {
        id: 'chest_cem_1',
        kind: 'chest',
        x: 7.5 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Mochila Abandonada',
        spriteId: 'chest',
        itemId: 'new_coke',
        itemQty: 2,
      },
      {
        id: 'cp_cemetery',
        kind: 'checkpoint',
        x: 14 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        label: 'Lanterna Memorial (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 21.5 * TILE_SIZE, radius: 240, color: '#dc2626', intensity: 1.0, flicker: true },
      { x: 17 * TILE_SIZE, y: 15.5 * TILE_SIZE, radius: 190, color: '#fde68a', intensity: 0.75 },
      { x: 14 * TILE_SIZE, y: 8 * TILE_SIZE, radius: 160, color: '#93c5fd', intensity: 0.7 },
    ],
    enemySpawns: [
      { id: 'cm_bat_1', kind: 'demobat', x: 10 * TILE_SIZE, y: 11 * TILE_SIZE },
      { id: 'cm_thrall_1', kind: 'thrall', x: 24 * TILE_SIZE, y: 11 * TILE_SIZE },
      { id: 'cm_gorgon_1', kind: 'demogorgon', x: 22 * TILE_SIZE, y: 17.5 * TILE_SIZE },
    ],
  };
}

function createCreelHouseMap(): GameMapDefinition {
  const tiles = makeGrid(4); // Victorian wood floor
  borderWall(tiles, 1);

  // Grand foyer carpet
  fillRect(tiles, 14, 4, 6, 16, 9);
  fillRect(tiles, 5, 10, 24, 4, 9);

  // Interior Victorian walls
  fillRect(tiles, 10, 2, 1, 7, 1);
  fillRect(tiles, 23, 2, 1, 7, 1);
  fillRect(tiles, 10, 15, 1, 7, 1);
  fillRect(tiles, 23, 15, 1, 7, 1);

  // East exit back to Hawkins & North attic staircase
  fillRect(tiles, 32, 10, 2, 4, 4);
  fillRect(tiles, 15, 0, 4, 3, 4);

  return {
    id: 'creel_house',
    name: 'A Casa Creel',
    subtitle: 'Mansão Abandonada · O Relógio de Pêndulo',
    biome: 'creel_house',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.38,
    ambientTint: '#1b1116',
    fogColor: '#361a24',
    fogDensity: 0.22,
    isUpsideDown: false,
    musicTrack: 'horror',
    defaultSpawn: { x: 29 * TILE_SIZE, y: 12 * TILE_SIZE },
    checkpointPos: { x: 26 * TILE_SIZE, y: 12 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_creel_hawkins',
        x: 32.6 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.2,
        targetMap: 'hawkins',
        targetX: 3.4 * TILE_SIZE,
        targetY: 12.5 * TILE_SIZE,
        label: 'Estrada para Hawkins',
      },
      {
        id: 'p_creel_attic',
        x: 17 * TILE_SIZE,
        y: 1.4 * TILE_SIZE,
        width: TILE_SIZE * 3.0,
        height: TILE_SIZE * 1.4,
        targetMap: 'creel_attic',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Sótão da Casa Creel',
        requiredFlag: 'creel_clock_solved',
        lockedMessage: 'A escada para o Sótão Creel está selada! Resolva o Relógio de Pêndulo primeiro.',
      },
    ],
    interactables: [
      {
        id: 'npc_creel_echo',
        kind: 'lore_prop',
        x: 20 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Sussurro do Sótão',
        spriteId: 'clock_echo',
        dialogueId: 'creel_whisper',
      },
      {
        id: 'doc_creel',
        kind: 'document',
        x: 5.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Diário de Victor Creel',
        spriteId: 'document',
        documentId: 'doc_creel_diary',
      },
      {
        id: 'puz_creel_clock',
        kind: 'puzzle',
        x: 17 * TILE_SIZE,
        y: 5 * TILE_SIZE,
        label: 'Relógio de Pêndulo Creel',
        spriteId: 'grandfather_clock',
        puzzleId: 'creel_clock',
      },
      {
        id: 'chest_creel_compass',
        kind: 'chest',
        x: 5.5 * TILE_SIZE,
        y: 18.5 * TILE_SIZE,
        label: 'Baú do Sótão Creel',
        spriteId: 'chest',
        itemId: 'creel_compass',
        itemQty: 1,
      },
      {
        id: 'cp_creel',
        kind: 'checkpoint',
        x: 26 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Candelabro de Entrada (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 5 * TILE_SIZE, radius: 240, color: '#ef4444', intensity: 0.95, flicker: true },
      { x: 26 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 190, color: '#f59e0b', intensity: 0.8 },
      { x: 5.5 * TILE_SIZE, y: 5.5 * TILE_SIZE, radius: 160, color: '#fbbf24', intensity: 0.7 },
      { x: 17 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 210, color: '#fb7185', intensity: 0.65, flicker: true },
    ],
    enemySpawns: [
      { id: 'cr_thrall_1', kind: 'thrall', x: 15 * TILE_SIZE, y: 9 * TILE_SIZE },
      { id: 'cr_thrall_2', kind: 'thrall', x: 19 * TILE_SIZE, y: 16 * TILE_SIZE },
      { id: 'cr_bat_1', kind: 'demobat', x: 7 * TILE_SIZE, y: 12 * TILE_SIZE },
      { id: 'cr_gorgon_1', kind: 'demogorgon', x: 14 * TILE_SIZE, y: 12 * TILE_SIZE },
    ],
  };
}

function createLabMap(): GameMapDefinition {
  const tiles = makeGrid(5); // Lab sterile floor
  borderWall(tiles, 1);

  // Rainbow room & containment partitions
  fillRect(tiles, 10, 2, 1, 7, 1);
  fillRect(tiles, 22, 2, 1, 7, 1);
  fillRect(tiles, 10, 15, 1, 7, 1);
  fillRect(tiles, 22, 15, 1, 7, 1);

  // Isolation tank pool in center-north
  fillRect(tiles, 14, 4, 5, 3, 6);

  // West exit to Forest & East Elevator to Underground
  fillRect(tiles, 0, 10, 2, 4, 5);
  fillRect(tiles, 31, 10, 3, 4, 11);

  return {
    id: 'lab',
    name: 'Laboratório de Hawkins',
    subtitle: 'Ala do Arco-Íris · Projeto NINA',
    biome: 'lab',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.32,
    ambientTint: '#0d1a24',
    fogColor: '#13313d',
    fogDensity: 0.16,
    isUpsideDown: false,
    musicTrack: 'horror',
    defaultSpawn: { x: 4 * TILE_SIZE, y: 12 * TILE_SIZE },
    checkpointPos: { x: 7 * TILE_SIZE, y: 12 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_lab_forest',
        x: 1.2 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.2,
        targetMap: 'forest',
        targetX: 30.2 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Floresta Mirkwood',
      },
      {
        id: 'p_lab_underground',
        x: 32.5 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.6,
        height: TILE_SIZE * 3.2,
        targetMap: 'underground',
        targetX: 3.4 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Elevador — Túneis Subterrâneos',
        requiredFlag: 'lab_terminal_solved',
        lockedMessage: 'Elevador bloqueado! Insira a senha no Terminal NINA (procure o Dossiê 001).',
      },
    ],
    interactables: [
      {
        id: 'npc_hopper',
        kind: 'npc',
        x: 8.5 * TILE_SIZE,
        y: 10.5 * TILE_SIZE,
        label: 'Jim Hopper',
        spriteId: 'hopper',
        dialogueId: 'hopper_lab',
      },
      {
        id: 'doc_lab_001',
        kind: 'document',
        x: 5.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Dossiê Confidencial: Sujeito 001',
        spriteId: 'document',
        documentId: 'doc_nina_dossier',
      },
      {
        id: 'puz_lab_nina',
        kind: 'puzzle',
        x: 27.5 * TILE_SIZE,
        y: 6 * TILE_SIZE,
        label: 'Terminal de Segurança NINA',
        spriteId: 'terminal',
        puzzleId: 'lab_terminal',
      },
      {
        id: 'chest_lab_1',
        kind: 'chest',
        x: 27 * TILE_SIZE,
        y: 18.5 * TILE_SIZE,
        label: 'Armário Médico do Lab',
        spriteId: 'chest',
        itemId: 'medkit',
        itemQty: 2,
      },
      {
        id: 'cp_lab',
        kind: 'checkpoint',
        x: 7 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Console de Energia (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 16.5 * TILE_SIZE, y: 5.5 * TILE_SIZE, radius: 240, color: '#38bdf8', intensity: 0.9, flicker: true },
      { x: 27.5 * TILE_SIZE, y: 6 * TILE_SIZE, radius: 190, color: '#22c55e', intensity: 0.85 },
      { x: 31.5 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 190, color: '#ef4444', intensity: 0.85, flicker: true },
      { x: 7 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 190, color: '#e0f2fe', intensity: 0.75 },
    ],
    enemySpawns: [
      { id: 'lb_dog_1', kind: 'demodog', x: 15 * TILE_SIZE, y: 12 * TILE_SIZE },
      { id: 'lb_thrall_1', kind: 'thrall', x: 24 * TILE_SIZE, y: 12 * TILE_SIZE },
      { id: 'lb_gorgon_1', kind: 'demogorgon', x: 18 * TILE_SIZE, y: 17 * TILE_SIZE },
    ],
  };
}

function createUndergroundMap(): GameMapDefinition {
  const tiles = makeGrid(7); // Organic tunnel crust
  borderWall(tiles, 8); // Vine walls

  // Organic cavern pillars
  fillRect(tiles, 8, 4, 3, 4, 8);
  fillRect(tiles, 8, 16, 3, 4, 8);
  fillRect(tiles, 18, 4, 3, 3, 8);
  fillRect(tiles, 18, 17, 3, 3, 8);

  // Wide boss arena on right
  fillRect(tiles, 21, 6, 10, 12, 7);

  // Portals
  fillRect(tiles, 0, 10, 2, 4, 11); // West back to Lab
  fillRect(tiles, 32, 10, 2, 4, 7); // East rift to Upside Down
  fillRect(tiles, 15, 0, 4, 3, 11); // North blast hatch to Russian Bunker

  return {
    id: 'underground',
    name: 'Túneis Subterrâneos',
    subtitle: 'Raízes da Colmeia · Covil do Alfa',
    biome: 'underground',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.38,
    ambientTint: '#1a0a14',
    fogColor: '#3a1122',
    fogDensity: 0.28,
    isUpsideDown: true,
    musicTrack: 'upside_down',
    defaultSpawn: { x: 4 * TILE_SIZE, y: 12 * TILE_SIZE },
    checkpointPos: { x: 5.5 * TILE_SIZE, y: 12 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_under_lab',
        x: 1.2 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.2,
        targetMap: 'lab',
        targetX: 30 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Laboratório de Hawkins',
      },
      {
        id: 'p_under_bunker',
        x: 16.5 * TILE_SIZE,
        y: 1.4 * TILE_SIZE,
        width: TILE_SIZE * 2.8,
        height: TILE_SIZE * 1.4,
        targetMap: 'russian_bunker',
        targetX: 30.0 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Bunker Subterrâneo de Starcourt',
      },
      {
        id: 'p_under_upsidedown',
        x: 32.6 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.6,
        height: TILE_SIZE * 3.2,
        targetMap: 'upside_down',
        targetX: 4 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Atravessar para o Mundo Invertido',
        requiredFlag: 'alpha_demogorgon_defeated',
        lockedMessage: 'O Demogorgon Alfa bloqueia a fenda com sua energia! Derrote-o primeiro.',
      },
    ],
    interactables: [
      {
        id: 'doc_tunnel',
        kind: 'document',
        x: 12 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Registro da Expedição',
        spriteId: 'document',
        documentId: 'doc_tunnel_log',
      },
      {
        id: 'chest_under_1',
        kind: 'chest',
        x: 14 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Caixa de Suprimentos Subterrânea',
        spriteId: 'chest',
        itemId: 'walkman_tape',
        itemQty: 2,
      },
      {
        id: 'cp_under',
        kind: 'checkpoint',
        x: 5.5 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Sinalizador de Emergência (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 5.5 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 190, color: '#fb923c', intensity: 0.85, flicker: true },
      { x: 26 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 280, color: '#dc2626', intensity: 0.95, flicker: true },
      { x: 14 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 190, color: '#a855f7', intensity: 0.7 },
    ],
    enemySpawns: [
      { id: 'un_vine_1', kind: 'mind_vine', x: 14 * TILE_SIZE, y: 9 * TILE_SIZE },
      { id: 'un_dog_1', kind: 'demodog', x: 15 * TILE_SIZE, y: 15 * TILE_SIZE },
      { id: 'un_alpha_boss', kind: 'alpha_demogorgon', x: 26 * TILE_SIZE, y: 12 * TILE_SIZE, isBoss: true },
    ],
  };
}

function createUpsideDownMap(): GameMapDefinition {
  const tiles = makeGrid(7); // Upside Down fleshy volcanic crust
  borderWall(tiles, 8);

  // Shattered Creel Spire approach & crimson lightning arena
  fillRect(tiles, 5, 5, 2, 3, 8);
  fillRect(tiles, 27, 5, 2, 3, 8);
  fillRect(tiles, 5, 16, 2, 3, 8);
  fillRect(tiles, 27, 16, 2, 3, 8);

  // Central sanctum platform
  fillRect(tiles, 11, 7, 12, 10, 11);

  // West portal to Underground, South portal to Cemetery, East to Upside Down Town, North to Mind Lair
  fillRect(tiles, 0, 10, 2, 4, 7);
  fillRect(tiles, 15, 22, 4, 2, 7);
  fillRect(tiles, 32, 10, 2, 4, 7);
  fillRect(tiles, 15, 0, 4, 3, 7);

  return {
    id: 'upside_down',
    name: 'O Mundo Invertido — Covil de Vecna',
    subtitle: 'Tempestade Rubra · Mansão Creel Invertida',
    biome: 'upside_down',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.36,
    ambientTint: '#1f060e',
    fogColor: '#4c0b1d',
    fogDensity: 0.32,
    isUpsideDown: true,
    musicTrack: 'upside_down',
    defaultSpawn: { x: 4 * TILE_SIZE, y: 12 * TILE_SIZE },
    checkpointPos: { x: 7.5 * TILE_SIZE, y: 12 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_ud_underground',
        x: 1.2 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.2,
        targetMap: 'underground',
        targetX: 30 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Túneis Subterrâneos',
      },
      {
        id: 'p_ud_cemetery',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.2,
        height: TILE_SIZE * 1.4,
        targetMap: 'cemetery',
        targetX: 17 * TILE_SIZE,
        targetY: 19.5 * TILE_SIZE,
        label: 'Retornar ao Cemitério',
      },
      {
        id: 'p_ud_town',
        x: 32.6 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.2,
        targetMap: 'upside_down_town',
        targetX: 3.6 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Hawkins Invertida',
      },
      {
        id: 'p_ud_mindlair',
        x: 17 * TILE_SIZE,
        y: 1.4 * TILE_SIZE,
        width: TILE_SIZE * 3.0,
        height: TILE_SIZE * 1.4,
        targetMap: 'mind_lair',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Santuário da Mente',
      },
    ],
    interactables: [
      {
        id: 'anchor_1',
        kind: 'anchor',
        x: 9 * TILE_SIZE,
        y: 6 * TILE_SIZE,
        label: 'Âncora Psíquica I (Purificar)',
        spriteId: 'anchor',
        flagToSet: 'anchor_1',
      },
      {
        id: 'anchor_2',
        kind: 'anchor',
        x: 25 * TILE_SIZE,
        y: 6 * TILE_SIZE,
        label: 'Âncora Psíquica II (Purificar)',
        spriteId: 'anchor',
        flagToSet: 'anchor_2',
      },
      {
        id: 'anchor_3',
        kind: 'anchor',
        x: 25 * TILE_SIZE,
        y: 18 * TILE_SIZE,
        label: 'Âncora Psíquica III (Purificar)',
        spriteId: 'anchor',
        flagToSet: 'anchor_3',
      },
      {
        id: 'doc_ud_echo',
        kind: 'document',
        x: 9 * TILE_SIZE,
        y: 18 * TILE_SIZE,
        label: 'Eco Psíquico de Vecna',
        spriteId: 'document',
        documentId: 'doc_vecna_echo',
      },
      {
        id: 'npc_vecna_talk',
        kind: 'lore_prop',
        x: 17 * TILE_SIZE,
        y: 15.5 * TILE_SIZE,
        label: 'Fenda do Trono de Vecna',
        spriteId: 'clock_echo',
        dialogueId: 'vecna_confrontation',
      },
      {
        id: 'cp_ud',
        kind: 'checkpoint',
        x: 7.5 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Fenda Estável (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 11 * TILE_SIZE, radius: 340, color: '#e11d48', intensity: 1.0, flicker: true },
      { x: 9 * TILE_SIZE, y: 6 * TILE_SIZE, radius: 190, color: '#f43f5e', intensity: 0.85, flicker: true },
      { x: 25 * TILE_SIZE, y: 6 * TILE_SIZE, radius: 190, color: '#f43f5e', intensity: 0.85, flicker: true },
      { x: 25 * TILE_SIZE, y: 18 * TILE_SIZE, radius: 190, color: '#f43f5e', intensity: 0.85, flicker: true },
      { x: 7.5 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 190, color: '#38bdf8', intensity: 0.8 },
    ],
    enemySpawns: [
      { id: 'ud_bat_1', kind: 'demobat', x: 12 * TILE_SIZE, y: 17 * TILE_SIZE },
      { id: 'ud_bat_2', kind: 'demobat', x: 22 * TILE_SIZE, y: 7 * TILE_SIZE },
      { id: 'ud_vine_1', kind: 'mind_vine', x: 22 * TILE_SIZE, y: 17 * TILE_SIZE },
      { id: 'ud_vecna_boss', kind: 'vecna', x: 17 * TILE_SIZE, y: 10.5 * TILE_SIZE, isBoss: true },
    ],
  };
}

function createArcadeInteriorMap(): GameMapDefinition {
  const tiles = makeGrid(9); // Neon 1980s arcade carpet
  borderWall(tiles, 1);

  // Back technician alcove & central cabinet divider partitions
  fillRect(tiles, 10, 2, 1, 6, 1);
  fillRect(tiles, 23, 2, 1, 6, 1);
  fillRect(tiles, 9, 13, 3, 2, 1);
  fillRect(tiles, 22, 13, 3, 2, 1);

  // Checkered walkway down the center & to east Starcourt alley
  fillRect(tiles, 15, 8, 4, 15, 5);
  fillRect(tiles, 15, 22, 4, 2, 5);
  fillRect(tiles, 32, 11, 2, 3, 5);

  return {
    id: 'arcade_interior',
    name: 'Palace Arcade',
    subtitle: 'Salão de Fliperamas · Dig Dug & Recordes',
    biome: 'arcade_interior',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.24,
    ambientTint: '#140c29',
    fogColor: '#2d144d',
    fogDensity: 0.14,
    isUpsideDown: false,
    musicTrack: 'hawkins',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 20.4 * TILE_SIZE },
    checkpointPos: { x: 14 * TILE_SIZE, y: 19.5 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_arcade_hawkins',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.2,
        height: TILE_SIZE * 1.4,
        targetMap: 'hawkins',
        targetX: 26.5 * TILE_SIZE,
        targetY: 9.6 * TILE_SIZE,
        label: 'Rua Principal de Hawkins',
      },
      {
        id: 'p_arcade_starcourt',
        x: 32.6 * TILE_SIZE,
        y: 12.5 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 2.8,
        targetMap: 'starcourt_mall',
        targetX: 3.8 * TILE_SIZE,
        targetY: 12.5 * TILE_SIZE,
        label: 'Passagem — Shopping Starcourt',
      },
    ],
    interactables: [
      {
        id: 'npc_murray',
        kind: 'npc',
        x: 17 * TILE_SIZE,
        y: 14.5 * TILE_SIZE,
        label: 'Murray Bauman',
        spriteId: 'murray',
        dialogueId: 'murray_arcade',
      },
      {
        id: 'doc_arcade_scores',
        kind: 'document',
        x: 6 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Placar do Palace Arcade (MADMAX)',
        spriteId: 'document',
        documentId: 'doc_arcade_scores',
      },
      {
        id: 'puz_arcade_cipher',
        kind: 'puzzle',
        x: 27.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Fliperama Dig Dug — Modo Secreto',
        spriteId: 'terminal',
        puzzleId: 'arcade_cipher',
      },
      {
        id: 'chest_arcade_1',
        kind: 'chest',
        x: 6.5 * TILE_SIZE,
        y: 18.5 * TILE_SIZE,
        label: 'Balcão de Prêmios do Arcade',
        spriteId: 'chest',
        itemId: 'arcade_token_charm',
        itemQty: 1,
      },
      {
        id: 'cp_arcade',
        kind: 'checkpoint',
        x: 14 * TILE_SIZE,
        y: 19.5 * TILE_SIZE,
        label: 'Terminal de Fichas (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 14.5 * TILE_SIZE, radius: 220, color: '#ec4899', intensity: 0.9, flicker: true },
      { x: 6 * TILE_SIZE, y: 5.5 * TILE_SIZE, radius: 200, color: '#38bdf8', intensity: 0.85 },
      { x: 27.5 * TILE_SIZE, y: 5.5 * TILE_SIZE, radius: 210, color: '#a855f7', intensity: 0.9, flicker: true },
      { x: 17 * TILE_SIZE, y: 21 * TILE_SIZE, radius: 190, color: '#f472b6', intensity: 0.8 },
    ],
    enemySpawns: [
      { id: 'arc_bat_1', kind: 'demobat', x: 7.5 * TILE_SIZE, y: 10.5 * TILE_SIZE },
      { id: 'arc_thrall_1', kind: 'thrall', x: 25.5 * TILE_SIZE, y: 9.5 * TILE_SIZE },
      { id: 'arc_dog_1', kind: 'demodog', x: 17 * TILE_SIZE, y: 6.5 * TILE_SIZE },
    ],
  };
}

function createStarcourtMallMap(): GameMapDefinition {
  const tiles = makeGrid(5); // Bright 1986 mall terrazzo tile
  borderWall(tiles, 1);

  // Central food court & Scoops Ahoy concourse
  fillRect(tiles, 9, 8, 16, 9, 11);
  // Storefront dividers along north service dock & side wings
  fillRect(tiles, 1, 2, 9, 5, 1); // Scoops Ahoy back freezer wall
  fillRect(tiles, 24, 2, 9, 5, 1); // Starcourt theater wall
  fillRect(tiles, 3, 4, 5, 3, 4); // Scoops Ahoy counter floor
  fillRect(tiles, 5, 6, 2, 2, 5); // Door into Scoops Ahoy
  // Decorative fountain pool in upper concourse
  fillRect(tiles, 15, 10, 4, 2, 6);

  // Portals: South to Hawkins, West to Arcade, North Service Elevator to Russian Bunker
  fillRect(tiles, 15, 22, 4, 2, 5);
  fillRect(tiles, 0, 11, 2, 3, 5);
  fillRect(tiles, 15, 0, 4, 3, 11);

  return {
    id: 'starcourt_mall',
    name: 'Shopping Starcourt',
    subtitle: 'Praça de Alimentação · Scoops Ahoy & Doca',
    biome: 'starcourt_mall',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.21,
    ambientTint: '#111630',
    fogColor: '#252652',
    fogDensity: 0.12,
    isUpsideDown: false,
    musicTrack: 'hawkins',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 20.4 * TILE_SIZE },
    checkpointPos: { x: 13.5 * TILE_SIZE, y: 19 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_starcourt_hawkins',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.4,
        height: TILE_SIZE * 1.4,
        targetMap: 'hawkins',
        targetX: 26.5 * TILE_SIZE,
        targetY: 15.3 * TILE_SIZE,
        label: 'Centro de Hawkins',
      },
      {
        id: 'p_starcourt_arcade',
        x: 1.2 * TILE_SIZE,
        y: 12.5 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 2.8,
        targetMap: 'arcade_interior',
        targetX: 30.2 * TILE_SIZE,
        targetY: 12.5 * TILE_SIZE,
        label: 'Palace Arcade',
      },
      {
        id: 'p_starcourt_bunker',
        x: 17 * TILE_SIZE,
        y: 1.4 * TILE_SIZE,
        width: TILE_SIZE * 3.0,
        height: TILE_SIZE * 1.4,
        targetMap: 'russian_bunker',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Elevador — Bunker de Starcourt',
      },
    ],
    interactables: [
      {
        id: 'npc_robin_starcourt',
        kind: 'npc',
        x: 6 * TILE_SIZE,
        y: 8.5 * TILE_SIZE,
        label: 'Robin (Scoops Ahoy)',
        spriteId: 'robin',
        dialogueId: 'robin_starcourt',
      },
      {
        id: 'npc_erica',
        kind: 'npc',
        x: 24 * TILE_SIZE,
        y: 16.5 * TILE_SIZE,
        label: 'Erica Sinclair',
        spriteId: 'erica',
        dialogueId: 'erica_starcourt',
      },
      {
        id: 'doc_starcourt_manifest',
        kind: 'document',
        x: 17 * TILE_SIZE,
        y: 4.5 * TILE_SIZE,
        label: 'Manifesto de Carga da Doca',
        spriteId: 'document',
        documentId: 'doc_starcourt_manifest',
      },
      {
        id: 'chest_starcourt_1',
        kind: 'chest',
        x: 5.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Armário da Scoops Ahoy',
        spriteId: 'chest',
        itemId: 'scoops_cap',
        itemQty: 1,
      },
      {
        id: 'cp_starcourt',
        kind: 'checkpoint',
        x: 13.5 * TILE_SIZE,
        y: 19 * TILE_SIZE,
        label: 'Quiosque de Rádio Starcourt (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 6 * TILE_SIZE, y: 8.5 * TILE_SIZE, radius: 220, color: '#38bdf8', intensity: 0.9 },
      { x: 17 * TILE_SIZE, y: 11 * TILE_SIZE, radius: 260, color: '#f472b6', intensity: 0.9, flicker: true },
      { x: 24 * TILE_SIZE, y: 16.5 * TILE_SIZE, radius: 200, color: '#fbbf24', intensity: 0.8 },
      { x: 17 * TILE_SIZE, y: 4.5 * TILE_SIZE, radius: 210, color: '#ef4444', intensity: 0.85, flicker: true },
    ],
    enemySpawns: [
      { id: 'sc_mall_dog_1', kind: 'demodog', x: 11 * TILE_SIZE, y: 14 * TILE_SIZE },
      { id: 'sc_mall_thrall_1', kind: 'thrall', x: 27 * TILE_SIZE, y: 11 * TILE_SIZE },
      { id: 'sc_mall_gorgon_1', kind: 'demogorgon', x: 17 * TILE_SIZE, y: 7.2 * TILE_SIZE },
    ],
  };
}

function createPoliceStationMap(): GameMapDefinition {
  const tiles = makeGrid(5); // Institutional precinct floor
  borderWall(tiles, 1);

  // Chief Hopper's office (NW) & Evidence Vault / Holding Cells (NE)
  fillRect(tiles, 1, 2, 11, 8, 1);
  fillRect(tiles, 22, 2, 11, 8, 1);
  fillRect(tiles, 3, 4, 7, 5, 4); // Hopper's hardwood office
  fillRect(tiles, 24, 4, 7, 5, 11); // Evidence vault concrete
  fillRect(tiles, 6, 9, 2, 2, 4); // Door to Hopper's office
  fillRect(tiles, 26, 9, 2, 2, 5); // Door to Evidence Vault

  // Central reception desks partition
  fillRect(tiles, 14, 13, 6, 2, 1);

  // Portals: South to Hawkins, East to Library
  fillRect(tiles, 15, 22, 4, 2, 5);
  fillRect(tiles, 32, 11, 2, 3, 5);

  return {
    id: 'police_station',
    name: 'Delegacia de Hawkins',
    subtitle: 'Escritório do Chefe Hopper · Sala de Evidências',
    biome: 'police_station',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.25,
    ambientTint: '#101824',
    fogColor: '#1f2d42',
    fogDensity: 0.13,
    isUpsideDown: false,
    musicTrack: 'hawkins',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 20.4 * TILE_SIZE },
    checkpointPos: { x: 13.5 * TILE_SIZE, y: 19 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_police_hawkins',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.4,
        height: TILE_SIZE * 1.4,
        targetMap: 'hawkins',
        targetX: 7.5 * TILE_SIZE,
        targetY: 9.6 * TILE_SIZE,
        label: 'Centro de Hawkins',
      },
      {
        id: 'p_police_library',
        x: 32.6 * TILE_SIZE,
        y: 12.5 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 2.8,
        targetMap: 'hawkins_library',
        targetX: 3.8 * TILE_SIZE,
        targetY: 12.5 * TILE_SIZE,
        label: 'Biblioteca Pública',
      },
    ],
    interactables: [
      {
        id: 'npc_hopper_station',
        kind: 'npc',
        x: 6.5 * TILE_SIZE,
        y: 6.2 * TILE_SIZE,
        label: 'Chefe Jim Hopper',
        spriteId: 'hopper',
        dialogueId: 'hopper_station',
      },
      {
        id: 'doc_hopper_casefile',
        kind: 'document',
        x: 9 * TILE_SIZE,
        y: 6.2 * TILE_SIZE,
        label: 'Pasta Confidencial 1959 (Caso Creel)',
        spriteId: 'document',
        documentId: 'doc_hopper_casefile',
      },
      {
        id: 'chest_police_1',
        kind: 'chest',
        x: 27.5 * TILE_SIZE,
        y: 6 * TILE_SIZE,
        label: 'Cofre de Evidências de Hawkins',
        spriteId: 'chest',
        itemId: 'hopper_badge',
        itemQty: 1,
      },
      {
        id: 'cp_police',
        kind: 'checkpoint',
        x: 13.5 * TILE_SIZE,
        y: 19 * TILE_SIZE,
        label: 'Rádio da Patrulha (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 6.5 * TILE_SIZE, y: 6.2 * TILE_SIZE, radius: 210, color: '#fbbf24', intensity: 0.88 },
      { x: 27.5 * TILE_SIZE, y: 6 * TILE_SIZE, radius: 200, color: '#38bdf8', intensity: 0.85 },
      { x: 17 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 230, color: '#93c5fd', intensity: 0.8, flicker: true },
      { x: 17 * TILE_SIZE, y: 20.5 * TILE_SIZE, radius: 180, color: '#fde68a', intensity: 0.72 },
    ],
    enemySpawns: [
      { id: 'pol_thrall_1', kind: 'thrall', x: 10.5 * TILE_SIZE, y: 14.5 * TILE_SIZE },
      { id: 'pol_dog_1', kind: 'demodog', x: 23.5 * TILE_SIZE, y: 14.5 * TILE_SIZE },
      { id: 'pol_bat_1', kind: 'demobat', x: 17 * TILE_SIZE, y: 6.5 * TILE_SIZE },
    ],
  };
}

function createByersHouseMap(): GameMapDefinition {
  const tiles = makeGrid(2); // Woodland yard around the Byers home
  borderWall(tiles, 3);

  // Main wooden house interior (central-left) + tool shed (top-right)
  fillRect(tiles, 5, 4, 17, 13, 1);
  fillRect(tiles, 6, 5, 15, 11, 4); // Warm hardwood floor
  fillRect(tiles, 9, 7, 9, 6, 9); // Living room woven rug
  fillRect(tiles, 12, 16, 3, 2, 4); // Front porch doorway
  fillRect(tiles, 21, 9, 2, 3, 4); // Side door to backyard & shed

  // Backyard tool shed
  fillRect(tiles, 25, 4, 6, 6, 1);
  fillRect(tiles, 26, 5, 4, 4, 4);
  fillRect(tiles, 27, 9, 2, 2, 10); // Shed door

  // Gravel driveway & connecting paths
  fillRect(tiles, 12, 18, 7, 6, 10); // South trail to Mirkwood
  fillRect(tiles, 0, 11, 5, 3, 10); // West lane to Cemetery
  fillRect(tiles, 4, 11, 2, 3, 4); // West side door

  return {
    id: 'byers_house',
    name: 'Casa dos Byers',
    subtitle: 'Parede das Luzes de Natal · Galpão dos Fundos',
    biome: 'byers_house',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.27,
    ambientTint: '#1a1412',
    fogColor: '#33251e',
    fogDensity: 0.15,
    isUpsideDown: false,
    musicTrack: 'horror',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 20.4 * TILE_SIZE },
    checkpointPos: { x: 13.5 * TILE_SIZE, y: 19.5 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_byers_forest',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.2,
        height: TILE_SIZE * 1.4,
        targetMap: 'forest',
        targetX: 15.5 * TILE_SIZE,
        targetY: 3.5 * TILE_SIZE,
        label: 'Floresta Mirkwood',
      },
      {
        id: 'p_byers_cemetery',
        x: 1.2 * TILE_SIZE,
        y: 12.5 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 2.8,
        targetMap: 'cemetery',
        targetX: 3.8 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Cemitério de Roane Hill',
      },
    ],
    interactables: [
      {
        id: 'npc_joyce_byers',
        kind: 'npc',
        x: 11 * TILE_SIZE,
        y: 10.5 * TILE_SIZE,
        label: 'Joyce Byers',
        spriteId: 'joyce',
        dialogueId: 'joyce_byers_house',
      },
      {
        id: 'puz_byers_lights',
        kind: 'puzzle',
        x: 14 * TILE_SIZE,
        y: 6.2 * TILE_SIZE,
        label: 'Parede das Luzes de Natal',
        spriteId: 'christmas_wall',
        puzzleId: 'byers_lights',
      },
      {
        id: 'doc_will_sketchbook',
        kind: 'document',
        x: 8 * TILE_SIZE,
        y: 7 * TILE_SIZE,
        label: 'Caderno de Desenhos de Will',
        spriteId: 'document',
        documentId: 'doc_will_sketchbook',
      },
      {
        id: 'chest_byers_1',
        kind: 'chest',
        x: 28 * TILE_SIZE,
        y: 6.8 * TILE_SIZE,
        label: 'Caixa de Ferramentas do Galpão',
        spriteId: 'chest',
        itemId: 'byers_lantern',
        itemQty: 1,
      },
      {
        id: 'cp_byers',
        kind: 'checkpoint',
        x: 13.5 * TILE_SIZE,
        y: 19.5 * TILE_SIZE,
        label: 'Varanda dos Byers (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 14 * TILE_SIZE, y: 6.2 * TILE_SIZE, radius: 240, color: '#f59e0b', intensity: 0.95, flicker: true },
      { x: 11 * TILE_SIZE, y: 10.5 * TILE_SIZE, radius: 190, color: '#fde68a', intensity: 0.8 },
      { x: 28 * TILE_SIZE, y: 6.8 * TILE_SIZE, radius: 180, color: '#fb7185', intensity: 0.78, flicker: true },
      { x: 13.5 * TILE_SIZE, y: 19.5 * TILE_SIZE, radius: 180, color: '#fbbf24', intensity: 0.75 },
    ],
    enemySpawns: [
      { id: 'by_vine_1', kind: 'mind_vine', x: 25 * TILE_SIZE, y: 14.5 * TILE_SIZE },
      { id: 'by_dog_1', kind: 'demodog', x: 27.5 * TILE_SIZE, y: 18 * TILE_SIZE },
      { id: 'by_bat_1', kind: 'demobat', x: 18.5 * TILE_SIZE, y: 10.5 * TILE_SIZE },
    ],
  };
}

function createHawkinsLibraryMap(): GameMapDefinition {
  const tiles = makeGrid(4); // Polished historic oak library floor
  borderWall(tiles, 1);

  // Crimson reading carpets & bookstack wings
  fillRect(tiles, 10, 6, 14, 12, 9);
  fillRect(tiles, 6, 4, 2, 5, 1);
  fillRect(tiles, 26, 4, 2, 5, 1);
  fillRect(tiles, 6, 15, 2, 5, 1);
  fillRect(tiles, 26, 15, 2, 5, 1);

  // Portals: South to Hawkins, West to Police Station, East to School
  fillRect(tiles, 15, 22, 4, 2, 4);
  fillRect(tiles, 0, 11, 2, 3, 4);
  fillRect(tiles, 32, 11, 2, 3, 4);

  return {
    id: 'hawkins_library',
    name: 'Biblioteca Pública de Hawkins',
    subtitle: 'Ala de Microfilmes · Arquivos Históricos 1959',
    biome: 'hawkins_library',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.28,
    ambientTint: '#121821',
    fogColor: '#1e2c36',
    fogDensity: 0.14,
    isUpsideDown: false,
    musicTrack: 'horror',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 20.4 * TILE_SIZE },
    checkpointPos: { x: 14 * TILE_SIZE, y: 19 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_library_hawkins',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.4,
        height: TILE_SIZE * 1.4,
        targetMap: 'hawkins',
        targetX: 7.5 * TILE_SIZE,
        targetY: 15.3 * TILE_SIZE,
        label: 'Centro de Hawkins',
      },
      {
        id: 'p_library_police',
        x: 1.2 * TILE_SIZE,
        y: 12.5 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 2.8,
        targetMap: 'police_station',
        targetX: 30.2 * TILE_SIZE,
        targetY: 12.5 * TILE_SIZE,
        label: 'Delegacia de Hawkins',
      },
      {
        id: 'p_library_school',
        x: 32.6 * TILE_SIZE,
        y: 12.5 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 2.8,
        targetMap: 'school',
        targetX: 3.8 * TILE_SIZE,
        targetY: 12.5 * TILE_SIZE,
        label: 'Hawkins High School',
      },
    ],
    interactables: [
      {
        id: 'npc_owens_library',
        kind: 'npc',
        x: 17 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Dr. Sam Owens',
        spriteId: 'owens',
        dialogueId: 'owens_library',
      },
      {
        id: 'doc_creel_archive',
        kind: 'document',
        x: 11 * TILE_SIZE,
        y: 5 * TILE_SIZE,
        label: 'Microfilme — Hawkins Herald (1959)',
        spriteId: 'document',
        documentId: 'doc_creel_archive',
      },
      {
        id: 'doc_library_blueprint',
        kind: 'document',
        x: 23 * TILE_SIZE,
        y: 5 * TILE_SIZE,
        label: 'Planta Subterrânea de Hawkins',
        spriteId: 'document',
        documentId: 'doc_library_blueprint',
      },
      {
        id: 'chest_library_1',
        kind: 'chest',
        x: 17 * TILE_SIZE,
        y: 4.5 * TILE_SIZE,
        label: 'Arquivo Trancado da Biblioteca',
        spriteId: 'chest',
        itemId: 'psychic_ampoule',
        itemQty: 2,
      },
      {
        id: 'cp_library',
        kind: 'checkpoint',
        x: 14 * TILE_SIZE,
        y: 19 * TILE_SIZE,
        label: 'Mesa de Microfilmes (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 240, color: '#34d399', intensity: 0.85 },
      { x: 11 * TILE_SIZE, y: 5 * TILE_SIZE, radius: 190, color: '#fde68a', intensity: 0.8 },
      { x: 23 * TILE_SIZE, y: 5 * TILE_SIZE, radius: 190, color: '#fde68a', intensity: 0.8 },
      { x: 17 * TILE_SIZE, y: 20.5 * TILE_SIZE, radius: 180, color: '#93c5fd', intensity: 0.72 },
    ],
    enemySpawns: [
      { id: 'lib_bat_1', kind: 'demobat', x: 10.5 * TILE_SIZE, y: 9.5 * TILE_SIZE },
      { id: 'lib_thrall_1', kind: 'thrall', x: 23.5 * TILE_SIZE, y: 9.5 * TILE_SIZE },
      { id: 'lib_vine_1', kind: 'mind_vine', x: 23.5 * TILE_SIZE, y: 16.5 * TILE_SIZE },
    ],
  };
}

function createMirkwoodDepthsMap(): GameMapDefinition {
  const tiles = makeGrid(2); // Deep misty woodland
  borderWall(tiles, 3);

  // Quarry dirt roads & clearing
  fillRect(tiles, 0, 10, 31, 4, 10);
  fillRect(tiles, 15, 4, 4, 20, 10);
  fillRect(tiles, 12, 8, 10, 8, 11); // Quarry rock shelf

  // Dense pine outcrops & flooded quarry basin
  fillRect(tiles, 8, 4, 3, 3, 3);
  fillRect(tiles, 24, 4, 3, 3, 3);
  fillRect(tiles, 7, 16, 3, 3, 3);
  fillRect(tiles, 23, 16, 6, 4, 6); // Flooded quarry pool

  // Portals: West back to Forest, South to Lover's Lake Rift
  fillRect(tiles, 0, 11, 2, 3, 10);
  fillRect(tiles, 15, 22, 4, 2, 10);

  return {
    id: 'mirkwood_depths',
    name: 'Profundezas de Mirkwood',
    subtitle: 'Pedreira Nebulosa · Trilha do Penhasco',
    biome: 'mirkwood_depths',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.34,
    ambientTint: '#0a161a',
    fogColor: '#152e36',
    fogDensity: 0.25,
    isUpsideDown: false,
    musicTrack: 'horror',
    defaultSpawn: { x: 4 * TILE_SIZE, y: 12 * TILE_SIZE },
    checkpointPos: { x: 6 * TILE_SIZE, y: 12 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_depths_forest',
        x: 1.2 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.0,
        targetMap: 'forest',
        targetX: 30.0 * TILE_SIZE,
        targetY: 5.5 * TILE_SIZE,
        label: 'Floresta Mirkwood',
      },
      {
        id: 'p_depths_lake',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.0,
        height: TILE_SIZE * 1.4,
        targetMap: 'lovers_lake_rift',
        targetX: 17 * TILE_SIZE,
        targetY: 3.6 * TILE_SIZE,
        label: 'Fenda do Lago dos Namorados',
      },
    ],
    interactables: [
      {
        id: 'doc_quarry_survey',
        kind: 'document',
        x: 17 * TILE_SIZE,
        y: 5 * TILE_SIZE,
        label: 'Laudo Geológico da Pedreira',
        spriteId: 'document',
        documentId: 'doc_quarry_survey',
      },
      {
        id: 'rift_mirkwood',
        kind: 'dynamic_rift',
        x: 20 * TILE_SIZE,
        y: 13.5 * TILE_SIZE,
        label: 'Fenda Instável da Pedreira',
        spriteId: 'anchor',
      },
      {
        id: 'chest_depths_1',
        kind: 'chest',
        x: 28.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Caixa de Exploração da Pedreira',
        spriteId: 'chest',
        itemId: 'dimension_shard',
        itemQty: 1,
      },
      {
        id: 'cp_depths',
        kind: 'checkpoint',
        x: 6 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Sinalizador da Pedreira (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 6 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 190, color: '#38bdf8', intensity: 0.8 },
      { x: 20 * TILE_SIZE, y: 13.5 * TILE_SIZE, radius: 240, color: '#e11d48', intensity: 0.92, flicker: true },
      { x: 17 * TILE_SIZE, y: 5 * TILE_SIZE, radius: 170, color: '#fbbf24', intensity: 0.72 },
      { x: 26 * TILE_SIZE, y: 18 * TILE_SIZE, radius: 200, color: '#22d3ee', intensity: 0.75, flicker: true },
    ],
    enemySpawns: [
      { id: 'md_hound_1', kind: 'mist_hound', x: 15 * TILE_SIZE, y: 8 * TILE_SIZE },
      { id: 'md_spider_1', kind: 'spore_spider', x: 22 * TILE_SIZE, y: 11 * TILE_SIZE },
      { id: 'md_hound_2', kind: 'mist_hound', x: 14 * TILE_SIZE, y: 15 * TILE_SIZE },
      { id: 'md_vine_1', kind: 'mind_vine', x: 28 * TILE_SIZE, y: 10 * TILE_SIZE },
    ],
  };
}

function createRussianBunkerMap(): GameMapDefinition {
  const tiles = makeGrid(5); // Reinforced steel bunker flooring
  borderWall(tiles, 1);

  // Containment corridors & reactor wing walls
  fillRect(tiles, 10, 2, 1, 6, 1);
  fillRect(tiles, 23, 2, 1, 6, 1);
  fillRect(tiles, 10, 15, 1, 6, 1);
  fillRect(tiles, 23, 15, 1, 6, 1);

  // Central reactor hall floor
  fillRect(tiles, 11, 8, 12, 8, 11);

  // Portals: South elevator to Starcourt Mall, East hatch to Underground
  fillRect(tiles, 15, 22, 4, 2, 11);
  fillRect(tiles, 32, 10, 2, 4, 11);

  return {
    id: 'russian_bunker',
    name: 'Bunker Subterrâneo de Starcourt',
    subtitle: 'Setor da Chave · Sala do Reator',
    biome: 'russian_bunker',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.28,
    ambientTint: '#111824',
    fogColor: '#1a2736',
    fogDensity: 0.16,
    isUpsideDown: false,
    musicTrack: 'horror',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 20.4 * TILE_SIZE },
    checkpointPos: { x: 14 * TILE_SIZE, y: 19 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_bunker_starcourt',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.0,
        height: TILE_SIZE * 1.4,
        targetMap: 'starcourt_mall',
        targetX: 17 * TILE_SIZE,
        targetY: 3.4 * TILE_SIZE,
        label: 'Shopping Starcourt',
      },
      {
        id: 'p_bunker_underground',
        x: 32.6 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.0,
        targetMap: 'underground',
        targetX: 16.5 * TILE_SIZE,
        targetY: 3.4 * TILE_SIZE,
        label: 'Túneis Subterrâneos',
      },
    ],
    interactables: [
      {
        id: 'npc_murray_bunker',
        kind: 'npc',
        x: 13.5 * TILE_SIZE,
        y: 16.5 * TILE_SIZE,
        label: 'Murray Bauman',
        spriteId: 'murray',
        dialogueId: 'murray_bunker',
      },
      {
        id: 'doc_bunker_codes',
        kind: 'document',
        x: 5.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Manual das Válvulas do Reator',
        spriteId: 'document',
        documentId: 'doc_bunker_codes',
      },
      {
        id: 'puz_bunker_reactor',
        kind: 'puzzle',
        x: 27.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Painel de Resfriamento do Reator',
        spriteId: 'terminal',
        puzzleId: 'bunker_reactor',
      },
      {
        id: 'chest_bunker_1',
        kind: 'chest',
        x: 5.5 * TILE_SIZE,
        y: 18.5 * TILE_SIZE,
        label: 'Cofre Blindado do Setor B',
        spriteId: 'chest',
        itemId: 'hellfire_aegis',
        itemQty: 1,
      },
      {
        id: 'cp_bunker',
        kind: 'checkpoint',
        x: 14 * TILE_SIZE,
        y: 19 * TILE_SIZE,
        label: 'Console de Emergência (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 11.5 * TILE_SIZE, radius: 280, color: '#ef4444', intensity: 0.95, flicker: true },
      { x: 27.5 * TILE_SIZE, y: 5.5 * TILE_SIZE, radius: 210, color: '#22c55e', intensity: 0.88 },
      { x: 5.5 * TILE_SIZE, y: 5.5 * TILE_SIZE, radius: 190, color: '#38bdf8', intensity: 0.82 },
      { x: 14 * TILE_SIZE, y: 19 * TILE_SIZE, radius: 190, color: '#fbbf24', intensity: 0.78 },
    ],
    enemySpawns: [
      { id: 'rb_sentry_1', kind: 'bunker_sentry', x: 7 * TILE_SIZE, y: 11 * TILE_SIZE },
      { id: 'rb_sentry_2', kind: 'bunker_sentry', x: 25 * TILE_SIZE, y: 16.5 * TILE_SIZE },
      {
        id: 'rb_crimson_boss',
        kind: 'crimson_demogorgon',
        x: 17 * TILE_SIZE,
        y: 11.5 * TILE_SIZE,
        isBoss: true,
      },
    ],
  };
}

function createCreelAtticMap(): GameMapDefinition {
  const tiles = makeGrid(4); // Creaking Victorian attic floorboards
  borderWall(tiles, 1);

  // Tattered crimson rug & wooden rafter columns
  fillRect(tiles, 11, 6, 12, 11, 9);
  fillRect(tiles, 7, 5, 2, 3, 1);
  fillRect(tiles, 25, 5, 2, 3, 1);
  fillRect(tiles, 7, 16, 2, 3, 1);
  fillRect(tiles, 25, 16, 2, 3, 1);

  // South staircase back to Creel House
  fillRect(tiles, 15, 22, 4, 2, 4);

  return {
    id: 'creel_attic',
    name: 'Sótão da Casa Creel',
    subtitle: 'Vitral da Rosa · Memória do Sujeito 001',
    biome: 'creel_attic',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.34,
    ambientTint: '#1c1018',
    fogColor: '#3a1a29',
    fogDensity: 0.22,
    isUpsideDown: false,
    musicTrack: 'horror',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 20.4 * TILE_SIZE },
    checkpointPos: { x: 14 * TILE_SIZE, y: 19 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_attic_creel',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.0,
        height: TILE_SIZE * 1.4,
        targetMap: 'creel_house',
        targetX: 17 * TILE_SIZE,
        targetY: 3.4 * TILE_SIZE,
        label: 'Descer para a Casa Creel',
      },
    ],
    interactables: [
      {
        id: 'lore_henry_echo',
        kind: 'lore_prop',
        x: 17 * TILE_SIZE,
        y: 15.5 * TILE_SIZE,
        label: 'Vitral Quebrado de Henry',
        spriteId: 'clock_echo',
        dialogueId: 'henry_memory_echo',
      },
      {
        id: 'doc_henry_journal',
        kind: 'document',
        x: 4.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Caderno Sombrio de Henry Creel',
        spriteId: 'document',
        documentId: 'doc_henry_journal',
      },
      {
        id: 'puz_creel_attic',
        kind: 'puzzle',
        x: 29 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Carrilhão Invertido do Sótão',
        spriteId: 'grandfather_clock',
        puzzleId: 'creel_attic_chimes',
      },
      {
        id: 'chest_attic_1',
        kind: 'chest',
        x: 4.5 * TILE_SIZE,
        y: 18.5 * TILE_SIZE,
        label: 'Relicário dos Creel',
        spriteId: 'chest',
        itemId: 'hawkins_chronometer',
        itemQty: 1,
      },
      {
        id: 'cp_attic',
        kind: 'checkpoint',
        x: 14 * TILE_SIZE,
        y: 19 * TILE_SIZE,
        label: 'Lamparina do Sótão (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 9.5 * TILE_SIZE, radius: 280, color: '#e11d48', intensity: 0.95, flicker: true },
      { x: 29 * TILE_SIZE, y: 5.5 * TILE_SIZE, radius: 190, color: '#f59e0b', intensity: 0.85, flicker: true },
      { x: 4.5 * TILE_SIZE, y: 5.5 * TILE_SIZE, radius: 180, color: '#fb7185', intensity: 0.78 },
      { x: 14 * TILE_SIZE, y: 19 * TILE_SIZE, radius: 180, color: '#fde68a', intensity: 0.76 },
    ],
    enemySpawns: [
      { id: 'ca_spider_1', kind: 'spore_spider', x: 11 * TILE_SIZE, y: 12 * TILE_SIZE },
      { id: 'ca_thrall_1', kind: 'thrall', x: 23 * TILE_SIZE, y: 12 * TILE_SIZE },
      {
        id: 'ca_henry_boss',
        kind: 'henry_echo',
        x: 17 * TILE_SIZE,
        y: 9.5 * TILE_SIZE,
        isBoss: true,
      },
    ],
  };
}

function createLoversLakeRiftMap(): GameMapDefinition {
  const tiles = makeGrid(2); // Moonlit lakeside shore
  borderWall(tiles, 3);

  // Muddy lake shore & central rift stone jetty
  fillRect(tiles, 7, 3, 20, 18, 10);
  fillRect(tiles, 13, 9, 8, 7, 11);

  // Glowing Lover's Lake waters flanking West and East
  fillRect(tiles, 2, 6, 5, 11, 6);
  fillRect(tiles, 27, 6, 5, 11, 6);

  // Portals: North to Mirkwood Depths, South submerged portal to Upside Down Town
  fillRect(tiles, 15, 0, 4, 3, 10);
  fillRect(tiles, 15, 21, 4, 3, 7);

  return {
    id: 'lovers_lake_rift',
    name: 'Fenda do Lago dos Namorados',
    subtitle: 'Margem Submersa · Watergate',
    biome: 'lovers_lake_rift',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.3,
    ambientTint: '#0c1828',
    fogColor: '#1b304c',
    fogDensity: 0.24,
    isUpsideDown: false,
    musicTrack: 'upside_down',
    defaultSpawn: { x: 17 * TILE_SIZE, y: 3.6 * TILE_SIZE },
    checkpointPos: { x: 13.5 * TILE_SIZE, y: 5 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_lake_depths',
        x: 17 * TILE_SIZE,
        y: 1.4 * TILE_SIZE,
        width: TILE_SIZE * 3.0,
        height: TILE_SIZE * 1.4,
        targetMap: 'mirkwood_depths',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Profundezas de Mirkwood',
      },
      {
        id: 'p_lake_ud_town',
        x: 17 * TILE_SIZE,
        y: 22.6 * TILE_SIZE,
        width: TILE_SIZE * 3.0,
        height: TILE_SIZE * 1.5,
        targetMap: 'upside_down_town',
        targetX: 17 * TILE_SIZE,
        targetY: 3.4 * TILE_SIZE,
        label: 'Mergulhar — Hawkins Invertida',
        requiredFlag: 'alpha_demogorgon_defeated',
        lockedMessage: 'O portal submerso Watergate está bloqueado pela energia do Demogorgon Alfa!',
      },
    ],
    interactables: [
      {
        id: 'npc_robin_lake',
        kind: 'npc',
        x: 20.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Robin Buckley',
        spriteId: 'robin',
        dialogueId: 'robin_lake',
      },
      {
        id: 'doc_lake_sonar',
        kind: 'document',
        x: 10 * TILE_SIZE,
        y: 6 * TILE_SIZE,
        label: 'Leitura de Sonar do Lago',
        spriteId: 'document',
        documentId: 'doc_lake_sonar',
      },
      {
        id: 'rift_lovers_lake',
        kind: 'dynamic_rift',
        x: 17 * TILE_SIZE,
        y: 10.5 * TILE_SIZE,
        label: 'Fenda Submersa Watergate',
        spriteId: 'anchor',
      },
      {
        id: 'chest_lake_1',
        kind: 'chest',
        x: 23.5 * TILE_SIZE,
        y: 16.5 * TILE_SIZE,
        label: 'Barco Naufragado do Lago',
        spriteId: 'chest',
        itemId: 'rift_crystal',
        itemQty: 2,
      },
      {
        id: 'cp_lake',
        kind: 'checkpoint',
        x: 13.5 * TILE_SIZE,
        y: 5 * TILE_SIZE,
        label: 'Boia Sinalizadora (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 10.5 * TILE_SIZE, radius: 260, color: '#e11d48', intensity: 0.96, flicker: true },
      { x: 17 * TILE_SIZE, y: 21.8 * TILE_SIZE, radius: 240, color: '#f43f5e', intensity: 0.95, flicker: true },
      { x: 5 * TILE_SIZE, y: 11 * TILE_SIZE, radius: 200, color: '#38bdf8', intensity: 0.78 },
      { x: 29 * TILE_SIZE, y: 11 * TILE_SIZE, radius: 200, color: '#38bdf8', intensity: 0.78 },
    ],
    enemySpawns: [
      { id: 'll_hound_1', kind: 'mist_hound', x: 10.5 * TILE_SIZE, y: 11.5 * TILE_SIZE },
      { id: 'll_spider_1', kind: 'spore_spider', x: 23.5 * TILE_SIZE, y: 11.5 * TILE_SIZE },
      { id: 'll_gorgon_1', kind: 'demogorgon', x: 17 * TILE_SIZE, y: 14.2 * TILE_SIZE },
    ],
  };
}

function createUpsideDownTownMap(): GameMapDefinition {
  const tiles = makeGrid(7); // Corrupted volcanic asphalt crust
  borderWall(tiles, 8);

  // Shattered Hawkins Main Street mirror
  fillRect(tiles, 2, 10, 30, 5, 11);
  fillRect(tiles, 14, 2, 6, 20, 11);

  // Ruined building shells choked by vines
  fillRect(tiles, 4, 4, 7, 4, 8);
  fillRect(tiles, 23, 4, 7, 4, 8);
  fillRect(tiles, 4, 16, 7, 4, 8);
  fillRect(tiles, 23, 16, 7, 4, 8);

  // Portals: West to Upside Down, North to Lover's Lake Rift, East to Dimension X
  fillRect(tiles, 0, 10, 2, 4, 7);
  fillRect(tiles, 15, 0, 4, 3, 7);
  fillRect(tiles, 32, 10, 2, 4, 7);

  return {
    id: 'upside_down_town',
    name: 'Hawkins Invertida',
    subtitle: 'Rua Principal em Ruínas · Espelho da Colmeia',
    biome: 'upside_down_town',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.34,
    ambientTint: '#160b1c',
    fogColor: '#311542',
    fogDensity: 0.28,
    isUpsideDown: true,
    musicTrack: 'upside_down',
    defaultSpawn: { x: 4 * TILE_SIZE, y: 12 * TILE_SIZE },
    checkpointPos: { x: 7 * TILE_SIZE, y: 12 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_udtown_ud',
        x: 1.2 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.0,
        targetMap: 'upside_down',
        targetX: 30.2 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Covil de Vecna',
      },
      {
        id: 'p_udtown_lake',
        x: 17 * TILE_SIZE,
        y: 1.4 * TILE_SIZE,
        width: TILE_SIZE * 3.0,
        height: TILE_SIZE * 1.4,
        targetMap: 'lovers_lake_rift',
        targetX: 17 * TILE_SIZE,
        targetY: 20.4 * TILE_SIZE,
        label: 'Fenda do Lago dos Namorados',
      },
      {
        id: 'p_udtown_dx',
        x: 32.6 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.0,
        targetMap: 'dimension_x',
        targetX: 3.6 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Dimensão X',
      },
    ],
    interactables: [
      {
        id: 'npc_owens_mirror',
        kind: 'npc',
        x: 13.5 * TILE_SIZE,
        y: 8.5 * TILE_SIZE,
        label: 'Eco do Dr. Owens',
        spriteId: 'owens',
        dialogueId: 'owens_mirror',
      },
      {
        id: 'doc_mirror_hawkins',
        kind: 'document',
        x: 21.5 * TILE_SIZE,
        y: 8.5 * TILE_SIZE,
        label: 'Crônica da Cidade Espelho',
        spriteId: 'document',
        documentId: 'doc_mirror_hawkins',
      },
      {
        id: 'rift_mirror_plaza',
        kind: 'dynamic_rift',
        x: 17 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Fenda da Praça Invertida',
        spriteId: 'anchor',
      },
      {
        id: 'chest_ud_town_1',
        kind: 'chest',
        x: 12.5 * TILE_SIZE,
        y: 18.5 * TILE_SIZE,
        label: 'Cofre da Dimensão Espelho',
        spriteId: 'chest',
        itemId: 'dimension_x_blade',
        itemQty: 1,
      },
      {
        id: 'cp_ud_town',
        kind: 'checkpoint',
        x: 7 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Rádio Invertido (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 280, color: '#c026d3', intensity: 0.94, flicker: true },
      { x: 7 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 190, color: '#38bdf8', intensity: 0.8 },
      { x: 31 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 220, color: '#f97316', intensity: 0.88, flicker: true },
      { x: 17 * TILE_SIZE, y: 2.5 * TILE_SIZE, radius: 190, color: '#ef4444', intensity: 0.82 },
    ],
    enemySpawns: [
      { id: 'ut_hound_1', kind: 'mist_hound', x: 14 * TILE_SIZE, y: 12 * TILE_SIZE },
      { id: 'ut_spider_1', kind: 'spore_spider', x: 21 * TILE_SIZE, y: 12 * TILE_SIZE },
      { id: 'ut_gorgon_1', kind: 'demogorgon', x: 17 * TILE_SIZE, y: 17.5 * TILE_SIZE },
    ],
  };
}

function createDimensionXMap(): GameMapDefinition {
  const tiles = makeGrid(7); // Volcanic amber-crimson wasteland
  borderWall(tiles, 8);

  // Obsidian rock spires framing the Survival Arena
  fillRect(tiles, 8, 5, 3, 3, 8);
  fillRect(tiles, 23, 5, 3, 3, 8);
  fillRect(tiles, 8, 16, 3, 3, 8);
  fillRect(tiles, 23, 16, 3, 3, 8);

  // Wide central arena platform for endgame & Ondas da Fenda
  fillRect(tiles, 12, 8, 10, 8, 11);

  // Portals: West to Upside Down Town, East to Mind Lair
  fillRect(tiles, 0, 10, 2, 4, 7);
  fillRect(tiles, 32, 10, 2, 4, 7);

  return {
    id: 'dimension_x',
    name: 'Dimensão X',
    subtitle: 'Planície das Tempestades · Arena das Ondas',
    biome: 'dimension_x',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.3,
    ambientTint: '#240f08',
    fogColor: '#4c1e10',
    fogDensity: 0.28,
    isUpsideDown: true,
    musicTrack: 'upside_down',
    defaultSpawn: { x: 4.2 * TILE_SIZE, y: 12 * TILE_SIZE },
    checkpointPos: { x: 6.5 * TILE_SIZE, y: 12 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_dx_udtown',
        x: 1.2 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.0,
        targetMap: 'upside_down_town',
        targetX: 30.0 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Hawkins Invertida',
      },
      {
        id: 'p_dx_mindlair',
        x: 32.6 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.0,
        targetMap: 'mind_lair',
        targetX: 3.6 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Santuário da Mente',
      },
    ],
    interactables: [
      {
        id: 'lore_dx_monolith',
        kind: 'lore_prop',
        x: 17 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Monólito da Dimensão X',
        spriteId: 'clock_echo',
        dialogueId: 'dimension_x_monolith',
      },
      {
        id: 'doc_dimension_x_log',
        kind: 'document',
        x: 12 * TILE_SIZE,
        y: 19.5 * TILE_SIZE,
        label: 'Relatório do Abismo Primordial',
        spriteId: 'document',
        documentId: 'doc_dimension_x_log',
      },
      {
        id: 'rift_dimension_x',
        kind: 'dynamic_rift',
        x: 21.5 * TILE_SIZE,
        y: 9 * TILE_SIZE,
        label: 'Fenda Primordial da Dimensão X',
        spriteId: 'anchor',
      },
      {
        id: 'chest_dx_1',
        kind: 'chest',
        x: 21.5 * TILE_SIZE,
        y: 19.5 * TILE_SIZE,
        label: 'Altar da Tempestade Rubra',
        spriteId: 'chest',
        itemId: 'vecna_bane_focus',
        itemQty: 1,
      },
      {
        id: 'cp_dx',
        kind: 'checkpoint',
        x: 6.5 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Farol da Dimensão X (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 320, color: '#f97316', intensity: 0.96, flicker: true },
      { x: 21.5 * TILE_SIZE, y: 9 * TILE_SIZE, radius: 220, color: '#ef4444', intensity: 0.92, flicker: true },
      { x: 6.5 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 190, color: '#38bdf8', intensity: 0.8 },
      { x: 17 * TILE_SIZE, y: 5.5 * TILE_SIZE, radius: 200, color: '#fbbf24', intensity: 0.86 },
    ],
    enemySpawns: [
      { id: 'dx_hound_1', kind: 'mist_hound', x: 14 * TILE_SIZE, y: 9 * TILE_SIZE },
      { id: 'dx_spider_1', kind: 'spore_spider', x: 20 * TILE_SIZE, y: 15 * TILE_SIZE },
      { id: 'dx_crimson_elite', kind: 'crimson_demogorgon', x: 17 * TILE_SIZE, y: 12 * TILE_SIZE },
    ],
  };
}

function createMindLairMap(): GameMapDefinition {
  const tiles = makeGrid(7); // Crimson neural abyss
  borderWall(tiles, 8);

  // Floating Mind Lair sanctum stone floor & pillars
  fillRect(tiles, 9, 6, 16, 12, 11);
  fillRect(tiles, 6, 5, 2, 2, 8);
  fillRect(tiles, 26, 5, 2, 2, 8);
  fillRect(tiles, 6, 17, 2, 2, 8);
  fillRect(tiles, 26, 17, 2, 2, 8);

  // Portals: West to Dimension X, South to Upside Down (Vecna's Lair)
  fillRect(tiles, 0, 10, 2, 4, 7);
  fillRect(tiles, 15, 22, 4, 2, 7);

  return {
    id: 'mind_lair',
    name: 'Santuário da Mente',
    subtitle: 'Núcleo do Abismo · Relógio Carmesim',
    biome: 'mind_lair',
    width: W,
    height: H,
    tileSize: TILE_SIZE,
    ambientDarkness: 0.34,
    ambientTint: '#1f050c',
    fogColor: '#4c081a',
    fogDensity: 0.31,
    isUpsideDown: true,
    musicTrack: 'upside_down',
    defaultSpawn: { x: 4.2 * TILE_SIZE, y: 12 * TILE_SIZE },
    checkpointPos: { x: 6.5 * TILE_SIZE, y: 12 * TILE_SIZE },
    tiles,
    portals: [
      {
        id: 'p_mindlair_dx',
        x: 1.2 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        width: TILE_SIZE * 1.5,
        height: TILE_SIZE * 3.0,
        targetMap: 'dimension_x',
        targetX: 30.0 * TILE_SIZE,
        targetY: 12 * TILE_SIZE,
        label: 'Dimensão X',
      },
      {
        id: 'p_mindlair_ud',
        x: 17 * TILE_SIZE,
        y: 22.8 * TILE_SIZE,
        width: TILE_SIZE * 3.0,
        height: TILE_SIZE * 1.4,
        targetMap: 'upside_down',
        targetX: 17 * TILE_SIZE,
        targetY: 3.4 * TILE_SIZE,
        label: 'Covil de Vecna',
      },
    ],
    interactables: [
      {
        id: 'lore_mind_lair',
        kind: 'lore_prop',
        x: 17 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        label: 'Núcleo da Colmeia Mental',
        spriteId: 'clock_echo',
        dialogueId: 'mind_lair_confrontation',
      },
      {
        id: 'doc_mind_lair_core',
        kind: 'document',
        x: 23 * TILE_SIZE,
        y: 15.5 * TILE_SIZE,
        label: 'Fragmento de Memória — 001',
        spriteId: 'document',
        documentId: 'doc_mind_lair_core',
      },
      {
        id: 'rift_mind_lair',
        kind: 'dynamic_rift',
        x: 11 * TILE_SIZE,
        y: 15.5 * TILE_SIZE,
        label: 'Fenda do Santuário Mental',
        spriteId: 'anchor',
      },
      {
        id: 'chest_mind_lair_1',
        kind: 'chest',
        x: 27 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Relicário do Núcleo Mental',
        spriteId: 'chest',
        itemId: 'dimension_shard',
        itemQty: 3,
      },
      {
        id: 'cp_mind_lair',
        kind: 'checkpoint',
        x: 6.5 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        label: 'Âncora Mental Estável (Checkpoint)',
        spriteId: 'checkpoint',
      },
    ],
    lights: [
      { x: 17 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 330, color: '#e11d48', intensity: 1.0, flicker: true },
      { x: 11 * TILE_SIZE, y: 15.5 * TILE_SIZE, radius: 200, color: '#c026d3', intensity: 0.9, flicker: true },
      { x: 27 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 200, color: '#fbbf24', intensity: 0.85 },
      { x: 6.5 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 190, color: '#38bdf8', intensity: 0.8 },
    ],
    enemySpawns: [
      { id: 'ml_spider_1', kind: 'spore_spider', x: 13 * TILE_SIZE, y: 8.5 * TILE_SIZE },
      { id: 'ml_thrall_1', kind: 'thrall', x: 21 * TILE_SIZE, y: 8.5 * TILE_SIZE },
      { id: 'ml_henry_guard', kind: 'henry_echo', x: 17 * TILE_SIZE, y: 12.5 * TILE_SIZE },
    ],
  };
}

const BASE_MAPS: Record<string, GameMapDefinition> = {
  hawkins: createHawkinsMap(),
  school: createSchoolMap(),
  forest: createForestMap(),
  cemetery: createCemeteryMap(),
  creel_house: createCreelHouseMap(),
  lab: createLabMap(),
  underground: createUndergroundMap(),
  upside_down: createUpsideDownMap(),
  arcade_interior: createArcadeInteriorMap(),
  starcourt_mall: createStarcourtMallMap(),
  police_station: createPoliceStationMap(),
  byers_house: createByersHouseMap(),
  hawkins_library: createHawkinsLibraryMap(),
  mirkwood_depths: createMirkwoodDepthsMap(),
  russian_bunker: createRussianBunkerMap(),
  creel_attic: createCreelAtticMap(),
  lovers_lake_rift: createLoversLakeRiftMap(),
  upside_down_town: createUpsideDownTownMap(),
  dimension_x: createDimensionXMap(),
  mind_lair: createMindLairMap(),
};

// Act II entry portals from existing maps (gated by story progress).
BASE_MAPS.hawkins.portals.push(
  { id: 'p_hawkins_hospital', x: 17 * TILE_SIZE, y: 8.2 * TILE_SIZE, width: TILE_SIZE * 2.2, height: TILE_SIZE, targetMap: 'hawkins_hospital', targetX: EXPANSION_MAPS.hawkins_hospital.defaultSpawn.x, targetY: EXPANSION_MAPS.hawkins_hospital.defaultSpawn.y, label: 'Hospital de Hawkins', requiredFlag: 'vecna_defeated', lockedMessage: 'O hospital está em quarentena. Derrote Vecna primeiro.' },
  { id: 'p_hawkins_wheeler', x: 11.5 * TILE_SIZE, y: 16.5 * TILE_SIZE, width: TILE_SIZE * 2.2, height: TILE_SIZE, targetMap: 'wheeler_house', targetX: EXPANSION_MAPS.wheeler_house.defaultSpawn.x, targetY: EXPANSION_MAPS.wheeler_house.defaultSpawn.y, label: 'Casa Wheeler', requiredFlag: 'act2_hospital_done', lockedMessage: 'A família Wheeler só abre a porta depois do hospital.' },
  { id: 'p_hawkins_sinclair', x: 22.5 * TILE_SIZE, y: 16.5 * TILE_SIZE, width: TILE_SIZE * 2.2, height: TILE_SIZE, targetMap: 'sinclair_house', targetX: EXPANSION_MAPS.sinclair_house.defaultSpawn.x, targetY: EXPANSION_MAPS.sinclair_house.defaultSpawn.y, label: 'Casa Sinclair', requiredFlag: 'act2_hospital_done', lockedMessage: 'Os Sinclair estão trancados em casa por enquanto.' },
  { id: 'p_hawkins_harrington', x: 17 * TILE_SIZE, y: 17.2 * TILE_SIZE, width: TILE_SIZE * 2.2, height: TILE_SIZE, targetMap: 'harrington_house', targetX: EXPANSION_MAPS.harrington_house.defaultSpawn.x, targetY: EXPANSION_MAPS.harrington_house.defaultSpawn.y, label: 'Casa Harrington', requiredFlag: 'act2_hospital_done', lockedMessage: 'Steve ainda não voltou para casa.' },
);
BASE_MAPS.forest.portals.push(
  { id: 'p_forest_trailer', x: 3.5 * TILE_SIZE, y: 5.5 * TILE_SIZE, width: TILE_SIZE * 2.2, height: TILE_SIZE, targetMap: 'trailer_park', targetX: EXPANSION_MAPS.trailer_park.defaultSpawn.x, targetY: EXPANSION_MAPS.trailer_park.defaultSpawn.y, label: 'Parque de Trailers', requiredFlag: 'act2_families_done', lockedMessage: 'A trilha dos trailers está bloqueada pela quarentena.' },
  { id: 'p_forest_quarry', x: 28.5 * TILE_SIZE, y: 8.5 * TILE_SIZE, width: TILE_SIZE * 2.2, height: TILE_SIZE, targetMap: 'quarry', targetX: EXPANSION_MAPS.quarry.defaultSpawn.x, targetY: EXPANSION_MAPS.quarry.defaultSpawn.y, label: 'Pedreira de Hawkins', requiredFlag: 'act2_families_done', lockedMessage: 'A pedreira está isolada até as famílias estarem seguras.' },
);

// Three ending anchors in the Heart of the Hive: the player's final choice.
EXPANSION_MAPS.heart_of_hive.interactables.push(
  { id: 'ending_anchor_seal', kind: 'anchor', x: 12 * TILE_SIZE, y: 8 * TILE_SIZE, label: 'Âncora do Selo — fechar o Abismo', spriteId: 'anchor', dialogueId: 'ending_seal', chapterMin: 14 },
  { id: 'ending_anchor_sacrifice', kind: 'anchor', x: 20 * TILE_SIZE, y: 6 * TILE_SIZE, label: 'Âncora do Sacrifício — pagar o preço', spriteId: 'anchor', dialogueId: 'ending_sacrifice', chapterMin: 14 },
  { id: 'ending_anchor_guardian', kind: 'anchor', x: 28 * TILE_SIZE, y: 8 * TILE_SIZE, label: 'Âncora do Guardião — vigiar a fenda', spriteId: 'anchor', dialogueId: 'ending_guardian', chapterMin: 14 },
);

export const GAME_MAPS = { ...BASE_MAPS, ...EXPANSION_MAPS } as Record<MapId, GameMapDefinition>;
export const TOTAL_MAPS = Object.keys(GAME_MAPS).length;

export const WORLD_MAP_NODES: Array<{
  id: MapId;
  xPct: number;
  yPct: number;
  connections: MapId[];
}> = [
  // Row 1 (y=9): North Hawkins & Creel Attic
  { id: 'creel_attic', xPct: 12, yPct: 9, connections: ['creel_house'] },
  { id: 'police_station', xPct: 37, yPct: 9, connections: ['hawkins', 'hawkins_library'] },
  { id: 'school', xPct: 62, yPct: 9, connections: ['hawkins', 'hawkins_library'] },
  { id: 'arcade_interior', xPct: 87, yPct: 9, connections: ['hawkins', 'starcourt_mall'] },

  // Row 2 (y=28): Downtown Interiors & Starcourt / Bunker
  { id: 'creel_house', xPct: 12, yPct: 28, connections: ['hawkins', 'creel_attic'] },
  { id: 'hawkins_library', xPct: 37, yPct: 28, connections: ['hawkins', 'school', 'police_station'] },
  { id: 'starcourt_mall', xPct: 63, yPct: 28, connections: ['hawkins', 'arcade_interior', 'russian_bunker'] },
  { id: 'russian_bunker', xPct: 88, yPct: 28, connections: ['starcourt_mall', 'underground'] },

  // Row 3 (y=48): Heart of Hawkins & Mirkwood Frontier
  { id: 'cemetery', xPct: 13, yPct: 48, connections: ['hawkins', 'forest', 'byers_house', 'upside_down'] },
  {
    id: 'hawkins',
    xPct: 38,
    yPct: 48,
    connections: [
      'school',
      'creel_house',
      'forest',
      'cemetery',
      'police_station',
      'hawkins_library',
      'arcade_interior',
      'starcourt_mall',
    ],
  },
  { id: 'forest', xPct: 63, yPct: 48, connections: ['hawkins', 'byers_house', 'lab', 'cemetery', 'mirkwood_depths'] },
  { id: 'mirkwood_depths', xPct: 88, yPct: 48, connections: ['forest', 'lovers_lake_rift'] },

  // Row 4 (y=68): Outskirts, Lab & Watergate Rift
  { id: 'byers_house', xPct: 13, yPct: 68, connections: ['forest', 'cemetery'] },
  { id: 'lab', xPct: 38, yPct: 68, connections: ['forest', 'underground'] },
  { id: 'underground', xPct: 63, yPct: 68, connections: ['lab', 'russian_bunker', 'upside_down'] },
  { id: 'lovers_lake_rift', xPct: 88, yPct: 68, connections: ['mirkwood_depths', 'upside_down_town'] },

  // Row 5 (y=88): Upside Down & Dimension X Endgame
  { id: 'upside_down', xPct: 13, yPct: 88, connections: ['cemetery', 'underground', 'upside_down_town', 'mind_lair'] },
  { id: 'upside_down_town', xPct: 38, yPct: 88, connections: ['upside_down', 'lovers_lake_rift', 'dimension_x'] },
  { id: 'dimension_x', xPct: 63, yPct: 88, connections: ['upside_down_town', 'mind_lair'] },
  { id: 'mind_lair', xPct: 88, yPct: 88, connections: ['dimension_x', 'upside_down'] },
  { id: 'hawkins_hospital', xPct: 25, yPct: 58, connections: ['hawkins', 'wheeler_house'] },
  { id: 'wheeler_house', xPct: 30, yPct: 38, connections: ['hawkins', 'sinclair_house', 'harrington_house'] },
  { id: 'sinclair_house', xPct: 45, yPct: 38, connections: ['hawkins', 'wheeler_house'] },
  { id: 'harrington_house', xPct: 55, yPct: 58, connections: ['hawkins', 'trailer_park'] },
  { id: 'trailer_park', xPct: 75, yPct: 58, connections: ['forest', 'quarry'] },
  { id: 'quarry', xPct: 88, yPct: 38, connections: ['forest', 'quarry_depths'] },
  { id: 'quarry_depths', xPct: 88, yPct: 78, connections: ['quarry', 'steelworks'] },
  { id: 'steelworks', xPct: 75, yPct: 88, connections: ['quarry_depths', 'hawkins_dam'] },
  { id: 'hawkins_dam', xPct: 55, yPct: 88, connections: ['steelworks', 'water_tower'] },
  { id: 'water_tower', xPct: 45, yPct: 78, connections: ['hawkins_dam', 'upside_down_school'] },
  { id: 'upside_down_school', xPct: 30, yPct: 78, connections: ['water_tower', 'upside_down_lab'] },
  { id: 'upside_down_lab', xPct: 25, yPct: 88, connections: ['upside_down_school', 'abyss_gate'] },
  { id: 'abyss_gate', xPct: 12, yPct: 68, connections: ['upside_down_lab', 'heart_of_hive'] },
  { id: 'heart_of_hive', xPct: 12, yPct: 58, connections: ['abyss_gate'] },
];

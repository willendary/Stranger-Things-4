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
      { x: 17 * TILE_SIZE, y: 12 * TILE_SIZE, radius: 260, color: '#f59e0b', intensity: 0.85 },
      { x: 17 * TILE_SIZE, y: 2.5 * TILE_SIZE, radius: 180, color: '#fbbf24', intensity: 0.7 },
      { x: 2.5 * TILE_SIZE, y: 12.5 * TILE_SIZE, radius: 180, color: '#ef4444', intensity: 0.75, flicker: true },
      { x: 31.5 * TILE_SIZE, y: 12.5 * TILE_SIZE, radius: 170, color: '#fbbf24', intensity: 0.7 },
      { x: 17 * TILE_SIZE, y: 21.5 * TILE_SIZE, radius: 180, color: '#93c5fd', intensity: 0.65 },
    ],
    enemySpawns: [
      { id: 'hk_dog_1', kind: 'demodog', x: 7.5 * TILE_SIZE, y: 12.5 * TILE_SIZE },
      { id: 'hk_bat_1', kind: 'demobat', x: 26 * TILE_SIZE, y: 12.5 * TILE_SIZE },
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

  // South exit to Hawkins
  fillRect(tiles, 15, 22, 4, 2, 5);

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
  fillRect(tiles, 23, 3, 6, 5, 3);
  fillRect(tiles, 5, 16, 6, 5, 3);

  // Portal exits
  fillRect(tiles, 0, 11, 2, 3, 10); // West to Hawkins
  fillRect(tiles, 32, 11, 2, 3, 10); // East to Lab
  fillRect(tiles, 15, 22, 4, 2, 10); // South to Cemetery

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

  // East exit back to Hawkins
  fillRect(tiles, 32, 10, 2, 4, 4);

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

  // West portal to Underground, South portal to Cemetery
  fillRect(tiles, 0, 10, 2, 4, 7);
  fillRect(tiles, 15, 22, 4, 2, 7);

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

export const GAME_MAPS: Record<MapId, GameMapDefinition> = {
  hawkins: createHawkinsMap(),
  school: createSchoolMap(),
  forest: createForestMap(),
  cemetery: createCemeteryMap(),
  creel_house: createCreelHouseMap(),
  lab: createLabMap(),
  underground: createUndergroundMap(),
  upside_down: createUpsideDownMap(),
};

export const WORLD_MAP_NODES: Array<{
  id: MapId;
  xPct: number;
  yPct: number;
  connections: MapId[];
}> = [
  { id: 'school', xPct: 46, yPct: 12, connections: ['hawkins'] },
  { id: 'creel_house', xPct: 16, yPct: 38, connections: ['hawkins'] },
  { id: 'hawkins', xPct: 46, yPct: 38, connections: ['school', 'creel_house', 'forest', 'cemetery'] },
  { id: 'forest', xPct: 77, yPct: 32, connections: ['hawkins', 'lab', 'cemetery'] },
  { id: 'lab', xPct: 80, yPct: 54, connections: ['forest', 'underground'] },
  { id: 'cemetery', xPct: 28, yPct: 68, connections: ['hawkins', 'forest', 'upside_down'] },
  { id: 'underground', xPct: 78, yPct: 76, connections: ['lab', 'upside_down'] },
  { id: 'upside_down', xPct: 48, yPct: 90, connections: ['cemetery', 'underground'] },
];

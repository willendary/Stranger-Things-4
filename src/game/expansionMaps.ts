// Act II expansion maps (chapters 8-14). Procedurally built at module load
// with a seeded builder: carved rooms + corridors (with loops), open areas
// with solid blocks, or tight mazes, depending on the map. Every obstacle
// placed after entities is kept only if a BFS from the spawn still reaches
// every portal, interactable and enemy, so no required area can seal off.
import type {
  EnemyKind,
  EnemySpawn,
  GameMapDefinition,
  MapId,
  MapInteractable,
  MapLight,
  MapPortal,
  TileType,
} from './types';

const TS = 48;
const W = 40;
const H = 28;
const SOLID: ReadonlySet<number> = new Set([1, 3, 6, 8]);

type Side = 'N' | 'S' | 'W' | 'E';
type Style = 'rooms' | 'open' | 'maze';

interface EntrySpec {
  side: Side;
  at: number; // tile column (N/S) or row (W/E) of the portal centre
  target: MapId;
  targetSide?: Side; // entry of the destination map we land on
  targetAt?: number;
  targetXY?: { x: number; y: number }; // landing in a pre-existing map (pixels)
  label: string;
  requiredFlag?: string;
  lockedMessage?: string;
}

interface MapSpec {
  id: MapId;
  name: string;
  subtitle: string;
  seed: number;
  style: Style;
  wall: TileType;
  floors: TileType[];
  hazard: TileType;
  hazardPatches: number;
  pillars: number;
  roomCount: number;
  roomW: [number, number];
  roomH: [number, number];
  corridorW: number;
  ambientDarkness: number;
  ambientTint: string;
  fogColor: string;
  fogDensity: number;
  isUpsideDown: boolean;
  musicTrack: GameMapDefinition['musicTrack'];
  chapter: number;
  entries: EntrySpec[]; // first entry is the spawn / return portal
  enemies: EnemyKind[];
  boss?: { id: string; kind: EnemyKind };
  interactables: MapInteractable[]; // positions assigned by the builder
  lightColors: string[];
  lightCount: number;
}

// ---------- seeded RNG ----------
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- interactable spec helpers (x/y filled by builder) ----------
const cp = (id: string, label: string, chapterMin: number): MapInteractable => ({
  id, kind: 'checkpoint', x: 0, y: 0, label, spriteId: 'checkpoint', chapterMin,
});
const npc = (
  id: string, label: string, spriteId: string, dialogueId: string, chapterMin: number,
): MapInteractable => ({
  id, kind: 'npc', x: 0, y: 0, label, spriteId, dialogueId, chapterMin,
});
const chest = (
  id: string, label: string, itemId: string, itemQty: number, chapterMin: number,
): MapInteractable => ({
  id, kind: 'chest', x: 0, y: 0, label, spriteId: 'chest', itemId, itemQty, chapterMin,
});
const doc = (
  id: string, label: string, documentId: string, chapterMin: number,
): MapInteractable => ({
  id, kind: 'document', x: 0, y: 0, label, spriteId: 'document', documentId, chapterMin,
});

// ---------- geometry helpers ----------
interface Pt { x: number; y: number }
const key = (x: number, y: number) => y * W + x;
const centre = (t: Pt): Pt => ({ x: (t.x + 0.5) * TS, y: (t.y + 0.5) * TS });

/** Portal centre tile for an entry, one tile inside the solid border. */
function portalTile(side: Side, at: number): Pt {
  switch (side) {
    case 'S': return { x: at, y: H - 2 };
    case 'N': return { x: at, y: 1 };
    case 'W': return { x: 1, y: at };
    case 'E': return { x: W - 2, y: at };
  }
}
/** Landing tile just inside an entry alcove. */
function landingTile(side: Side, at: number): Pt {
  switch (side) {
    case 'S': return { x: at, y: H - 4 };
    case 'N': return { x: at, y: 3 };
    case 'W': return { x: 3, y: at };
    case 'E': return { x: W - 4, y: at };
  }
}

function bfsReachable(tiles: TileType[][], from: Pt, targets: Pt[]): boolean {
  const seen = new Set<number>([key(from.x, from.y)]);
  const queue: Pt[] = [from];
  while (queue.length) {
    const cur = queue.pop() as Pt;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if (SOLID.has(tiles[ny][nx]) || seen.has(key(nx, ny))) continue;
      seen.add(key(nx, ny));
      queue.push({ x: nx, y: ny });
    }
  }
  return targets.every((t) => seen.has(key(t.x, t.y)));
}

// ---------- builder ----------
interface Room { x: number; y: number; w: number; h: number; cx: number; cy: number }

function buildMap(spec: MapSpec): GameMapDefinition {
  const rng = mulberry32(spec.seed);
  const rand = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  const tiles: TileType[][] = Array.from({ length: H }, () =>
    Array.from({ length: W }, () => (spec.style === 'open' ? spec.floors[0] : spec.wall)),
  );
  const set = (x: number, y: number, t: TileType) => {
    if (x >= 0 && y >= 0 && x < W && y < H) tiles[y][x] = t;
  };
  const rect = (x: number, y: number, w: number, h: number, t: TileType) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, t);
  };

  // Entry alcoves: 3-wide pockets carved from the border inward.
  const alcoveTiles = new Set<number>();
  for (const e of spec.entries) {
    const p = portalTile(e.side, e.at);
    const l = landingTile(e.side, e.at);
    const x0 = Math.min(p.x, l.x) - (e.side === 'N' || e.side === 'S' ? 1 : 0);
    const y0 = Math.min(p.y, l.y) - (e.side === 'W' || e.side === 'E' ? 1 : 0);
    const w = Math.abs(p.x - l.x) + 1 + (e.side === 'N' || e.side === 'S' ? 2 : 0);
    const h = Math.abs(p.y - l.y) + 1 + (e.side === 'W' || e.side === 'E' ? 2 : 0);
    rect(x0, y0, w, h, spec.floors[0]);
    for (let j = y0; j < y0 + h; j++) for (let i = x0; i < x0 + w; i++) alcoveTiles.add(key(i, j));
  }
  const spawnTile = landingTile(spec.entries[0].side, spec.entries[0].at);
  const portalTiles = spec.entries.map((e) => portalTile(e.side, e.at));

  const corridor = (a: Pt, b: Pt) => {
    const t = spec.floors[0];
    const cw = spec.corridorW;
    const horizFirst = rng() < 0.5;
    const legH = (y: number, x1: number, x2: number) => {
      for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++)
        for (let k = 0; k < cw; k++) set(x, y + k, t);
    };
    const legV = (x: number, y1: number, y2: number) => {
      for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++)
        for (let k = 0; k < cw; k++) set(x + k, y, t);
    };
    if (horizFirst) { legH(a.y, a.x, b.x); legV(b.x, a.y, b.y); }
    else { legV(a.x, a.y, b.y); legH(b.y, a.x, b.x); }
  };

  if (spec.style === 'open') {
    // Floor patches for variety, then solid blocks / hazard pools that are
    // only kept while every portal stays reachable from the spawn.
    for (let i = 0; i < 10; i++) {
      rect(rand(2, W - 10), rand(2, H - 8), rand(4, 9), rand(3, 6),
        spec.floors[rand(0, spec.floors.length - 1)]);
    }
    for (const t of alcoveTiles) tiles[Math.floor(t / W)][t % W] = spec.floors[0];
    const tryBlock = (tile: TileType, maxW: number, maxH: number) => {
      const w = rand(2, maxW);
      const h = rand(2, maxH);
      const x = rand(2, W - 2 - w);
      const y = rand(2, H - 2 - h);
      const cells: Pt[] = [];
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
        if (alcoveTiles.has(key(i, j))) return;
        if (Math.abs(i - spawnTile.x) <= 2 && Math.abs(j - spawnTile.y) <= 2) return;
        cells.push({ x: i, y: j });
      }
      const prev = cells.map((c) => tiles[c.y][c.x]);
      cells.forEach((c) => set(c.x, c.y, tile));
      if (!bfsReachable(tiles, spawnTile, portalTiles)) {
        cells.forEach((c, i) => set(c.x, c.y, prev[i]));
      }
    };
    for (let i = 0; i < spec.pillars; i++) tryBlock(spec.wall, 5, 4);
    for (let i = 0; i < spec.hazardPatches; i++) tryBlock(spec.hazard, 6, 4);
  } else {
    // Carved rooms, rejected if they touch another room or an alcove.
    const rooms: Room[] = [];
    for (let attempt = 0; attempt < 400 && rooms.length < spec.roomCount; attempt++) {
      const w = rand(spec.roomW[0], spec.roomW[1]);
      const h = rand(spec.roomH[0], spec.roomH[1]);
      const x = rand(2, W - 2 - w);
      const y = rand(2, H - 2 - h);
      const clash = rooms.some((r) =>
        x - 1 < r.x + r.w && x + w + 1 > r.x && y - 1 < r.y + r.h && y + h + 1 > r.y);
      let onAlcove = false;
      for (let j = y - 1; j < y + h + 1 && !onAlcove; j++)
        for (let i = x - 1; i < x + w + 1; i++)
          if (alcoveTiles.has(key(i, j))) { onAlcove = true; break; }
      if (clash || onAlcove) continue;
      rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
    }
    rooms.forEach((r, i) => {
      rect(r.x, r.y, r.w, r.h, spec.floors[i % spec.floors.length]);
      if (r.w >= 7 && r.h >= 6) { // inner rug / accent patch
        rect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, spec.floors[(i + 1) % spec.floors.length]);
      }
    });
    // Chain of corridors + extra loops so routes are never a single line.
    for (let i = 1; i < rooms.length; i++) {
      corridor({ x: rooms[i - 1].cx, y: rooms[i - 1].cy }, { x: rooms[i].cx, y: rooms[i].cy });
    }
    const loops = spec.style === 'maze' ? 2 : 4;
    for (let i = 0; i < loops && rooms.length > 3; i++) {
      const a = rooms[rand(0, rooms.length - 1)];
      const b = rooms[rand(0, rooms.length - 1)];
      if (a !== b) corridor({ x: a.cx, y: a.cy }, { x: b.cx, y: b.cy });
    }
    for (const e of spec.entries) {
      const l = landingTile(e.side, e.at);
      const nearest = rooms.reduce((best, r) =>
        Math.abs(r.cx - l.x) + Math.abs(r.cy - l.y) <
        Math.abs(best.cx - l.x) + Math.abs(best.cy - l.y) ? r : best, rooms[0]);
      corridor(l, { x: nearest.cx, y: nearest.cy });
    }
  }

  // Solid border on every map (portals sit one tile inside it).
  for (let x = 0; x < W; x++) { tiles[0][x] = spec.wall; tiles[H - 1][x] = spec.wall; }
  for (let y = 0; y < H; y++) { tiles[y][0] = spec.wall; tiles[y][W - 1] = spec.wall; }
  // Re-carve alcoves in case a corridor/block touched them, border excluded.
  for (const e of spec.entries) {
    const p = portalTile(e.side, e.at);
    const l = landingTile(e.side, e.at);
    rect(Math.min(p.x, l.x) - (e.side === 'N' || e.side === 'S' ? 1 : 0),
      Math.min(p.y, l.y) - (e.side === 'W' || e.side === 'E' ? 1 : 0),
      Math.abs(p.x - l.x) + 1 + (e.side === 'N' || e.side === 'S' ? 2 : 0),
      Math.abs(p.y - l.y) + 1 + (e.side === 'W' || e.side === 'E' ? 2 : 0),
      spec.floors[0]);
  }

  // ---- entity placement on walkable tiles ----
  const walkable: Pt[] = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (!SOLID.has(tiles[y][x]) && !alcoveTiles.has(key(x, y))) walkable.push({ x, y });
  }
  const used = new Set<number>([key(spawnTile.x, spawnTile.y)]);
  const placed: Pt[] = [spawnTile];
  const dist = (a: Pt, b: Pt) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

  const pickNear = (lo: number, hi: number): Pt => {
    const cands = walkable.filter((t) =>
      !used.has(key(t.x, t.y)) && dist(t, spawnTile) >= lo && dist(t, spawnTile) <= hi);
    const pool = cands.length ? cands : walkable.filter((t) => !used.has(key(t.x, t.y)));
    const pick = pool[Math.floor(rng() * pool.length)];
    used.add(key(pick.x, pick.y));
    placed.push(pick);
    return pick;
  };
  const pickSpread = (minSpawnDist = 0, clearOfPortals = false): Pt => {
    let best: Pt | null = null;
    let bestScore = -1;
    for (const t of walkable) {
      if (used.has(key(t.x, t.y)) || dist(t, spawnTile) < minSpawnDist) continue;
      if (clearOfPortals && portalTiles.some((pt) => Math.hypot(t.x - pt.x, t.y - pt.y) < 4.6)) continue;
      const score = Math.min(...placed.map((p) => dist(t, p))) + rng() * 0.5;
      if (score > bestScore) { bestScore = score; best = t; }
    }
    const pick = best as Pt;
    used.add(key(pick.x, pick.y));
    placed.push(pick);
    return pick;
  };

  // Interactables: entry checkpoint + NPCs near spawn, the rest spread out.
  const interactables = spec.interactables.map((it, i) => {
    const tile = i === 0 ? pickNear(2, 4)
      : it.kind === 'npc' ? pickNear(3, 7)
      : pickSpread(4);
    const c = centre(tile);
    return { ...it, x: c.x, y: c.y };
  });
  const checkpointTile = {
    x: Math.floor(interactables[0].x / TS), y: Math.floor(interactables[0].y / TS),
  };

  // Enemies spread out, away from spawn; boss in the farthest reachable spot.
  const enemySpawns: EnemySpawn[] = spec.enemies.map((kind, i) => {
    const c = centre(pickSpread(7, true));
    return { id: `${spec.id}_e${i + 1}`, kind, x: c.x, y: c.y };
  });
  let bossTile: Pt | null = null;
  if (spec.boss) {
    let far: Pt = walkable[0];
    for (const t of walkable) {
      if (t.x < 2 || t.y < 2 || t.x > W - 3 || t.y > H - 3) continue;
      const neighboursClear = [-1,0,1].every((dy) => [-1,0,1].every((dx) => !SOLID.has(tiles[t.y+dy][t.x+dx])));
      const portalClear = portalTiles.every((pt) => Math.hypot(t.x - pt.x, t.y - pt.y) >= 4.6);
      if (!used.has(key(t.x, t.y)) && neighboursClear && portalClear && dist(t, spawnTile) > dist(far, spawnTile)) far = t;
    }
    if (far === walkable[0]) {
      let bestDist = -1;
      for (const t of walkable) {
        if (t.x < 2 || t.y < 2 || t.x > W - 3 || t.y > H - 3) continue;
        if (!used.has(key(t.x, t.y)) && dist(t, spawnTile) > bestDist) { bestDist = dist(t, spawnTile); far = t; }
      }
    }
    // Guarantee a clear 3x3 boss arena even in tight maze layouts.
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const bx = far.x + dx, by = far.y + dy;
      if (bx > 0 && by > 0 && bx < W - 1 && by < H - 1) tiles[by][bx] = spec.floors[0];
    }
    used.add(key(far.x, far.y));
    placed.push(far);
    bossTile = far;
    const c = centre(far);
    enemySpawns.push({ id: spec.boss.id, kind: spec.boss.kind, x: c.x, y: c.y, isBoss: true });
  }

  // Decorative pillars / hazard patches, BFS-guarded against sealing areas.
  const protectedTiles = new Set<number>(used);
  for (const p of portalTiles) protectedTiles.add(key(p.x, p.y));
  for (const t of alcoveTiles) protectedTiles.add(t);
  if (bossTile) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      protectedTiles.add(key(bossTile.x + dx, bossTile.y + dy));
    }
  }
  for (const c of [spawnTile, checkpointTile]) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      protectedTiles.add(key(c.x + dx, c.y + dy));
    }
  }
  const targets = [...placed, ...portalTiles];
  const tryObstacle = (tile: TileType, w: number, h: number) => {
    const x = rand(1, W - 1 - w);
    const y = rand(1, H - 1 - h);
    const cells: Pt[] = [];
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      if (SOLID.has(tiles[j][i]) || protectedTiles.has(key(i, j))) return;
      cells.push({ x: i, y: j });
    }
    const prev = cells.map((c) => tiles[c.y][c.x]);
    cells.forEach((c) => set(c.x, c.y, tile));
    if (!bfsReachable(tiles, spawnTile, targets)) {
      cells.forEach((c, i) => set(c.x, c.y, prev[i]));
    }
  };
  if (spec.style !== 'open') {
    for (let i = 0; i < spec.pillars; i++) tryObstacle(spec.wall, 1, rand(1, 2));
    for (let i = 0; i < spec.hazardPatches; i++) {
      if (rng() < 0.5) tryObstacle(spec.hazard, 2, 2);
      else tryObstacle(spec.hazard, rand(2, 3), 1);
    }
  } else {
    for (let i = 0; i < Math.floor(spec.hazardPatches / 2); i++) tryObstacle(spec.hazard, 2, 2);
  }

  // Lights spread over walkable tiles (may share tiles with entities).
  const lightAnchors: Pt[] = [spawnTile];
  const lights: MapLight[] = [];
  for (let i = 0; i < spec.lightCount; i++) {
    let best = walkable[0];
    let bestScore = -1;
    for (const t of walkable) {
      const score = Math.min(...lightAnchors.map((p) => dist(t, p))) + rng() * 0.5;
      if (score > bestScore) { bestScore = score; best = t; }
    }
    lightAnchors.push(best);
    const c = centre(best);
    lights.push({
      x: c.x, y: c.y,
      radius: rand(150, 260),
      color: spec.lightColors[i % spec.lightColors.length],
      intensity: 0.6 + rng() * 0.4,
      flicker: rng() < 0.4,
    });
  }

  const portals: MapPortal[] = spec.entries.map((e) => {
    const p = centre(portalTile(e.side, e.at));
    const landing = e.targetXY ??
      centre(landingTile(e.targetSide as Side, e.targetAt as number));
    const vertical = e.side === 'W' || e.side === 'E';
    return {
      id: `p_${spec.id}_${e.target}`,
      x: p.x, y: p.y,
      width: vertical ? TS * 1.4 : TS * 3,
      height: vertical ? TS * 3 : TS * 1.4,
      targetMap: e.target,
      targetX: landing.x, targetY: landing.y,
      label: e.label,
      ...(e.requiredFlag ? { requiredFlag: e.requiredFlag } : {}),
      ...(e.lockedMessage ? { lockedMessage: e.lockedMessage } : {}),
    };
  });

  return {
    id: spec.id,
    name: spec.name,
    subtitle: spec.subtitle,
    biome: spec.id,
    width: W,
    height: H,
    tileSize: TS,
    ambientDarkness: spec.ambientDarkness,
    ambientTint: spec.ambientTint,
    fogColor: spec.fogColor,
    fogDensity: spec.fogDensity,
    isUpsideDown: spec.isUpsideDown,
    musicTrack: spec.musicTrack,
    defaultSpawn: centre(spawnTile),
    checkpointPos: { x: interactables[0].x, y: interactables[0].y },
    tiles,
    portals,
    interactables,
    lights,
    enemySpawns,
  };
}

// Landing spots inside pre-existing maps.
const HAWKINS_LANDING = { x: 17.5 * TS, y: 14.5 * TS };
const FOREST_LANDING = { x: 4.5 * TS, y: 12.5 * TS };

const SPECS: MapSpec[] = [
  {
    id: 'hawkins_hospital', name: 'Hospital de Hawkins',
    subtitle: 'Ala Leste · Pronto-Socorro Abandonado', seed: 8101,
    style: 'rooms', wall: 1, floors: [5, 9, 4], hazard: 8, hazardPatches: 5, pillars: 8,
    roomCount: 9, roomW: [6, 10], roomH: [4, 7], corridorW: 2,
    ambientDarkness: 0.44, ambientTint: '#101a24', fogColor: '#16222e', fogDensity: 0.18,
    isUpsideDown: false, musicTrack: 'horror', chapter: 8,
    entries: [{ side: 'S', at: 20, target: 'hawkins', targetXY: HAWKINS_LANDING, label: 'Centro de Hawkins' }],
    enemies: ['thrall', 'demodog', 'thrall', 'mind_vine', 'demodog', 'thrall', 'mind_vine'],
    interactables: [
      cp('cp_hospital', 'Rádio Cerebro (Checkpoint)', 8),
      npc('npc_ch8', 'Enfermeira-Chefe', 'nurse', 'act2_ch8_hospital', 8),
      npc('npc_town_ch8', 'Paciente Acordado', 'patient', 'npc_ch8', 8),
      chest('chest_hospital_1', 'Armário de Remédios', 'medkit', 2, 8),
      chest('chest_hospital_2', 'Carrinho de Curativos', 'new_coke', 2, 8),
      doc('doc_hospital_1', 'Prontuário Rasgado', 'doc_act2_01', 8),
      doc('doc_hospital_2', 'Relatório da Ala Leste', 'doc_act2_02', 8),
      cp('cp_hospital_deep', 'Rádio Cerebro (Checkpoint)', 8),
    ],
    lightColors: ['#bae6fd', '#f0f9ff', '#fca5a5'], lightCount: 8,
  },
  {
    id: 'wheeler_house', name: 'Casa dos Wheeler',
    subtitle: 'Porão do Clube do Inferno · Rua Maple', seed: 9202,
    style: 'rooms', wall: 1, floors: [4, 9, 5], hazard: 8, hazardPatches: 3, pillars: 6,
    roomCount: 10, roomW: [5, 8], roomH: [4, 6], corridorW: 2,
    ambientDarkness: 0.34, ambientTint: '#141126', fogColor: '#1d1a38', fogDensity: 0.12,
    isUpsideDown: false, musicTrack: 'hawkins', chapter: 9,
    entries: [{ side: 'S', at: 20, target: 'hawkins', targetXY: HAWKINS_LANDING, label: 'Centro de Hawkins' }],
    enemies: ['demodog', 'demobat', 'thrall', 'demodog', 'mind_vine', 'demobat'],
    interactables: [
      cp('cp_wheeler', 'Rádio Cerebro (Checkpoint)', 9),
      npc('npc_ch9', 'Karen Wheeler', 'karen', 'act2_ch9_families', 9),
      npc('npc_town_ch9', 'Vizinha da Rua Maple', 'neighbor', 'npc_ch9', 9),
      npc('npc_arc_nancy', 'Nancy Wheeler', 'nancy', 'arc_nancy', 9),
      chest('chest_wheeler_1', 'Caixa do Porão', 'eggo', 2, 9),
      chest('chest_wheeler_2', 'Gaveta de Fitas', 'walkman_tape', 1, 9),
      doc('doc_wheeler_1', 'Bilhete na Geladeira', 'doc_act2_03', 9),
      cp('cp_wheeler_deep', 'Rádio Cerebro (Checkpoint)', 9),
    ],
    lightColors: ['#fbbf24', '#fde68a', '#93c5fd'], lightCount: 7,
  },
  {
    id: 'sinclair_house', name: 'Casa dos Sinclair',
    subtitle: 'Quarto do Lucas · Mapas e Estilingue', seed: 9303,
    style: 'rooms', wall: 1, floors: [9, 4, 5], hazard: 8, hazardPatches: 3, pillars: 6,
    roomCount: 9, roomW: [5, 8], roomH: [4, 6], corridorW: 2,
    ambientDarkness: 0.36, ambientTint: '#12162b', fogColor: '#1b2140', fogDensity: 0.13,
    isUpsideDown: false, musicTrack: 'hawkins', chapter: 9,
    entries: [{ side: 'S', at: 12, target: 'hawkins', targetXY: HAWKINS_LANDING, label: 'Centro de Hawkins' }],
    enemies: ['demobat', 'thrall', 'demodog', 'spore_spider', 'thrall', 'demodog'],
    interactables: [
      cp('cp_sinclair', 'Rádio Cerebro (Checkpoint)', 9),
      npc('npc_arc_lucas', 'Lucas Sinclair', 'lucas', 'arc_lucas', 9),
      chest('chest_sinclair_1', 'Mochila de Campanha', 'starcourt_ration', 2, 9),
      chest('chest_sinclair_2', 'Caixa de Ferramentas', 'scrap_metal', 3, 9),
      doc('doc_sinclair_1', 'Diário de Patrulha', 'doc_act2_04', 9),
      cp('cp_sinclair_deep', 'Rádio Cerebro (Checkpoint)', 9),
    ],
    lightColors: ['#fcd34d', '#a5b4fc', '#fda4af'], lightCount: 7,
  },
  {
    id: 'harrington_house', name: 'Casa dos Harrington',
    subtitle: 'Piscina Vazia · Festa Interrompida', seed: 9404,
    style: 'rooms', wall: 1, floors: [4, 9, 11], hazard: 6, hazardPatches: 4, pillars: 7,
    roomCount: 8, roomW: [7, 11], roomH: [5, 7], corridorW: 2,
    ambientDarkness: 0.38, ambientTint: '#0f1c2b', fogColor: '#18304a', fogDensity: 0.16,
    isUpsideDown: false, musicTrack: 'hawkins', chapter: 9,
    entries: [{ side: 'S', at: 28, target: 'hawkins', targetXY: HAWKINS_LANDING, label: 'Centro de Hawkins' }],
    enemies: ['demodog', 'mist_hound', 'demobat', 'thrall', 'demodog', 'mist_hound', 'demobat'],
    interactables: [
      cp('cp_harrington', 'Rádio Cerebro (Checkpoint)', 9),
      npc('npc_arc_steve', 'Steve Harrington', 'steve', 'arc_steve', 9),
      chest('chest_harrington_1', 'Armário da Piscina', 'medkit', 1, 9),
      chest('chest_harrington_2', 'Geladeira da Festa', 'new_coke', 3, 9),
      doc('doc_harrington_1', 'Foto da Festa de 1983', 'doc_act2_05', 9),
      cp('cp_harrington_deep', 'Rádio Cerebro (Checkpoint)', 9),
    ],
    lightColors: ['#67e8f9', '#fbbf24', '#e0f2fe'], lightCount: 8,
  },
  {
    id: 'trailer_park', name: 'Parque de Trailers Forest Hills',
    subtitle: 'Trailer dos Mayfield · Antenas e Poeira', seed: 9505,
    style: 'open', wall: 3, floors: [10, 2, 0], hazard: 6, hazardPatches: 4, pillars: 18,
    roomCount: 0, roomW: [5, 8], roomH: [4, 6], corridorW: 2,
    ambientDarkness: 0.4, ambientTint: '#131022', fogColor: '#241d3d', fogDensity: 0.2,
    isUpsideDown: false, musicTrack: 'horror', chapter: 9,
    entries: [{ side: 'W', at: 14, target: 'forest', targetXY: FOREST_LANDING, label: 'Floresta Mirkwood' }],
    enemies: ['mist_hound', 'demodog', 'thrall', 'mist_hound', 'demobat', 'demodog', 'spore_spider'],
    interactables: [
      cp('cp_trailer', 'Rádio Cerebro (Checkpoint)', 9),
      npc('npc_arc_max', 'Max Mayfield', 'max', 'arc_max', 9),
      chest('chest_trailer_1', 'Caixa sob o Trailer', 'walkman_tape', 1, 9),
      chest('chest_trailer_2', 'Galpão de Sucata', 'scrap_metal', 3, 9),
      doc('doc_trailer_1', 'Carta Não Enviada', 'doc_act2_06', 9),
      cp('cp_trailer_deep', 'Rádio Cerebro (Checkpoint)', 9),
    ],
    lightColors: ['#fb923c', '#facc15', '#93c5fd'], lightCount: 8,
  },
  {
    id: 'quarry', name: 'Pedreira de Hawkins',
    subtitle: 'Lago da Pedreira · Penhascos de Calcário', seed: 1006,
    style: 'open', wall: 1, floors: [10, 11, 2], hazard: 6, hazardPatches: 6, pillars: 16,
    roomCount: 0, roomW: [6, 10], roomH: [4, 7], corridorW: 2,
    ambientDarkness: 0.42, ambientTint: '#0d1622', fogColor: '#1a2b3d', fogDensity: 0.22,
    isUpsideDown: false, musicTrack: 'horror', chapter: 10,
    entries: [
      { side: 'W', at: 14, target: 'forest', targetXY: FOREST_LANDING, label: 'Floresta Mirkwood' },
      { side: 'E', at: 10, target: 'quarry_depths', targetSide: 'W', targetAt: 10, label: 'Profundezas da Pedreira' },
    ],
    enemies: ['demobat', 'demodog', 'mist_hound', 'demobat', 'demodog', 'spore_spider', 'mist_hound', 'demobat'],
    interactables: [
      cp('cp_quarry', 'Rádio Cerebro (Checkpoint)', 10),
      npc('npc_ch10', 'Guarda da Pedreira', 'quarry_guard', 'act2_ch10_quarry', 10),
      npc('npc_town_ch10', 'Morador de Hawkins', 'townsperson', 'npc_ch10', 10),
      chest('chest_quarry_1', 'Caixa de Dinamite Vazia', 'alkaline_battery', 2, 10),
      chest('chest_quarry_2', 'Mochila do Mergulhador', 'starcourt_ration', 2, 10),
      doc('doc_quarry_1', 'Registro de Explosões', 'doc_act2_07', 10),
      doc('doc_quarry_2', 'Mapa de Túneis Antigos', 'doc_act2_08', 10),
      cp('cp_quarry_deep', 'Rádio Cerebro (Checkpoint)', 10),
    ],
    lightColors: ['#fbbf24', '#7dd3fc', '#e2e8f0'], lightCount: 8,
  },
  {
    id: 'quarry_depths', name: 'Profundezas da Pedreira',
    subtitle: 'Túneis Inundados · Eco do Guardião', seed: 1007,
    style: 'maze', wall: 1, floors: [11, 10, 0], hazard: 6, hazardPatches: 7, pillars: 10,
    roomCount: 12, roomW: [4, 7], roomH: [3, 5], corridorW: 1,
    ambientDarkness: 0.55, ambientTint: '#081018', fogColor: '#10202e', fogDensity: 0.28,
    isUpsideDown: false, musicTrack: 'horror', chapter: 10,
    entries: [
      { side: 'W', at: 10, target: 'quarry', targetSide: 'E', targetAt: 10, label: 'Pedreira de Hawkins' },
      {
        side: 'E', at: 18, target: 'steelworks', targetSide: 'W', targetAt: 18,
        label: 'Siderúrgica Brimborn', requiredFlag: 'boss_quarry_warden_defeated',
        lockedMessage: 'O túnel está bloqueado pelo Guardião da Pedreira. Derrote-o para passar.',
      },
    ],
    enemies: ['demodog', 'spore_spider', 'mist_hound', 'demodog', 'mind_vine', 'spore_spider'],
    boss: { id: 'boss_quarry_warden', kind: 'demogorgon' },
    interactables: [
      cp('cp_depths', 'Rádio Cerebro (Checkpoint)', 10),
      chest('chest_depths_1', 'Baú do Mineiro', 'dimension_shard', 1, 10),
      chest('chest_depths_2', 'Caixa de Suprimentos', 'medkit', 2, 10),
      doc('doc_depths_1', 'Diário do Capataz', 'doc_act2_09', 10),
      doc('doc_depths_2', 'Inscrição na Rocha', 'doc_act2_10', 10),
      cp('cp_depths_deep', 'Rádio Cerebro (Checkpoint)', 10),
    ],
    lightColors: ['#38bdf8', '#f59e0b', '#a5f3fc'], lightCount: 7,
  },
  {
    id: 'steelworks', name: 'Siderúrgica Brimborn',
    subtitle: 'Fornalhas Frias · Chaminés Silenciosas', seed: 1108,
    style: 'rooms', wall: 1, floors: [0, 11, 5], hazard: 6, hazardPatches: 5, pillars: 12,
    roomCount: 9, roomW: [6, 10], roomH: [4, 7], corridorW: 2,
    ambientDarkness: 0.48, ambientTint: '#1a0f0c', fogColor: '#2e1a12', fogDensity: 0.24,
    isUpsideDown: false, musicTrack: 'horror', chapter: 11,
    entries: [
      { side: 'W', at: 18, target: 'quarry_depths', targetSide: 'E', targetAt: 18, label: 'Profundezas da Pedreira' },
      {
        side: 'N', at: 20, target: 'hawkins_dam', targetSide: 'S', targetAt: 20,
        label: 'Represa de Hawkins', requiredFlag: 'boss_steelworks_forge_defeated',
        lockedMessage: 'A comporta norte está soldada pelo calor da forja. Derrote o Demogorgon Carmesim.',
      },
    ],
    enemies: ['bunker_sentry', 'thrall', 'demodog', 'bunker_sentry', 'thrall', 'mind_vine', 'demodog'],
    boss: { id: 'boss_steelworks_forge', kind: 'crimson_demogorgon' },
    interactables: [
      cp('cp_steelworks', 'Rádio Cerebro (Checkpoint)', 11),
      npc('npc_ch11', 'Operário da Siderúrgica', 'worker', 'act2_ch11_steelworks', 11),
      npc('npc_town_ch11', 'Morador de Hawkins', 'townsperson', 'npc_ch11', 11),
      chest('chest_steelworks_1', 'Armário de Ferramentas', 'scrap_metal', 4, 11),
      chest('chest_steelworks_2', 'Caixa de Baterias', 'alkaline_battery', 3, 11),
      doc('doc_steelworks_1', 'Ordem de Serviço 1979', 'doc_act2_11', 11),
      cp('cp_steelworks_deep', 'Rádio Cerebro (Checkpoint)', 11),
    ],
    lightColors: ['#fb923c', '#f97316', '#fde68a'], lightCount: 9,
  },
  {
    id: 'hawkins_dam', name: 'Represa de Hawkins',
    subtitle: 'Comportas · Turbinas Silenciosas', seed: 1209,
    style: 'open', wall: 1, floors: [11, 0, 10], hazard: 6, hazardPatches: 8, pillars: 16,
    roomCount: 0, roomW: [6, 10], roomH: [4, 7], corridorW: 2,
    ambientDarkness: 0.46, ambientTint: '#0a1420', fogColor: '#14273c', fogDensity: 0.26,
    isUpsideDown: false, musicTrack: 'horror', chapter: 12,
    entries: [
      { side: 'S', at: 20, target: 'steelworks', targetSide: 'N', targetAt: 20, label: 'Siderúrgica Brimborn' },
      { side: 'E', at: 8, target: 'water_tower', targetSide: 'W', targetAt: 8, label: 'Torre de Água' },
    ],
    enemies: ['demobat', 'mist_hound', 'bunker_sentry', 'demodog', 'demobat', 'thrall', 'mist_hound'],
    boss: { id: 'boss_dam_alpha', kind: 'alpha_demogorgon' },
    interactables: [
      cp('cp_dam', 'Rádio Cerebro (Checkpoint)', 12),
      npc('npc_ch12', 'Engenheira da Represa', 'engineer', 'act2_ch12_dam', 12),
      npc('npc_town_ch12', 'Morador de Hawkins', 'townsperson', 'npc_ch12', 12),
      chest('chest_dam_1', 'Kit de Manutenção', 'magnetic_tape', 2, 12),
      chest('chest_dam_2', 'Caixa da Casa de Máquinas', 'psychic_ampoule', 1, 12),
      doc('doc_dam_1', 'Relatório de Vazão', 'doc_act2_12', 12),
      cp('cp_dam_deep', 'Rádio Cerebro (Checkpoint)', 12),
    ],
    lightColors: ['#7dd3fc', '#e0f2fe', '#fbbf24'], lightCount: 9,
  },
  {
    id: 'water_tower', name: 'Torre de Água',
    subtitle: 'Reservatório · Sinal do Cérebro', seed: 1210,
    style: 'open', wall: 3, floors: [2, 10, 11], hazard: 6, hazardPatches: 3, pillars: 18,
    roomCount: 0, roomW: [5, 8], roomH: [4, 6], corridorW: 2,
    ambientDarkness: 0.42, ambientTint: '#0c1524', fogColor: '#1a2a44', fogDensity: 0.2,
    isUpsideDown: false, musicTrack: 'horror', chapter: 12,
    entries: [
      { side: 'W', at: 8, target: 'hawkins_dam', targetSide: 'E', targetAt: 8, label: 'Represa de Hawkins' },
      {
        side: 'N', at: 28, target: 'upside_down_school', targetSide: 'S', targetAt: 28,
        label: 'Fenda para a Escola Invertida', requiredFlag: 'act2_dam_done',
        lockedMessage: 'A fenda ainda está instável. Conclua o que começou na represa.',
      },
    ],
    enemies: ['demobat', 'spore_spider', 'demobat', 'mist_hound', 'demodog', 'spore_spider', 'demobat'],
    interactables: [
      cp('cp_tower', 'Rádio Cerebro (Checkpoint)', 12),
      npc('npc_arc_dustin', 'Dustin Henderson', 'dustin', 'arc_dustin', 12),
      chest('chest_tower_1', 'Caixa de Antenas', 'magnetic_tape', 2, 12),
      chest('chest_tower_2', 'Mochila do Dustin', 'eggo', 3, 12),
      doc('doc_tower_1', 'Anotações de Frequência', 'doc_act2_13', 12),
      cp('cp_tower_deep', 'Rádio Cerebro (Checkpoint)', 12),
    ],
    lightColors: ['#f87171', '#fbbf24', '#93c5fd'], lightCount: 8,
  },
  {
    id: 'upside_down_school', name: 'Escola do Mundo Invertido',
    subtitle: 'Espelho de Hawkins High · Corredores de Cinzas', seed: 1311,
    style: 'maze', wall: 8, floors: [7, 5, 9], hazard: 8, hazardPatches: 6, pillars: 9,
    roomCount: 11, roomW: [5, 8], roomH: [4, 6], corridorW: 1,
    ambientDarkness: 0.58, ambientTint: '#160d1e', fogColor: '#2a1a3a', fogDensity: 0.3,
    isUpsideDown: true, musicTrack: 'upside_down', chapter: 13,
    entries: [
      { side: 'S', at: 28, target: 'water_tower', targetSide: 'N', targetAt: 28, label: 'Torre de Água' },
      { side: 'N', at: 12, target: 'upside_down_lab', targetSide: 'S', targetAt: 12, label: 'Laboratório do Mundo Invertido' },
    ],
    enemies: ['thrall', 'mind_vine', 'spore_spider', 'demodog', 'thrall', 'mind_vine', 'demobat', 'spore_spider'],
    interactables: [
      cp('cp_ud_school', 'Rádio Cerebro (Checkpoint)', 13),
      npc('npc_ch13', 'Eco da Conselheira', 'counselor_echo', 'act2_ch13_mirror_school', 13),
      npc('npc_town_ch13', 'Morador de Hawkins', 'townsperson', 'npc_ch13', 13),
      chest('chest_ud_school_1', 'Armário Coberto de Esporos', 'upside_spore', 2, 13),
      chest('chest_ud_school_2', 'Mesa da Conselheira', 'psychic_ampoule', 1, 13),
      doc('doc_ud_school_1', 'Lista de Chamada Invertida', 'doc_act2_14', 13),
      cp('cp_ud_school_deep', 'Rádio Cerebro (Checkpoint)', 13),
    ],
    lightColors: ['#c084fc', '#67e8f9', '#f472b6'], lightCount: 8,
  },
  {
    id: 'upside_down_lab', name: 'Laboratório do Mundo Invertido',
    subtitle: 'Asas Submersas · Eco de Henry', seed: 1312,
    style: 'maze', wall: 8, floors: [7, 5, 11], hazard: 8, hazardPatches: 7, pillars: 10,
    roomCount: 12, roomW: [4, 8], roomH: [3, 6], corridorW: 1,
    ambientDarkness: 0.62, ambientTint: '#120a1c', fogColor: '#241436', fogDensity: 0.34,
    isUpsideDown: true, musicTrack: 'upside_down', chapter: 13,
    entries: [
      { side: 'S', at: 12, target: 'upside_down_school', targetSide: 'N', targetAt: 12, label: 'Escola do Mundo Invertido' },
      {
        side: 'E', at: 14, target: 'abyss_gate', targetSide: 'W', targetAt: 14,
        label: 'Portão do Abismo', requiredFlag: 'boss_lab_echo_defeated',
        lockedMessage: 'O Eco de Henry guarda esta passagem. Enfrente-o primeiro.',
      },
    ],
    enemies: ['bunker_sentry', 'thrall', 'mind_vine', 'demodog', 'spore_spider', 'thrall', 'demobat'],
    boss: { id: 'boss_lab_echo', kind: 'henry_echo' },
    interactables: [
      cp('cp_ud_lab', 'Rádio Cerebro (Checkpoint)', 13),
      npc('npc_arc_eleven', 'Eleven', 'eleven', 'arc_eleven', 13),
      chest('chest_ud_lab_1', 'Cofre do Laboratório', 'dimension_shard', 2, 13),
      chest('chest_ud_lab_2', 'Tanque de Isolamento', 'psychic_ampoule', 2, 13),
      doc('doc_ud_lab_1', 'Arquivo do Projeto Arco-Íris', 'doc_act2_15', 13),
      cp('cp_ud_lab_deep', 'Rádio Cerebro (Checkpoint)', 13),
    ],
    lightColors: ['#a78bfa', '#22d3ee', '#e879f9'], lightCount: 9,
  },
  {
    id: 'abyss_gate', name: 'Portão do Abismo',
    subtitle: 'Fenda Primordial · O Limiar', seed: 1413,
    style: 'open', wall: 8, floors: [7, 11, 10], hazard: 6, hazardPatches: 8, pillars: 16,
    roomCount: 0, roomW: [6, 10], roomH: [4, 7], corridorW: 2,
    ambientDarkness: 0.66, ambientTint: '#0d0616', fogColor: '#1e0f30', fogDensity: 0.38,
    isUpsideDown: true, musicTrack: 'upside_down', chapter: 14,
    entries: [
      { side: 'W', at: 14, target: 'upside_down_lab', targetSide: 'E', targetAt: 14, label: 'Laboratório do Mundo Invertido' },
      {
        side: 'N', at: 20, target: 'heart_of_hive', targetSide: 'S', targetAt: 20,
        label: 'Coração da Colmeia', requiredFlag: 'act2_abyss_seen',
        lockedMessage: 'Você ainda não olhou para dentro do abismo. Encare-o antes de atravessar.',
      },
    ],
    enemies: ['demodog', 'demobat', 'mind_vine', 'mist_hound', 'spore_spider', 'thrall', 'demodog', 'demobat', 'mind_vine'],
    interactables: [
      cp('cp_abyss', 'Rádio Cerebro (Checkpoint)', 14),
      npc('npc_ch14', 'Voz do Abismo', 'abyss_voice', 'act2_ch14_abyss', 14),
      npc('npc_town_ch14', 'Morador de Hawkins', 'townsperson', 'npc_ch14', 14),
      npc('npc_final_choice', 'Núcleo da Fenda', 'rift_core', 'act2_final_choice', 14),
      chest('chest_abyss_1', 'Relicário de Esporos', 'upside_spore', 3, 14),
      chest('chest_abyss_2', 'Fragmento do Limiar', 'dimension_shard', 2, 14),
      doc('doc_abyss_1', 'Testemunho do Limiar', 'doc_act2_16', 14),
      cp('cp_abyss_deep', 'Rádio Cerebro (Checkpoint)', 14),
    ],
    lightColors: ['#e879f9', '#818cf8', '#f43f5e'], lightCount: 9,
  },
  {
    id: 'heart_of_hive', name: 'Coração da Colmeia',
    subtitle: 'Trono de Vecna · Raiz de Tudo', seed: 1414,
    style: 'rooms', wall: 8, floors: [7, 9, 11], hazard: 8, hazardPatches: 8, pillars: 10,
    roomCount: 8, roomW: [7, 12], roomH: [5, 8], corridorW: 2,
    ambientDarkness: 0.7, ambientTint: '#100510', fogColor: '#2b0f24', fogDensity: 0.42,
    isUpsideDown: true, musicTrack: 'upside_down', chapter: 14,
    entries: [
      { side: 'S', at: 20, target: 'abyss_gate', targetSide: 'N', targetAt: 20, label: 'Portão do Abismo' },
    ],
    enemies: ['mind_vine', 'demodog', 'thrall', 'spore_spider', 'demobat', 'mind_vine', 'mist_hound', 'thrall'],
    boss: { id: 'boss_heart_vecna', kind: 'vecna' },
    interactables: [
      cp('cp_heart', 'Rádio Cerebro (Checkpoint)', 14),
      chest('chest_heart_1', 'Cápsula da Colmeia', 'psychic_ampoule', 2, 14),
      chest('chest_heart_2', 'Núcleo de Esporos', 'upside_spore', 3, 14),
      doc('doc_heart_1', 'Memória de Henry', 'doc_act2_17', 14),
      doc('doc_heart_2', 'A Primeira Fenda', 'doc_act2_18', 14),
      cp('cp_heart_deep', 'Rádio Cerebro (Checkpoint)', 14),
    ],
    lightColors: ['#f43f5e', '#e879f9', '#fbbf24'], lightCount: 10,
  },
];

export const EXPANSION_MAPS: Record<string, GameMapDefinition> = Object.fromEntries(
  SPECS.map((spec) => [spec.id, buildMap(spec)]),
);

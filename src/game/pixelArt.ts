import type { CharacterId, Direction, EnemyKind, MapId, TileType } from './types';
import { getHdTexture, type HdTextureKey } from './hdAssets';
import { BIOME_PALETTES, PIXEL_BIBLE } from './visualBible';

function createOffscreenCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function hash2d(x: number, y: number, seed = 0): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function drawSeamlessWorldTextureTile(
  ctx: CanvasRenderingContext2D,
  key: HdTextureKey,
  worldX: number,
  worldY: number,
  tileSize: number,
  repeatWorldPx = 288
): boolean {
  const img = getHdTexture(key);
  if (!img) return false;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (iw <= 0 || ih <= 0) return false;

  // Map world coordinates continuously onto the seamless square texture
  const scale = iw / repeatWorldPx;
  const srcSize = Math.min(iw, tileSize * scale);
  const wx = ((worldX % repeatWorldPx) + repeatWorldPx) % repeatWorldPx;
  const wy = ((worldY % repeatWorldPx) + repeatWorldPx) % repeatWorldPx;
  const sx = Math.min(iw - srcSize, wx * scale);
  const sy = Math.min(ih - srcSize, wy * scale);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, srcSize, srcSize, worldX, worldY, tileSize, tileSize);
  ctx.restore();
  return true;
}

function drawHdTexturePatch(
  ctx: CanvasRenderingContext2D,
  key: HdTextureKey,
  size: number,
  variant: number,
  cropRatio = 0.32
): boolean {
  const img = getHdTexture(key);
  if (!img) return false;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (iw <= 0 || ih <= 0) return false;

  const cropW = Math.max(48, Math.floor(iw * cropRatio));
  const cropH = Math.max(48, Math.floor(ih * cropRatio));
  const maxX = Math.max(1, iw - cropW);
  const maxY = Math.max(1, ih - cropH);

  const sx = Math.floor(((variant % 2) * 0.48 + (variant >= 2 ? 0.14 : 0.04)) * maxX);
  const sy = Math.floor((Math.floor(variant / 2) * 0.48 + (variant % 2 === 1 ? 0.12 : 0.04)) * maxY);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, size, size);
  ctx.restore();
  return true;
}

interface CharacterPalette {
  hair: string;
  hairHi: string;
  hairSh: string;
  skin: string;
  skinHi: string;
  skinSh: string;
  jacket: string;
  jacketHi: string;
  jacketSh: string;
  shirt: string;
  pants: string;
  pantsSh: string;
  accent: string;
  eye: string;
  hat?: string;
  hatAccent?: string;
}

export const CHARACTER_PALETTES: Record<
  CharacterId | 'robin' | 'eddie' | 'joyce' | 'hopper' | 'vecna' | 'owens' | 'murray' | 'erica',
  CharacterPalette
> = {
  eleven: {
    hair: '#432517',
    hairHi: '#7a4932',
    hairSh: '#21110a',
    skin: '#ebc0a4',
    skinHi: '#fce0cc',
    skinSh: '#ba8364',
    jacket: '#1f4d4a',
    jacketHi: '#42649c',
    jacketSh: '#121f36',
    shirt: '#b91c1c',
    pants: '#1e2838',
    pantsSh: '#0f1621',
    accent: '#e11d48',
    eye: '#261a14',
  },
  steve: {
    hair: '#3a2215',
    hairHi: '#73482f',
    hairSh: '#1c1009',
    skin: '#e8b796',
    skinHi: '#fad6bc',
    skinSh: '#b87f5d',
    jacket: '#36558f',
    jacketHi: '#5a82cc',
    jacketSh: '#1c2f54',
    shirt: '#e5e7eb',
    pants: '#2e3c52',
    pantsSh: '#182130',
    accent: '#f59e0b',
    eye: '#241812',
  },
  max: {
    hair: '#b83c0c',
    hairHi: '#f26b2c',
    hairSh: '#6e2005',
    skin: '#f2c8ae',
    skinHi: '#ffe4d1',
    skinSh: '#c78c6d',
    jacket: '#1e48c2',
    jacketHi: '#4275f5',
    jacketSh: '#122b78',
    shirt: '#facc15',
    pants: '#1d2a3d',
    pantsSh: '#0f1724',
    accent: '#fb7185',
    eye: '#1c4a5e',
  },
  dustin: {
    hair: '#422313',
    hairHi: '#754328',
    hairSh: '#211008',
    skin: '#edc0a3',
    skinHi: '#fce0cb',
    skinSh: '#bd8566',
    jacket: '#167539',
    jacketHi: '#26a856',
    jacketSh: '#0c4521',
    shirt: '#facc15',
    pants: '#343e4f',
    pantsSh: '#1c222e',
    accent: '#38bdf8',
    eye: '#221712',
    hat: '#2563eb',
    hatAccent: '#f8fafc',
  },
  lucas: {
    hair: '#1a120f',
    hairHi: '#3b2b25',
    hairSh: '#0a0706',
    skin: '#7c4b30',
    skinHi: '#a66c4b',
    skinSh: '#4d2b18',
    jacket: '#196335',
    jacketHi: '#2c9452',
    jacketSh: '#0c381d',
    shirt: '#eab308',
    pants: '#222b38',
    pantsSh: '#10161f',
    accent: '#34d399',
    eye: '#120d0c',
    hat: '#4d7c0f',
    hatAccent: '#a3e635',
  },
  nancy: {
    hair: '#572f1f',
    hairHi: '#94583d',
    hairSh: '#2e170e',
    skin: '#f0c4a8',
    skinHi: '#ffe2ce',
    skinSh: '#c48a6d',
    jacket: '#7f1d24',
    jacketHi: '#b5333d',
    jacketSh: '#470e13',
    shirt: '#fef3c7',
    pants: '#262830',
    pantsSh: '#12141a',
    accent: '#c084fc',
    eye: '#1e4259',
  },
  robin: {
    hair: '#704326',
    hairHi: '#ab6a41',
    hairSh: '#3d2212',
    skin: '#f0c6ac',
    skinHi: '#ffe3d1',
    skinSh: '#c48b6f',
    jacket: '#1d44a8',
    jacketHi: '#3d6ee3',
    jacketSh: '#112766',
    shirt: '#facc15',
    pants: '#303e54',
    pantsSh: '#1a2330',
    accent: '#60a5fa',
    eye: '#1f4254',
  },
  eddie: {
    hair: '#1a1211',
    hairHi: '#42302c',
    hairSh: '#0a0707',
    skin: '#ebc0a4',
    skinHi: '#fce0cc',
    skinSh: '#bc8669',
    jacket: '#1f2937',
    jacketHi: '#435166',
    jacketSh: '#0d121a',
    shirt: '#f1f5f9',
    pants: '#111827',
    pantsSh: '#070a10',
    accent: '#ef4444',
    eye: '#171212',
  },
  joyce: {
    hair: '#3a2217',
    hairHi: '#6b412d',
    hairSh: '#1c0f0a',
    skin: '#ebbca0',
    skinHi: '#fcdbc5',
    skinSh: '#bc8366',
    jacket: '#4b5c40',
    jacketHi: '#6e855f',
    jacketSh: '#293323',
    shirt: '#d6c5b3',
    pants: '#292524',
    pantsSh: '#141211',
    accent: '#fbbf24',
    eye: '#261a14',
  },
  hopper: {
    hair: '#473020',
    hairHi: '#78533a',
    hairSh: '#21150e',
    skin: '#e3ae8d',
    skinHi: '#f7cfb6',
    skinSh: '#b37b5d',
    jacket: '#9c825a',
    jacketHi: '#c4a678',
    jacketSh: '#614e34',
    shirt: '#d4c3a3',
    pants: '#443a2e',
    pantsSh: '#262019',
    accent: '#f59e0b',
    eye: '#22313d',
    hat: '#806642',
    hatAccent: '#f59e0b',
  },
  vecna: {
    hair: '#3b1521',
    hairHi: '#752038',
    hairSh: '#17060c',
    skin: '#52404d',
    skinHi: '#82687b',
    skinSh: '#241821',
    jacket: '#63172c',
    jacketHi: '#ab1640',
    jacketSh: '#290913',
    shirt: '#7f1d1d',
    pants: '#24141d',
    pantsSh: '#10070c',
    accent: '#f43f5e',
    eye: '#bae6fd',
  },
  owens: {
    hair: '#9ca3af',
    hairHi: '#e5e7eb',
    hairSh: '#6b7280',
    skin: '#ebbda0',
    skinHi: '#fcdcc6',
    skinSh: '#bc8566',
    jacket: '#e2e8f0',
    jacketHi: '#f8fafc',
    jacketSh: '#94a3b8',
    shirt: '#38bdf8',
    pants: '#374151',
    pantsSh: '#1f2937',
    accent: '#38bdf8',
    eye: '#1c2430',
  },
  murray: {
    hair: '#4a3525',
    hairHi: '#785a42',
    hairSh: '#241810',
    skin: '#e8ba9b',
    skinHi: '#fad7bf',
    skinSh: '#b88263',
    jacket: '#6b5b3e',
    jacketHi: '#8f7b55',
    jacketSh: '#3d3322',
    shirt: '#cbd5e1',
    pants: '#2f2b26',
    pantsSh: '#171512',
    accent: '#f59e0b',
    eye: '#261c14',
  },
  erica: {
    hair: '#1a1110',
    hairHi: '#3d2a27',
    hairSh: '#0a0606',
    skin: '#75442b',
    skinHi: '#9e6243',
    skinSh: '#4a2817',
    jacket: '#db2777',
    jacketHi: '#f472b6',
    jacketSh: '#831843',
    shirt: '#fef08a',
    pants: '#1d4ed8',
    pantsSh: '#1e3a8a',
    accent: '#38bdf8',
    eye: '#18100d',
  },
};

const PORTRAIT_CACHE = new Map<string, string>();
const TILE_CACHE = new Map<string, HTMLCanvasElement>();


/* -------------------------------------------------------------------------- */
/* 1b. CHARACTER IDENTITY LAYER — recognizable silhouettes, hair, outfits     */
/* Original stylized illustration inspired by the characters' iconic looks:   */
/* hairstyles, wardrobe and props, not photorealistic actor likenesses.       */
/* -------------------------------------------------------------------------- */
type PortraitId = CharacterId | 'robin' | 'eddie' | 'joyce' | 'hopper' | 'vecna' | 'owens' | 'murray' | 'erica' | 'narrator';

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, col: string, rot = 0): void {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}
function seg(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, w: number, col: string): void {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function curlCluster(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string, hi: string, n = 7): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    ell(ctx, cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.45, r * 0.52, r * 0.48, i % 2 ? col : hi);
  }
  ell(ctx, cx, cy, r * 0.55, r * 0.5, col);
}
function braid(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, col: string, hi: string, bead?: string): void {
  const steps = Math.max(3, Math.round(len / 7));
  for (let i = 0; i < steps; i++) {
    const off = (i % 2 === 0 ? -1 : 1) * 2.2;
    ell(ctx, x + off, y + i * 6.5, 4.6, 4.2, i % 2 ? col : hi, off * 0.12);
    if (bead && i % 2 === 1) ell(ctx, x - off * 1.6, y + i * 6.5, 1.7, 1.7, bead);
  }
}
function freckles(ctx: CanvasRenderingContext2D, col = 'rgba(146,64,14,0.55)'): void {
  ctx.fillStyle = col;
  for (const [x, y] of [[50, 59], [54, 61], [58, 59], [70, 59], [74, 61], [78, 59], [62, 60], [66, 60]]) {
    ctx.beginPath(); ctx.arc(x, y, 0.9, 0, Math.PI * 2); ctx.fill();
  }
}
function plaid(ctx: CanvasRenderingContext2D, base: string, line1: string, line2: string): void {
  ctx.save();
  ctx.beginPath(); ctx.rect(14, 92, 100, 36); ctx.clip();
  ctx.globalAlpha = 0.5; ctx.fillStyle = base; ctx.fillRect(14, 92, 100, 36); ctx.globalAlpha = 1;
  for (let x = 22; x < 114; x += 13) seg(ctx, x, 92, x, 128, 3.4, line1);
  for (let y = 98; y < 128; y += 11) seg(ctx, 14, y, 114, y, 3, line2);
  ctx.restore();
}
function stripes(ctx: CanvasRenderingContext2D, col: string, gap = 9, w = 3.4): void {
  ctx.save();
  ctx.beginPath(); ctx.rect(46, 90, 36, 38); ctx.clip();
  for (let y = 96; y < 130; y += gap) seg(ctx, 44, y, 84, y, w, col);
  ctx.restore();
}

function drawPortraitIdentity(ctx: CanvasRenderingContext2D, id: PortraitId, p: CharacterPalette): void {
  if (id === 'narrator') return;
  ctx.save();
  if (id === 'eleven') {
    // Season-4 buzzed regrowth: close-cropped hair, exposed ears, intense stare
    ell(ctx, 64, 34, 26, 17, p.hair);
    ell(ctx, 64, 30, 22, 13, p.hairHi);
    ell(ctx, 64, 36, 25, 9, p.hair); ell(ctx, 64, 44, 23, 6, p.skin);
    for (let i = 0; i < 26; i++) seg(ctx, 42 + hash2d(i, 1, 5) * 44, 24 + hash2d(i, 2, 6) * 14, 42 + hash2d(i, 1, 5) * 44, 28 + hash2d(i, 2, 6) * 14, 1.1, p.hairSh);
    seg(ctx, 45, 44, 58, 47, 3, p.hairSh); seg(ctx, 83, 44, 70, 47, 3, p.hairSh); // fierce brows
    plaid(ctx, '#134e4a', 'rgba(220,38,38,0.65)', 'rgba(250,204,21,0.4)'); // checkered flannel
    ell(ctx, 64, 104, 3, 3, '#e2e8f0'); // snap button
  } else if (id === 'max') {
    freckles(ctx);
    braid(ctx, 36, 52, 46, p.hair, p.hairHi); braid(ctx, 92, 52, 46, p.hairSh, p.hair);
    ell(ctx, 36, 100, 3.4, 3.4, '#111827'); ell(ctx, 92, 100, 3.4, 3.4, '#111827'); // braid ties
    seg(ctx, 46, 44, 58, 43, 2.4, '#9a3412'); seg(ctx, 82, 44, 70, 43, 2.4, '#9a3412');
    // skateboard peeking at the corner
    ctx.save(); ctx.translate(98, 118); ctx.rotate(-0.5);
    ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.roundRect(-22, -4, 44, 8, 4); ctx.fill();
    ell(ctx, -13, 6, 3.4, 3.4, '#e5e7eb'); ell(ctx, 13, 6, 3.4, 3.4, '#e5e7eb'); ctx.restore();
  } else if (id === 'dustin') {
    curlCluster(ctx, 36, 52, 10, p.hair, p.hairHi); curlCluster(ctx, 92, 52, 10, p.hairSh, p.hair);
    curlCluster(ctx, 40, 66, 8, p.hair, p.hairHi, 6); curlCluster(ctx, 88, 66, 8, p.hairSh, p.hair, 6);
    // wide toothy grin with the famous gap
    ctx.fillStyle = '#fff7ed'; ctx.beginPath(); ctx.roundRect(54, 66, 20, 7, 3); ctx.fill();
    seg(ctx, 64, 66, 64, 73, 2.4, '#7c2d12'); seg(ctx, 59, 66, 59, 72, 1, '#d6d3d1'); seg(ctx, 69, 66, 69, 72, 1, '#d6d3d1');
    seg(ctx, 34, 92, 46, 128, 7, '#78350f'); seg(ctx, 94, 92, 82, 128, 7, '#78350f'); // backpack straps
    seg(ctx, 96, 96, 106, 66, 1.8, '#cbd5e1'); ell(ctx, 106, 65, 2, 2, '#e2e8f0'); // Cerebro antenna
  } else if (id === 'lucas') {
    // camo bandana over a flat-top, slingshot strap across the chest
    ell(ctx, 64, 27, 24, 11, p.hair); ell(ctx, 64, 24, 20, 8, p.hairHi);
    ctx.fillStyle = '#4d7c0f'; ctx.beginPath(); ctx.roundRect(38, 32, 52, 11, 5); ctx.fill();
    for (const [x, y, r, c] of [[48, 37, 5, '#365314'], [62, 35, 6, '#65a30d'], [76, 38, 5, '#3f6212'], [55, 40, 4, '#84cc16']] as const) ell(ctx, x, y, r, r * 0.6, c);
    seg(ctx, 90, 40, 98, 54, 5, '#4d7c0f'); // bandana knot tail
    seg(ctx, 30, 96, 92, 126, 6, '#854d0e');
    seg(ctx, 88, 118, 96, 108, 4, '#a16207'); seg(ctx, 96, 108, 102, 114, 3, '#ef4444'); // slingshot
  } else if (id === 'steve') {
    // the famous voluminous swoop
    ell(ctx, 64, 26, 30, 18, p.hair); ell(ctx, 52, 20, 22, 13, p.hairHi); ell(ctx, 78, 24, 18, 12, p.hair);
    ell(ctx, 58, 34, 26, 10, p.hair, -0.18); ell(ctx, 82, 38, 12, 8, p.hairSh, 0.3);
    seg(ctx, 42, 30, 74, 18, 4, p.hairHi); seg(ctx, 46, 36, 80, 26, 3.4, p.hairHi);
    ell(ctx, 36, 48, 7, 13, p.hair); ell(ctx, 92, 48, 7, 13, p.hairSh);
    stripes(ctx, 'rgba(185,28,28,0.75)'); // striped polo under the jacket
    // nail bat over the shoulder
    ctx.save(); ctx.translate(104, 84); ctx.rotate(0.6);
    ctx.fillStyle = '#92400e'; ctx.beginPath(); ctx.roundRect(-4, -46, 9, 58, 4); ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    for (const ny of [-40, -30, -20]) { ctx.fillRect(-9, ny, 19, 2.4); }
    ctx.restore();
  } else if (id === 'nancy') {
    // 80s perm: dense curls framing the face
    for (const [x, y, r] of [[38, 40, 11], [90, 40, 11], [34, 58, 10], [94, 58, 10], [40, 76, 9], [88, 76, 9], [50, 26, 11], [78, 26, 11], [64, 22, 12]] as const)
      curlCluster(ctx, x, y, r, p.hair, p.hairHi, 6);
    seg(ctx, 45, 45, 58, 44, 2.6, p.hairSh); seg(ctx, 83, 45, 70, 44, 2.6, p.hairSh);
    stripes(ctx, 'rgba(254,243,199,0.8)', 8, 2.6);
    seg(ctx, 96, 94, 38, 126, 5, '#451a03'); // shotgun strap
    ell(ctx, 70, 112, 3, 3, '#d97706');
  } else if (id === 'robin') {
    freckles(ctx, 'rgba(146,64,14,0.4)');
    // chin-length bob with side-swept fringe
    ell(ctx, 64, 30, 29, 17, p.hair); ell(ctx, 38, 58, 10, 24, p.hair); ell(ctx, 90, 58, 10, 24, p.hairSh);
    ctx.fillStyle = p.hair; ctx.beginPath(); ctx.moveTo(38, 42); ctx.quadraticCurveTo(64, 24, 90, 40); ctx.quadraticCurveTo(64, 36, 38, 42); ctx.fill();
    seg(ctx, 44, 34, 78, 30, 3.4, p.hairHi);
    ell(ctx, 36, 66, 2.2, 2.2, '#e2e8f0'); // earring
    seg(ctx, 30, 94, 44, 128, 8, '#1e3a8a'); seg(ctx, 98, 94, 84, 128, 8, '#1e3a8a'); // vest
    ell(ctx, 38, 108, 4, 4, '#facc15'); ell(ctx, 90, 108, 4, 4, '#fb7185'); // pins
  } else if (id === 'eddie') {
    // long metal mane of curls
    for (const [x, y, r] of [[34, 44, 13], [94, 44, 13], [30, 66, 12], [98, 66, 12], [34, 88, 11], [94, 88, 11], [48, 26, 12], [80, 26, 12], [64, 22, 13]] as const)
      curlCluster(ctx, x, y, r, p.hair, p.hairHi, 7);
    seg(ctx, 45, 45, 58, 46, 2.8, '#000'); seg(ctx, 83, 45, 70, 46, 2.8, '#000');
    // club tee: red demon flame + d20 (original emblem, no copied art)
    ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.roundRect(48, 92, 32, 36, 3); ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.moveTo(64, 98); ctx.quadraticCurveTo(74, 108, 70, 118); ctx.quadraticCurveTo(64, 124, 58, 118); ctx.quadraticCurveTo(54, 108, 64, 98); ctx.fill();
    ell(ctx, 60, 110, 1.8, 2.4, '#fef08a'); ell(ctx, 68, 110, 1.8, 2.4, '#fef08a');
    seg(ctx, 52, 92, 64, 102, 1.6, '#cbd5e1'); seg(ctx, 76, 92, 64, 102, 1.6, '#cbd5e1');
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(64, 102); ctx.lineTo(67, 108); ctx.lineTo(61, 108); ctx.closePath(); ctx.fill(); // guitar pick
    seg(ctx, 26, 94, 42, 128, 9, '#1e40af'); seg(ctx, 102, 94, 86, 128, 9, '#1e40af'); // denim vest
  } else if (id === 'joyce') {
    // shaggy layered bob + worried brows
    ell(ctx, 64, 30, 28, 16, p.hair); ell(ctx, 37, 56, 10, 22, p.hair); ell(ctx, 91, 56, 10, 22, p.hairSh);
    for (const [x, y] of [[42, 36], [54, 28], [72, 28], [86, 36], [36, 72], [92, 72]] as const) seg(ctx, x, y, x + (x < 64 ? -4 : 4), y + 12, 3, p.hairHi);
    seg(ctx, 45, 43, 58, 46, 2.6, p.hairSh); seg(ctx, 83, 43, 70, 46, 2.6, p.hairSh);
    plaid(ctx, '#57534e', 'rgba(185,28,28,0.5)', 'rgba(231,229,228,0.35)');
    // string of colored Christmas lights
    ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(38, 98); ctx.quadraticCurveTo(64, 116, 90, 98); ctx.stroke();
    const bulbs = ['#ef4444', '#facc15', '#38bdf8', '#4ade80', '#f472b6'];
    bulbs.forEach((c, i) => { const t = i / (bulbs.length - 1); const x = 42 + t * 44; const y = 102 + Math.sin(t * Math.PI) * 9; ell(ctx, x, y, 3, 4, c); });
  } else if (id === 'hopper') {
    // full beard + sheriff badge + wider hat brim
    ctx.fillStyle = p.hair;
    ctx.beginPath(); ctx.moveTo(42, 56); ctx.quadraticCurveTo(44, 86, 64, 88); ctx.quadraticCurveTo(84, 86, 86, 56); ctx.quadraticCurveTo(76, 74, 64, 74); ctx.quadraticCurveTo(52, 74, 42, 56); ctx.fill();
    for (let i = 0; i < 14; i++) seg(ctx, 48 + i * 2.4, 76, 48 + i * 2.4, 84, 1.2, p.hairSh);
    ell(ctx, 64, 67, 9, 3.4, p.hairSh); // mustache over mouth
    ell(ctx, 64, 36, 40, 6, p.hat ?? '#806642');
    plaid(ctx, '#78716c', 'rgba(120,53,15,0.55)', 'rgba(214,211,209,0.3)');
    ell(ctx, 36, 106, 6, 6, '#f59e0b'); ell(ctx, 36, 106, 3, 3, '#fef3c7'); // badge
  } else if (id === 'erica') {
    braid(ctx, 36, 46, 44, p.hair, p.hairHi, '#facc15'); braid(ctx, 92, 46, 44, p.hairSh, p.hair, '#38bdf8');
    ell(ctx, 64, 28, 26, 13, p.hair);
    seg(ctx, 45, 44, 58, 47, 3, '#000'); seg(ctx, 83, 44, 70, 47, 3, '#000'); // unimpressed brows
    seg(ctx, 57, 70, 71, 69, 2.6, '#7f1d1d'); // flat mouth
    seg(ctx, 32, 94, 46, 128, 7, '#db2777'); seg(ctx, 96, 94, 82, 128, 7, '#db2777');
    ell(ctx, 64, 112, 7, 7, '#facc15'); ell(ctx, 64, 112, 3.4, 3.4, '#dc2626'); // flag patch
  } else if (id === 'murray') {
    // balding crown, side hair, scruffy beard
    ell(ctx, 64, 30, 24, 13, p.skin);
    ell(ctx, 38, 44, 8, 16, p.hair); ell(ctx, 90, 44, 8, 16, p.hairSh);
    ctx.fillStyle = p.hairSh;
    ctx.beginPath(); ctx.moveTo(44, 62); ctx.quadraticCurveTo(48, 86, 64, 87); ctx.quadraticCurveTo(80, 86, 84, 62); ctx.quadraticCurveTo(74, 76, 64, 76); ctx.quadraticCurveTo(54, 76, 44, 62); ctx.fill();
    seg(ctx, 30, 96, 92, 124, 5, '#44403c');
  } else if (id === 'owens') {
    ell(ctx, 64, 28, 26, 13, p.hair); ell(ctx, 38, 48, 7, 14, p.hair); ell(ctx, 90, 48, 7, 14, p.hairSh);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(44, 47, 15, 11, 3); ctx.roundRect(69, 47, 15, 11, 3); ctx.moveTo(59, 52); ctx.lineTo(69, 52); ctx.stroke();
    seg(ctx, 64, 92, 64, 122, 7, '#1d4ed8'); // tie
    ctx.fillStyle = '#1e40af'; ctx.beginPath(); ctx.moveTo(64, 90); ctx.lineTo(69, 98); ctx.lineTo(59, 98); ctx.closePath(); ctx.fill();
    seg(ctx, 44, 92, 52, 128, 4, '#cbd5e1'); seg(ctx, 84, 92, 76, 128, 4, '#cbd5e1'); // lab coat
  } else if (id === 'vecna') {
    // gaunt elongated skull shading, nose slits, back vines, long claw fingers
    ell(ctx, 46, 62, 7, 13, 'rgba(20,5,12,0.55)'); ell(ctx, 82, 62, 7, 13, 'rgba(20,5,12,0.55)');
    seg(ctx, 61, 56, 60, 63, 2.2, '#14040a'); seg(ctx, 67, 56, 68, 63, 2.2, '#14040a');
    for (let i = -3; i <= 3; i++) {
      if (!i) continue;
      ctx.strokeStyle = i % 2 ? '#881337' : '#4c0f22'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(64 + i * 9, 96); ctx.bezierCurveTo(64 + i * 20, 70, 64 + i * 26, 44, 64 + i * 30, 16 + Math.abs(i) * 6); ctx.stroke();
    }
    ctx.strokeStyle = '#5c4154'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let f = 0; f < 4; f++) { ctx.beginPath(); ctx.moveTo(18 + f * 7, 128); ctx.quadraticCurveTo(16 + f * 7, 108, 22 + f * 8, 96 - f * 3); ctx.stroke(); }
    ctx.fillStyle = '#e7d7de';
    for (let f = 0; f < 4; f++) { ctx.beginPath(); ctx.moveTo(19 + f * 8, 98 - f * 3); ctx.lineTo(23 + f * 8, 88 - f * 3); ctx.lineTo(25 + f * 8, 99 - f * 3); ctx.fill(); }
  }
  ctx.restore();
}

/* Sprite-scale identity: hair silhouette + outfit pattern + signature prop,
   readable at game size. Coordinates match drawCharacterSprite's local space. */
function drawSpriteIdentity(
  ctx: CanvasRenderingContext2D,
  id: CharacterId | 'robin' | 'eddie' | 'joyce' | 'hopper' | 'owens' | 'murray' | 'erica',
  p: CharacterPalette,
  facing: Direction,
  bob: number,
  flash: boolean
): void {
  if (flash) return;
  ctx.save();
  ctx.translate(0, -bob);
  const front = facing === 'down';
  if (id === 'eleven') {
    ell(ctx, 0, -28, 9.4, 6.4, p.hair); ell(ctx, 0, -30, 8, 4.6, p.hairHi); // buzz cut
    if (front) { seg(ctx, -6, -11, 6, -11, 1.6, 'rgba(220,38,38,0.7)'); seg(ctx, -3, -12, -3, 3, 1.6, 'rgba(250,204,21,0.55)'); seg(ctx, 3, -12, 3, 3, 1.6, 'rgba(220,38,38,0.7)'); }
  } else if (id === 'max') {
    braid(ctx, -10.5, -24, 20, p.hair, p.hairHi); braid(ctx, 10.5, -24, 20, p.hairSh, p.hair);
    if (front) frecklesSprite(ctx);
  } else if (id === 'dustin') {
    curlCluster(ctx, -9.5, -22, 4.6, p.hair, p.hairHi, 6); curlCluster(ctx, 9.5, -22, 4.6, p.hairSh, p.hair, 6);
    if (front) { ctx.fillStyle = '#fff7ed'; ctx.beginPath(); ctx.roundRect(-3.4, -17.5, 6.8, 2.8, 1.2); ctx.fill(); seg(ctx, 0, -17.5, 0, -14.7, 1.1, '#7c2d12'); }
    seg(ctx, 8, -8, 12, -22, 1.1, '#cbd5e1'); // antenna
  } else if (id === 'lucas') {
    ctx.fillStyle = '#4d7c0f'; ctx.beginPath(); ctx.roundRect(-9.6, -29.5, 19.2, 4.6, 2.2); ctx.fill();
    ell(ctx, -4, -27.4, 2.6, 1.6, '#365314'); ell(ctx, 3, -27.8, 3, 1.7, '#65a30d'); ell(ctx, 7.5, -26.8, 2, 1.3, '#3f6212');
    seg(ctx, 9.4, -26, 12, -19, 2.6, '#4d7c0f');
    if (front) seg(ctx, -8, -10, 8, 2, 2.4, '#854d0e');
  } else if (id === 'steve') {
    ell(ctx, 0, -30.5, 11, 6.8, p.hair); ell(ctx, -3, -33, 8.4, 5, p.hairHi); ell(ctx, 4, -31.5, 7, 4.6, p.hair);
    seg(ctx, -8, -31, 6, -35, 2.2, p.hairHi);
    ell(ctx, -9.6, -24, 3.4, 6, p.hair); ell(ctx, 9.6, -24, 3.4, 6, p.hairSh);
    if (front) for (let y = -8; y < 3; y += 3.6) seg(ctx, -3.4, y, 3.4, y, 1.5, 'rgba(185,28,28,0.8)');
  } else if (id === 'nancy') {
    for (const [x, y, r] of [[-9.5, -27, 4.8], [9.5, -27, 4.8], [-10.5, -19, 4.4], [10.5, -19, 4.4], [-5, -32, 5], [5, -32, 5]] as const)
      curlCluster(ctx, x, y, r, p.hair, p.hairHi, 6);
    if (front) seg(ctx, 8, -10, -8, 3, 2.2, '#451a03');
  } else if (id === 'robin') {
    ell(ctx, 0, -29, 10.6, 6.4, p.hair); ell(ctx, -9.8, -21, 3.8, 8.4, p.hair); ell(ctx, 9.8, -21, 3.8, 8.4, p.hairSh);
    seg(ctx, -8, -31, 7, -33, 2, p.hairHi);
    if (front) { frecklesSprite(ctx); ell(ctx, -6.4, -5, 1.7, 1.7, '#facc15'); ell(ctx, 6.4, -5, 1.7, 1.7, '#fb7185'); }
  } else if (id === 'eddie') {
    for (const [x, y, r] of [[-10, -27, 5.4], [10, -27, 5.4], [-11, -18, 5], [11, -18, 5], [-10.5, -9, 4.6], [10.5, -9, 4.6], [0, -32.5, 6]] as const)
      curlCluster(ctx, x, y, r, p.hair, p.hairHi, 6);
    if (front) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(3.6, -5, 2, -1); ctx.quadraticCurveTo(0, 1, -2, -1); ctx.quadraticCurveTo(-3.6, -5, 0, -9); ctx.fill();
      ell(ctx, -1.2, -4.6, 0.8, 1, '#fef08a'); ell(ctx, 1.2, -4.6, 0.8, 1, '#fef08a');
    }
  } else if (id === 'joyce') {
    ell(ctx, 0, -29.5, 10.4, 6.2, p.hair); ell(ctx, -9.8, -21, 3.8, 8, p.hair); ell(ctx, 9.8, -21, 3.8, 8, p.hairSh);
    seg(ctx, -7, -32, -10, -24, 1.8, p.hairHi); seg(ctx, 7, -32, 10, -24, 1.8, p.hairHi);
    if (front) {
      const bulbs = ['#ef4444', '#facc15', '#38bdf8', '#4ade80', '#f472b6'];
      bulbs.forEach((c, i) => ell(ctx, -6 + i * 3, -7 + Math.sin((i / 4) * Math.PI) * 2.4, 1.3, 1.7, c));
    }
  } else if (id === 'hopper') {
    ctx.fillStyle = p.hair;
    ctx.beginPath(); ctx.moveTo(-8.4, -21); ctx.quadraticCurveTo(-7, -11, 0, -10.4); ctx.quadraticCurveTo(7, -11, 8.4, -21); ctx.quadraticCurveTo(5, -15.5, 0, -15.5); ctx.quadraticCurveTo(-5, -15.5, -8.4, -21); ctx.fill();
    if (front) ell(ctx, -6.6, -6, 2.2, 2.2, '#f59e0b');
  } else if (id === 'erica') {
    braid(ctx, -10.5, -25, 18, p.hair, p.hairHi, '#facc15'); braid(ctx, 10.5, -25, 18, p.hairSh, p.hair, '#38bdf8');
    ell(ctx, 0, -29.5, 9.8, 5.6, p.hair);
    if (front) { seg(ctx, -5.6, -24.6, -1.6, -23.4, 1.5, '#000'); seg(ctx, 5.6, -24.6, 1.6, -23.4, 1.5, '#000'); }
  } else if (id === 'murray') {
    ell(ctx, 0, -29, 8.6, 5, p.skin); ell(ctx, -9.4, -24, 3.2, 6, p.hair); ell(ctx, 9.4, -24, 3.2, 6, p.hairSh);
    ctx.fillStyle = p.hairSh;
    ctx.beginPath(); ctx.moveTo(-7.6, -19); ctx.quadraticCurveTo(-6, -11, 0, -10.6); ctx.quadraticCurveTo(6, -11, 7.6, -19); ctx.quadraticCurveTo(4.6, -14.8, 0, -14.8); ctx.quadraticCurveTo(-4.6, -14.8, -7.6, -19); ctx.fill();
    if (front) { ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(-7, -23.6, 5.6, 4.4, 1.4); ctx.roundRect(1.4, -23.6, 5.6, 4.4, 1.4); ctx.stroke(); }
  } else if (id === 'owens') {
    ell(ctx, 0, -29.5, 10, 5.8, p.hair); ell(ctx, -9.6, -23, 3.2, 6.4, p.hair); ell(ctx, 9.6, -23, 3.2, 6.4, p.hairSh);
    if (front) {
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(-7, -23.6, 5.6, 4.4, 1.4); ctx.roundRect(1.4, -23.6, 5.6, 4.4, 1.4); ctx.stroke();
      seg(ctx, 0, -10, 0, 2, 2.6, '#1d4ed8');
    }
  }
  ctx.restore();
}
function frecklesSprite(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(146,64,14,0.6)';
  for (const [x, y] of [[-5, -19.4], [-2.6, -18.6], [2.6, -18.6], [5, -19.4]]) { ctx.beginPath(); ctx.arc(x, y, 0.55, 0, Math.PI * 2); ctx.fill(); }
}

/* Creature identity overlay: teeth rows, claws, vines, gaunt anatomy. */
function drawEnemyIdentity(ctx: CanvasRenderingContext2D, kind: EnemyKind, state: string, time: number, bob: number, flash: boolean): void {
  if (flash) return;
  ctx.save();
  const teethRing = (cx: number, cy: number, r: number, n: number, size: number) => {
    ctx.fillStyle = 'rgba(248,234,216,0.92)';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      ctx.beginPath();
      ctx.moveTo(x - Math.sin(a) * size * 0.5, y + Math.cos(a) * size * 0.5);
      ctx.lineTo(cx + Math.cos(a) * (r - size), cy + Math.sin(a) * (r - size));
      ctx.lineTo(x + Math.sin(a) * size * 0.5, y - Math.cos(a) * size * 0.5);
      ctx.closePath(); ctx.fill();
    }
  };
  const claws = (x: number, y: number, dir: number, len = 7) => {
    ctx.fillStyle = '#e7d7de';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + dir * i * 2.6, y);
      ctx.quadraticCurveTo(x + dir * (i * 2.6 + 1.6), y + len * 0.7, x + dir * (i * 2.6 + 3.4), y + len);
      ctx.quadraticCurveTo(x + dir * (i * 2.6 + 0.6), y + len * 0.6, x + dir * (i * 2.6 + 1.8), y);
      ctx.fill();
    }
  };
  if (kind === 'demogorgon' || kind === 'alpha_demogorgon' || kind === 'crimson_demogorgon') {
    const s = kind === 'alpha_demogorgon' ? 1.4 : kind === 'crimson_demogorgon' ? 1.32 : 1.08;
    const bloom = state === 'windup' || state === 'attack' ? 1.3 : 1.02;
    teethRing(0, (-26 - bob) * s, 8.2 * s * bloom, 16, 2.5 * s);
    teethRing(0, (-26 - bob) * s, 5.6 * s * bloom, 12, 1.9 * s);
    // gaunt ribcage + elongated forearms ending in claws
    ctx.strokeStyle = 'rgba(231,215,222,0.5)'; ctx.lineWidth = 1.6;
    for (let r = 0; r < 3; r++) { ctx.beginPath(); ctx.arc(0, (-13 + r * 4 - bob) * s, (8.5 - r) * s, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
    claws(-16 * s, (5 - bob) * s, -1, 7 * s); claws(10 * s, (5 - bob) * s, 1, 7 * s);
  } else if (kind === 'demodog') {
    const open = state === 'windup' || state === 'attack' ? 1.32 : 1;
    teethRing(-14, -3 - bob, 6.4 * open, 14, 2.6);
    // four legs read as quadruped + spine ridge
    ctx.fillStyle = '#1c1426';
    for (const lx of [-9, -3, 6, 12]) { ctx.beginPath(); ctx.roundRect(lx, 6 - bob, 4.4, 9, 2); ctx.fill(); }
    ctx.fillStyle = '#8b7aa8';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-6 + i * 5, -11 - bob); ctx.lineTo(-3.6 + i * 5, -15.5 - bob); ctx.lineTo(-1.4 + i * 5, -11 - bob); ctx.fill(); }
    claws(-11, 14 - bob, -1, 4.5);
  } else if (kind === 'demobat') {
    const hover = Math.sin(time * 6) * 5 - 11;
    ell(ctx, -4.6, hover - 8, 2.2, 4.6, '#581c3a', -0.4); ell(ctx, 4.6, hover - 8, 2.2, 4.6, '#581c3a', 0.4); // ears
    ctx.fillStyle = '#fff1f2';
    for (const fx of [-2.6, 1.2]) { ctx.beginPath(); ctx.moveTo(fx, hover + 1); ctx.lineTo(fx + 0.8, hover + 4.6); ctx.lineTo(fx + 1.7, hover + 1); ctx.fill(); }
    seg(ctx, 4, hover + 22, 9, hover + 27, 2.2, '#881337'); // barbed tail tip
  } else if (kind === 'thrall') {
    const lev = Math.sin(time * 4.5) * 4.5 - 5;
    // possessed human: milky eyes, dark veins, contorted raised arms
    ell(ctx, -2.9, -24 + lev, 2.2, 1.7, '#f8fafc'); ell(ctx, 2.9, -24 + lev, 2.2, 1.7, '#f8fafc');
    ctx.strokeStyle = 'rgba(30,10,40,0.8)'; ctx.lineWidth = 1.1;
    for (const [x1, y1, x2, y2] of [[-6, -30, -3, -25], [6, -30, 3, -25], [-5, -18, -2, -21], [5, -18, 2, -21]] as const) {
      ctx.beginPath(); ctx.moveTo(x1, y1 + lev); ctx.lineTo(x2, y2 + lev); ctx.stroke();
    }
    ell(ctx, 0, -18.5 + lev, 2.4, 3.2, '#1c0a14'); // open screaming mouth
    seg(ctx, -13, -10 + lev, -19, -24 + lev, 4.4, '#22172b'); seg(ctx, 13, -10 + lev, 19, -24 + lev, 4.4, '#22172b');
    claws(-19, -26 + lev, -1, 4.5); claws(13, -26 + lev, 1, 4.5);
  } else if (kind === 'mind_vine') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.sin(time * 2.2 + i) * 0.2;
      const tx = Math.cos(a) * 25, ty = Math.sin(a) * 20;
      claws(tx - 3, ty, Math.cos(a) >= 0 ? 1 : -1, 5);
    }
    teethRing(0, -1, 8.6, 12, 2.6);
  } else if (kind === 'vecna') {
    const hover = Math.sin(time * 2.5) * 3.5;
    // emaciated ribs, nose slits, oversized elongated left claw hand
    ctx.strokeStyle = 'rgba(231,215,222,0.45)'; ctx.lineWidth = 1.5;
    for (let r = 0; r < 4; r++) { ctx.beginPath(); ctx.arc(0, -16 + r * 4.6 + hover, 11 - r * 1.2, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke(); }
    seg(ctx, -1.8, -28 + hover, -2.2, -24.5 + hover, 1.6, '#14040a'); seg(ctx, 1.8, -28 + hover, 2.2, -24.5 + hover, 1.6, '#14040a');
    ell(ctx, -7, -25 + hover, 3.4, 6, 'rgba(20,5,12,0.5)'); ell(ctx, 7, -25 + hover, 3.4, 6, 'rgba(20,5,12,0.5)');
    ctx.strokeStyle = '#6d4c5e'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
    for (let f = 0; f < 4; f++) { ctx.beginPath(); ctx.moveTo(-23 + f * 4.4, 6 + hover); ctx.quadraticCurveTo(-25 + f * 4.6, 16 + hover, -21 + f * 5.2, 24 + hover - f * 1.6); ctx.stroke(); }
    ctx.fillStyle = '#e7d7de';
    for (let f = 0; f < 4; f++) { ctx.beginPath(); ctx.moveTo(-23 + f * 5.2, 23 + hover - f * 1.6); ctx.lineTo(-20 + f * 5.2, 30 + hover - f * 1.6); ctx.lineTo(-18.6 + f * 5.2, 22 + hover - f * 1.6); ctx.fill(); }
  } else if (kind === 'henry_echo') {
    const hover = Math.sin(time * 3.4) * 4 - 4;
    // Henry Creel echo: blond swept hair + white orderly uniform under the ghost cloak
    ell(ctx, 0, -35 + hover, 9.6, 6, '#d6b25e'); ell(ctx, -3, -37.5 + hover, 7, 4.4, '#ecd28a');
    seg(ctx, -8, -34 + hover, 7, -38 + hover, 2.2, '#ecd28a');
    ctx.fillStyle = 'rgba(248,250,252,0.92)';
    ctx.beginPath(); ctx.roundRect(-7.5, -19 + hover, 15, 24, 3); ctx.fill();
    seg(ctx, 0, -19 + hover, 0, 5 + hover, 1.6, '#94a3b8');
    ell(ctx, -4.4, -12 + hover, 1.1, 1.1, '#475569'); ell(ctx, -4.4, -6 + hover, 1.1, 1.1, '#475569');
  } else if (kind === 'mist_hound') {
    teethRing(-13, -3 - bob, 5.6, 12, 2.3);
    ctx.fillStyle = '#082032';
    for (const lx of [-8, 8]) { ctx.beginPath(); ctx.roundRect(lx, 6 - bob, 4.6, 9, 2); ctx.fill(); }
  } else if (kind === 'spore_spider') {
    ctx.fillStyle = '#f5d0fe';
    for (const fx of [-4.4, 2.2]) { ctx.beginPath(); ctx.moveTo(fx, 4 - bob); ctx.lineTo(fx + 1.1, 9.5 - bob); ctx.lineTo(fx + 2.4, 4 - bob); ctx.fill(); }
    ell(ctx, 0, -12 - bob, 5.4, 4, 'rgba(240,171,252,0.5)');
  } else if (kind === 'bunker_sentry') {
    const hover = Math.sin(time * 5) * 2.2;
    seg(ctx, 0, -18 + hover, 0, -27 + hover, 2, '#94a3b8'); ell(ctx, 0, -28.5 + hover, 2, 2, '#ef4444');
    ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.roundRect(-19, -3 + hover, 7, 4.6, 1.6); ctx.roundRect(12, -3 + hover, 7, 4.6, 1.6); ctx.fill();
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* 1. PAINTERLY HD 128x128 ILLUSTRATED CHARACTER PORTRAITS                    */
/* -------------------------------------------------------------------------- */
export function getPortraitDataUrl(
  id:
    | CharacterId
    | 'robin'
    | 'eddie'
    | 'joyce'
    | 'hopper'
    | 'vecna'
    | 'owens'
    | 'murray'
    | 'erica'
    | 'narrator'
): string {
  if (PORTRAIT_CACHE.has(id)) return PORTRAIT_CACHE.get(id)!;

  const p = id === 'narrator' ? CHARACTER_PALETTES.eleven : CHARACTER_PALETTES[id];
  const isVecna = id === 'vecna';
  const size = 128;
  const c = createOffscreenCanvas(size, size);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Cinematic 1986 moody studio backdrop with radial key & rim lighting
  const bgGrad = ctx.createRadialGradient(54, 42, 8, 64, 64, 86);
  if (isVecna) {
    bgGrad.addColorStop(0, '#59112b');
    bgGrad.addColorStop(0.5, '#260814');
    bgGrad.addColorStop(1, '#090307');
  } else {
    bgGrad.addColorStop(0, '#2a375c');
    bgGrad.addColorStop(0.55, '#13192e');
    bgGrad.addColorStop(1, '#070912');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle colored accent backlight glow on right edge
  const rimBg = ctx.createRadialGradient(112, 54, 4, 108, 56, 62);
  rimBg.addColorStop(0, `${p.accent}55`);
  rimBg.addColorStop(0.5, `${p.accent}18`);
  rimBg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rimBg;
  ctx.fillRect(0, 0, size, size);

  // Atmospheric floating ash / bokeh dust motes
  for (let i = 0; i < 14; i++) {
    const mx = hash2d(i, 3, 71) * size;
    const my = hash2d(i, 7, 73) * (size * 0.85);
    const mr = 0.8 + hash2d(i, 11, 79) * 1.8;
    ctx.fillStyle = isVecna ? 'rgba(253, 164, 175, 0.35)' : 'rgba(186, 230, 253, 0.24)';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shoulders & tailored 1980s jacket silhouette
  const torsoGrad = ctx.createLinearGradient(16, 86, 112, 128);
  torsoGrad.addColorStop(0, p.jacketHi);
  torsoGrad.addColorStop(0.45, p.jacket);
  torsoGrad.addColorStop(1, p.jacketSh);

  ctx.save();
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(10, 128);
  ctx.quadraticCurveTo(16, 94, 42, 88);
  ctx.lineTo(86, 88);
  ctx.quadraticCurveTo(112, 94, 118, 128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(7, 6, 12, 0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Soft shoulder rim highlight on right
  ctx.strokeStyle = `${p.accent}aa`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(92, 91);
  ctx.quadraticCurveTo(111, 98, 115, 126);
  ctx.stroke();

  // Inner shirt V-neck & sculpted jacket lapels
  const shirtGrad = ctx.createLinearGradient(50, 90, 78, 128);
  shirtGrad.addColorStop(0, p.shirt);
  shirtGrad.addColorStop(1, '#1e2433');
  ctx.fillStyle = shirtGrad;
  ctx.beginPath();
  ctx.moveTo(49, 89);
  ctx.lineTo(79, 89);
  ctx.lineTo(74, 128);
  ctx.lineTo(54, 128);
  ctx.closePath();
  ctx.fill();

  // Jacket collar folds
  ctx.fillStyle = p.jacketSh;
  ctx.beginPath();
  ctx.moveTo(40, 88);
  ctx.lineTo(53, 92);
  ctx.lineTo(56, 118);
  ctx.lineTo(42, 108);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(88, 88);
  ctx.lineTo(75, 92);
  ctx.lineTo(72, 118);
  ctx.lineTo(86, 108);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Back hair volume behind neck/shoulders for longer-haired characters
  const hasLongHair =
    id === 'max' || id === 'nancy' || id === 'eddie' || id === 'joyce' || id === 'robin';
  if (hasLongHair) {
    const hairBackGrad = ctx.createLinearGradient(28, 30, 100, 96);
    hairBackGrad.addColorStop(0, p.hair);
    hairBackGrad.addColorStop(1, p.hairSh);
    ctx.fillStyle = hairBackGrad;
    ctx.beginPath();
    const dropY = id === 'eddie' || id === 'max' || id === 'nancy' ? 98 : id === 'robin' ? 80 : 86;
    ctx.moveTo(32, 42);
    ctx.quadraticCurveTo(24, 68, 30, dropY);
    ctx.lineTo(98, dropY);
    ctx.quadraticCurveTo(104, 68, 96, 42);
    ctx.closePath();
    ctx.fill();
  }

  // Sculpted neck + soft jaw shadow
  const neckGrad = ctx.createLinearGradient(52, 74, 76, 94);
  neckGrad.addColorStop(0, p.skin);
  neckGrad.addColorStop(0.45, p.skinSh);
  neckGrad.addColorStop(1, p.skin);
  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  ctx.roundRect(53, 73, 22, 22, 7);
  ctx.fill();
  // Cast shadow beneath chin
  ctx.fillStyle = 'rgba(18, 8, 12, 0.34)';
  ctx.beginPath();
  ctx.ellipse(64, 79, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears with subtle inner shadow
  for (const side of [-1, 1]) {
    ctx.fillStyle = side === -1 ? p.skin : p.skinSh;
    ctx.beginPath();
    ctx.ellipse(64 + side * 25.5, 56, 4.5, 8, side * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted anatomical head & jaw with 3D studio skin shading
  const headGrad = ctx.createRadialGradient(54, 46, 5, 64, 54, 34);
  headGrad.addColorStop(0, p.skinHi);
  headGrad.addColorStop(0.55, p.skin);
  headGrad.addColorStop(1, p.skinSh);

  ctx.save();
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(39, 44);
  ctx.bezierCurveTo(39, 25, 89, 25, 89, 44);
  ctx.bezierCurveTo(89, 64, 80, 77, 64, 80);
  ctx.bezierCurveTo(48, 77, 39, 64, 39, 44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(12, 8, 14, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Right-cheek colored accent rim bounce
  ctx.strokeStyle = `${p.accent}99`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(87, 46);
  ctx.bezierCurveTo(87, 60, 81, 70, 71, 76);
  ctx.stroke();
  ctx.restore();

  if (isVecna) {
    // Organic scarred crimson sinew veins across Vecna's gaunt visage
    ctx.strokeStyle = '#7f1d2e';
    ctx.lineWidth = 2.2;
    for (const [x1, y1, cx, cy, x2, y2] of [
      [50, 28, 44, 48, 52, 74],
      [78, 28, 84, 48, 76, 74],
      [64, 26, 58, 44, 66, 60],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
    }
    // Deep sunken eye sockets & glowing icy-blue pupils
    for (const ex of [52, 76]) {
      const sock = ctx.createRadialGradient(ex, 53, 1, ex, 53, 8);
      sock.addColorStop(0, '#12040a');
      sock.addColorStop(1, 'rgba(30, 8, 18, 0)');
      ctx.fillStyle = sock;
      ctx.beginPath();
      ctx.ellipse(ex, 53, 8.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.ellipse(ex, 53, 3.2, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.6, 52.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gaunt grim mouth
    ctx.strokeStyle = '#240710';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(52, 68);
    ctx.quadraticCurveTo(64, 65, 76, 68);
    ctx.stroke();
  } else {
    // Subtle cheek blush warmth
    for (const cx of [49, 79]) {
      const blush = ctx.createRadialGradient(cx, 61, 1, cx, 61, 8);
      blush.addColorStop(0, 'rgba(219, 102, 102, 0.22)');
      blush.addColorStop(1, 'rgba(219, 102, 102, 0)');
      ctx.fillStyle = blush;
      ctx.beginPath();
      ctx.arc(cx, 61, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expressive painterly eyes with iris depth, lashes & dual catchlights
    const drawPainterlyEye = (ex: number, side: number) => {
      // Brow
      ctx.strokeStyle = p.hairSh;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 6, 45.5 - side * 0.5);
      ctx.quadraticCurveTo(ex, 43.2, ex + 6, 45.5 + side * 0.5);
      ctx.stroke();

      // Sclera
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.ellipse(ex, 52.5, 5.8, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shaded iris + dark pupil
      ctx.fillStyle = p.eye;
      ctx.beginPath();
      ctx.arc(ex, 52.6, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090910';
      ctx.beginPath();
      ctx.arc(ex, 52.7, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Upper eyelid lash arc
      ctx.strokeStyle = '#181014';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(ex, 53.4, 6, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      // Crisp dual specular catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 1.3, 51.3, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(ex + 1.4, 53.6, 0.55, 0, Math.PI * 2);
      ctx.fill();
    };
    drawPainterlyEye(52, -1);
    drawPainterlyEye(76, 1);

    // Sculpted nose bridge highlight & soft shadow beneath tip
    ctx.strokeStyle = p.skinSh;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64.5, 52);
    ctx.lineTo(65.5, 60);
    ctx.quadraticCurveTo(64, 62.2, 61.8, 60.8);
    ctx.stroke();
    ctx.strokeStyle = `${p.skinHi}bb`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(63, 52);
    ctx.lineTo(63.4, 59.5);
    ctx.stroke();

    // Natural expressive mouth
    ctx.strokeStyle = '#8a4643';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(57, 68.5);
    ctx.quadraticCurveTo(64, 70.2, 71, 68.5);
    ctx.stroke();
    ctx.fillStyle = 'rgba(180, 92, 88, 0.35)';
    ctx.beginPath();
    ctx.ellipse(64, 70.3, 4.8, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Signature character facial markers
    if (id === 'eleven') {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(61.5, 61.5);
      ctx.lineTo(61.3, 67.2);
      ctx.stroke();
    }
    if (id === 'hopper') {
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.moveTo(53, 66.5);
      ctx.quadraticCurveTo(64, 63, 75, 66.5);
      ctx.quadraticCurveTo(64, 69.5, 53, 66.5);
      ctx.fill();
    }
    if (id === 'murray') {
      // Iconic 1980s wire-frame glasses + beard
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(45, 48, 14, 10, 3);
      ctx.roundRect(69, 48, 14, 10, 3);
      ctx.moveTo(59, 53);
      ctx.lineTo(69, 53);
      ctx.stroke();
      ctx.fillStyle = p.hairSh;
      ctx.beginPath();
      ctx.moveTo(49, 66);
      ctx.quadraticCurveTo(64, 83, 79, 66);
      ctx.quadraticCurveTo(64, 73, 49, 66);
      ctx.fill();
    }
    if (id === 'erica') {
      // Bright 1986 neon-cyan headband ribbon
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(64, 44, 24, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }

    // Painterly layered hair or 1980s hat
    const hairGrad = ctx.createLinearGradient(36, 16, 92, 56);
    hairGrad.addColorStop(0, p.hairHi);
    hairGrad.addColorStop(0.5, p.hair);
    hairGrad.addColorStop(1, p.hairSh);

    if (p.hat) {
      // Hair under hat
      ctx.fillStyle = hairGrad;
      ctx.beginPath();
      ctx.ellipse(64, 38, 28, 14, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      if (id === 'dustin') {
        // Bouncy curls peeking from under cap
        for (const [cx, cy, r] of [
          [37, 46, 7],
          [35, 54, 6],
          [91, 46, 7],
          [93, 54, 6],
        ]) {
          ctx.fillStyle = cx < 64 ? p.hair : p.hairSh;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Hat crown
      const hatGrad = ctx.createLinearGradient(36, 16, 92, 38);
      hatGrad.addColorStop(0, p.hat);
      hatGrad.addColorStop(1, '#111827');
      ctx.fillStyle = hatGrad;
      ctx.beginPath();
      ctx.moveTo(37, 36);
      ctx.bezierCurveTo(38, 15, 90, 15, 91, 36);
      ctx.closePath();
      ctx.fill();
      if (p.hatAccent) {
        ctx.fillStyle = p.hatAccent;
        if (id === 'hopper') {
          ctx.beginPath();
          ctx.arc(64, 29, 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.roundRect(49, 19, 30, 14, 6);
          ctx.fill();
        }
      }
      // Curved brim
      const brimW = id === 'hopper' ? 37 : 31;
      ctx.fillStyle = p.hat;
      ctx.beginPath();
      ctx.ellipse(64, 36.5, brimW, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      ctx.fillStyle = hairGrad;
      ctx.beginPath();
      const crownY = id === 'steve' ? 11 : 17;
      ctx.moveTo(35, 48);
      ctx.bezierCurveTo(32, crownY, 96, crownY, 93, 48);
      ctx.quadraticCurveTo(84, 34, 64, 36);
      ctx.quadraticCurveTo(46, 35, 35, 48);
      ctx.closePath();
      ctx.fill();

      // Side framing strands
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.moveTo(36, 42);
      ctx.quadraticCurveTo(34, 58, 41, 66);
      ctx.quadraticCurveTo(42, 52, 43, 42);
      ctx.fill();
      ctx.fillStyle = p.hairSh;
      ctx.beginPath();
      ctx.moveTo(92, 42);
      ctx.quadraticCurveTo(94, 58, 87, 66);
      ctx.quadraticCurveTo(86, 52, 85, 42);
      ctx.fill();

      // Glossy moonlight hair highlight strokes
      ctx.strokeStyle = `${p.hairHi}cc`;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(46, crownY + 12);
      ctx.quadraticCurveTo(60, crownY + 6, 76, crownY + 11);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(50, crownY + 14);
      ctx.quadraticCurveTo(62, crownY + 10, 72, crownY + 13);
      ctx.stroke();
    }

    // Max's iconic Walkman headphones
    if (id === 'max') {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(64, 48, 30, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(64 + side * 27 - 3.5, 45, 7, 19, 3.5);
        ctx.fill();
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.roundRect(64 + side * 26 - 2, 48, 4, 13, 2);
        ctx.fill();
      }
    }
  }

  drawPortraitIdentity(ctx, id, p);

  // Subtle dark portrait edge vignette & crisp studio border
  const vig = ctx.createRadialGradient(64, 60, 42, 64, 64, 86);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4, 4, 10, 0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  const url = c.toDataURL();
  PORTRAIT_CACHE.set(id, url);
  return url;
}

/* -------------------------------------------------------------------------- */
/* 2. SMOOTH ANATOMICAL HD CHARACTER SPRITES                                  */
/* -------------------------------------------------------------------------- */
export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  id: CharacterId | 'robin' | 'eddie' | 'joyce' | 'hopper' | 'owens' | 'murray' | 'erica',
  x: number,
  y: number,
  facing: Direction,
  walkPhase: number,
  isAttacking: boolean,
  hitFlash: boolean,
  scaleX = 1,
  scaleY = 1
): void {
  const p = CHARACTER_PALETTES[id];
  const stride = Math.sin(walkPhase) * 4.5;
  const bob = Math.abs(Math.sin(walkPhase)) * 2.2;
  const breathe = Math.sin(walkPhase * 0.5) * 0.45;

  ctx.save();
  ctx.translate(x, y);

  // Soft layered contact & ambient shadow on ground
  const shGrad = ctx.createRadialGradient(0, 15, 2, 0, 15, 19);
  shGrad.addColorStop(0, 'rgba(4, 4, 10, 0.62)');
  shGrad.addColorStop(0.65, 'rgba(4, 4, 10, 0.28)');
  shGrad.addColorStop(1, 'rgba(4, 4, 10, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(0, 15, 19, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(scaleX, scaleY);
  // Authentic proportions: adults broader/taller, kids smaller (visual only)
  const PROP: Record<string, [number, number]> = {
    hopper: [1.14, 1.06], steve: [1.06, 1.07], eddie: [1.03, 1.04], murray: [1.08, 1.0],
    owens: [1.0, 1.03], joyce: [0.96, 0.98], nancy: [0.95, 1.0], robin: [0.96, 1.02],
    eleven: [0.93, 0.95], max: [0.94, 0.96], dustin: [0.98, 0.92], lucas: [0.96, 0.97], erica: [0.88, 0.86],
  };
  const [propX, propY] = PROP[id] ?? [1, 1];
  ctx.scale(propX, propY);
  const c = (col: string) => (hitFlash ? '#ffffff' : col);

  const drawPart = (rx: number, ry: number, rw: number, rh: number, r: number, fillCol: string) => {
    ctx.fillStyle = c(fillCol);
    ctx.beginPath();
    ctx.roundRect(rx, ry - bob, rw, rh, r);
    ctx.fill();
  };

  // Articulated legs + shaded jeans + 1980s sneakers with white soles
  const leftLegY = 4 + stride * 0.55;
  const rightLegY = 4 - stride * 0.55;

  for (const [lx, ly] of [
    [-6.5, leftLegY],
    [1.5, rightLegY],
  ]) {
    drawPart(lx - 0.8, ly - 0.6, 6.6, 11.4, 2.6, '#0b0a12');
    drawPart(lx, ly + 0.4, 5, 8.4, 2, p.pants);
    drawPart(lx, ly + 5.5, 5, 3.2, 1.2, p.pantsSh);
    drawPart(lx - 0.7, ly + 8.6, 6.4, 3.2, 1.4, '#1f2937');
    drawPart(lx - 0.3, ly + 10.8, 5.6, 1.3, 0.6, '#e2e8f0');
  }

  // Dustin's backpack when facing up or side
  if (id === 'dustin' && facing !== 'down') {
    drawPart(facing === 'right' ? -10 : -5, -11, 10, 12, 3.5, '#78350f');
    drawPart(facing === 'right' ? -9 : -4, -9.5, 8, 5.5, 2, '#b45309');
  }

  // Sculpted torso with smooth 3D shading gradient
  drawPart(-10.5, -12.5 + breathe, 21, 18.5, 5, '#0b0910');
  if (!hitFlash) {
    const jGrad = ctx.createLinearGradient(-9, -12 - bob, 10, 6 - bob);
    jGrad.addColorStop(0, p.jacketHi);
    jGrad.addColorStop(0.5, p.jacket);
    jGrad.addColorStop(1, p.jacketSh);
    ctx.fillStyle = jGrad;
    ctx.beginPath();
    ctx.roundRect(-9.2, -11.4 + breathe - bob, 18.4, 16.2, 4.2);
    ctx.fill();
  } else {
    drawPart(-9.2, -11.4 + breathe, 18.4, 16.2, 4.2, '#ffffff');
  }

  if (facing !== 'up') {
    drawPart(-3.6, -10.8 + breathe, 7.2, 14.2, 1.8, p.shirt);
    drawPart(-5.2, -10.8 + breathe, 2.1, 13.4, 1, p.jacketSh);
    drawPart(3.1, -10.8 + breathe, 2.1, 13.4, 1, p.jacketSh);
  }
  // Belt & brass buckle
  drawPart(-8.8, 2.6 + breathe, 17.6, 2.3, 1, '#1c1917');
  drawPart(-1.6, 2.6 + breathe, 3.2, 2.3, 0.7, '#d97706');

  // Articulated arms + skin hands
  const armSwing = isAttacking ? -5.5 : stride * 0.7;
  const leftArmY = -10 + armSwing * 0.45;
  const rightArmY = -10 - armSwing * 0.45;

  drawPart(-13.6, leftArmY, 5.4, 13, 2.6, '#0b0910');
  drawPart(-12.6, leftArmY + 1, 3.6, 9.2, 1.8, p.jacketSh);
  drawPart(-12.6, leftArmY + 9.4, 3.6, 3.1, 1.5, p.skin);

  drawPart(8.2, rightArmY, 5.4, 13, 2.6, '#0b0910');
  drawPart(9, rightArmY + 1, 3.6, 9.2, 1.8, p.jacket);
  drawPart(9, rightArmY + 9.4, 3.6, 3.1, 1.5, p.skin);

  // Sculpted smooth head & neck with radial skin highlight
  drawPart(-3, -14.5, 6, 4.2, 1.6, p.skinSh);
  drawPart(-9.8, -30.5, 19.6, 17.6, 7.8, '#0b0910');
  if (!hitFlash) {
    const hGrad = ctx.createRadialGradient(-3, -25 - bob, 2, 0, -22 - bob, 11);
    hGrad.addColorStop(0, p.skinHi);
    hGrad.addColorStop(0.6, p.skin);
    hGrad.addColorStop(1, p.skinSh);
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.roundRect(-8.6, -29.3 - bob, 17.2, 15.2, 6.8);
    ctx.fill();
  } else {
    drawPart(-8.6, -29.3, 17.2, 15.2, 6.8, '#ffffff');
  }

  // Detailed Hair / Hat
  if (p.hat) {
    drawPart(-10.2, -33.8, 20.4, 8.2, 4.2, '#0b0910');
    drawPart(-9.2, -32.8, 18.4, 6.6, 3.6, p.hat);
    if (p.hatAccent) {
      drawPart(-5, -32.2, 10, 4.5, 1.8, p.hatAccent);
    }
    drawPart(-11.8, -27.6, 23.6, 3.1, 1.5, p.hat);
    drawPart(-9, -25.4, 18, 2.4, 1, p.hair);
  } else {
    drawPart(-10.8, -32.8, 21.6, 9.8, 5.2, '#0b0910');
    drawPart(-9.6, -31.8, 19.2, 8.2, 4.6, p.hair);
    drawPart(-6.5, -30.6, 13, 3.2, 1.8, p.hairHi);
    if (facing === 'up') {
      drawPart(-9.2, -27, 18.4, 12.2, 4.5, p.hair);
      drawPart(-7, -25, 14, 3.8, 2, p.hairHi);
    } else if (facing === 'left') {
      drawPart(-1, -28, 10.2, 12.2, 3.5, p.hair);
    } else if (facing === 'right') {
      drawPart(-9.2, -28, 10.2, 12.2, 3.5, p.hair);
    } else {
      drawPart(-9.6, -26.2, 3.6, 10.5, 1.8, p.hair);
      drawPart(6, -26.2, 3.6, 10.5, 1.8, p.hairSh);
    }
  }

  // Expressive Eyes with bright catchlight
  const drawEye = (ex: number, ey: number) => {
    drawPart(ex, ey, 2.7, 3.2, 1.2, p.eye);
    if (!hitFlash) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 0.9, ey - bob + 0.9, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  if (facing === 'down') {
    drawEye(-5.2, -22.2);
    drawEye(2.5, -22.2);
    if (id === 'eleven') {
      drawPart(-1.1, -18.6, 1.3, 3, 0.6, '#dc2626');
    }
  } else if (facing === 'left') {
    drawEye(-6.4, -22.2);
  } else if (facing === 'right') {
    drawEye(3.7, -22.2);
  }

  drawSpriteIdentity(ctx, id, p, facing, bob, hitFlash);

  // Signature Character Props & Weapons
  if (id === 'steve') {
    const bx = facing === 'left' ? -17 : 11;
    const swingOff = isAttacking ? -8 : 0;
    drawPart(bx, -19.5 + swingOff, 4.2, 22.5, 1.8, '#6b320d');
    drawPart(bx + 1, -18.5 + swingOff, 1.6, 19, 0.8, '#b45309');
    drawPart(bx - 2, -18 + swingOff, 8.2, 1.4, 0.6, '#e2e8f0');
    drawPart(bx - 2, -14 + swingOff, 8.2, 1.4, 0.6, '#cbd5e1');
    drawPart(bx - 2, -10 + swingOff, 8.2, 1.4, 0.6, '#e2e8f0');
  } else if (id === 'max') {
    drawPart(-11.2, -25.2, 2.8, 7.2, 1.2, '#e2e8f0');
    drawPart(8.4, -25.2, 2.8, 7.2, 1.2, '#e2e8f0');
    drawPart(-10.6, -24.2, 1.8, 5.2, 0.9, '#fb7185');
    drawPart(8.8, -24.2, 1.8, 5.2, 0.9, '#fb7185');
  } else if (id === 'eleven' && isAttacking) {
    const hx = facing === 'left' ? -16 : 16;
    const psiGrad = ctx.createRadialGradient(hx, -4 - bob, 1, hx, -4 - bob, 11);
    psiGrad.addColorStop(0, 'rgba(255, 228, 230, 0.95)');
    psiGrad.addColorStop(0.5, 'rgba(244, 63, 94, 0.72)');
    psiGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = psiGrad;
    ctx.beginPath();
    ctx.arc(hx, -4 - bob, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'nancy') {
    const gx = facing === 'left' ? -18.5 : 8;
    drawPart(gx, -5, 11.5, 3.2, 1.1, '#334155');
    drawPart(gx + (facing === 'left' ? 7 : 0), -3.5, 4.2, 4, 1.1, '#78350f');
    drawPart(gx + (facing === 'left' ? 0 : 9), -5.5, 2.8, 2, 0.6, '#94a3b8');
  } else if (id === 'lucas') {
    const sx = facing === 'left' ? -16 : 11;
    drawPart(sx, -8, 3, 8, 1.1, '#854d0e');
    drawPart(sx - 2, -11, 7, 2.6, 1.1, '#ef4444');
  }

  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* 3. DETAILED ANATOMICAL CREATURES & MULTI-PHASE BOSSES                      */
/* -------------------------------------------------------------------------- */
export function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  x: number,
  y: number,
  walkPhase: number,
  state: string,
  hitFlash: boolean,
  koTimer: number,
  bossPhase: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);

  if (state === 'ko') {
    const t = Math.max(0, 1 - koTimer / 0.45);
    ctx.globalAlpha = Math.max(0.05, 1 - t);
    ctx.rotate(t * 0.75);
    ctx.scale(1 + t * 0.15, Math.max(0.25, 1 - t * 0.65));
  }

  const windupPulse = state === 'windup' ? Math.sin(time * 32) > 0 : false;
  const flash = hitFlash || windupPulse;
  const bob = Math.sin(walkPhase) * 2.5;

  // Soft radial ground contact shadow
  const shadowRx =
    kind === 'vecna' || kind === 'alpha_demogorgon'
      ? 30
      : kind === 'crimson_demogorgon'
      ? 27
      : kind === 'henry_echo'
      ? 24
      : kind === 'demogorgon'
      ? 22
      : 17;
  const shGrad = ctx.createRadialGradient(0, 15, 2, 0, 15, shadowRx);
  shGrad.addColorStop(0, 'rgba(5, 2, 8, 0.66)');
  shGrad.addColorStop(0.68, 'rgba(5, 2, 8, 0.28)');
  shGrad.addColorStop(1, 'rgba(5, 2, 8, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(0, 15, shadowRx, shadowRx * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  const fill = (col: string) => (hitFlash ? '#ffffff' : windupPulse ? '#fda4af' : col);

  if (kind === 'demodog') {
    const leg = Math.sin(walkPhase) * 5;
    ctx.fillStyle = fill('#14101c');
    ctx.beginPath();
    ctx.roundRect(5 - leg * 0.6, 2 - bob, 7, 13, 3);
    ctx.roundRect(-12 + leg * 0.6, 2 - bob, 6, 13, 3);
    ctx.fill();

    ctx.strokeStyle = fill('#2b2136');
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(14, -2 - bob);
    ctx.quadraticCurveTo(23, -8 + Math.sin(time * 8) * 3, 25, 0);
    ctx.stroke();

    const bodyGrad = ctx.createRadialGradient(-2, -6 - bob, 2, 1, -2 - bob, 18);
    bodyGrad.addColorStop(0, fill('#4c3d61'));
    bodyGrad.addColorStop(0.55, fill('#231b30'));
    bodyGrad.addColorStop(1, fill('#120d1a'));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(1, -2 - bob, 17, 10.5, -0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fill('#796794');
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.roundRect(i * 4, -10.5 - bob, 2.6, 3.4, 1);
      ctx.fill();
    }

    const open = state === 'windup' || state === 'attack' ? 1.32 : 1;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const px = -14 + Math.cos(a) * 5.2 * open;
      const py = -3 - bob + Math.sin(a) * 5.5 * open;
      ctx.fillStyle = fill('#881337');
      ctx.beginPath();
      ctx.ellipse(px, py, 4.7, 3.3, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.arc(px, py, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#140309';
    ctx.beginPath();
    ctx.arc(-14, -3 - bob, 3.8 * open, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'demobat') {
    const flap = Math.sin(time * 16 + walkPhase) * 9;
    const hover = Math.sin(time * 6) * 5 - 11;
    for (const side of [-1, 1]) {
      const wGrad = ctx.createLinearGradient(0, hover, side * 24, hover + flap);
      wGrad.addColorStop(0, fill('#3d1630'));
      wGrad.addColorStop(1, fill('#1c0b18'));
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.moveTo(0, hover - 2);
      ctx.quadraticCurveTo(side * 12, hover - 14 + flap, side * 25, hover - 7 + flap);
      ctx.quadraticCurveTo(side * 20, hover + 5 + flap * 0.5, side * 12, hover + 8 + flap * 0.3);
      ctx.quadraticCurveTo(side * 6, hover + 4, 0, hover + 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = fill('#8a2b57');
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(side * 2, hover);
      ctx.lineTo(side * 22, hover - 6 + flap);
      ctx.moveTo(side * 2, hover + 2);
      ctx.lineTo(side * 15, hover + 6 + flap * 0.4);
      ctx.stroke();
    }
    ctx.strokeStyle = fill('#581c3a');
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, hover + 6);
    ctx.bezierCurveTo(10, hover + 13, -8, hover + 18, 4, hover + 24);
    ctx.stroke();

    ctx.fillStyle = fill('#471936');
    ctx.beginPath();
    ctx.ellipse(0, hover, 7.2, 9.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fill('#e11d48');
    ctx.beginPath();
    ctx.arc(0, hover - 2, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(-2.5, hover - 3, 1.5, 2);
    ctx.fillRect(1, hover - 3, 1.5, 2);
  } else if (kind === 'thrall') {
    const lev = Math.sin(time * 4.5) * 4.5 - 5;
    ctx.strokeStyle = 'rgba(190, 18, 60, 0.58)';
    ctx.lineWidth = 1.8;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(dx, 14);
      ctx.quadraticCurveTo(dx + Math.sin(time * 5 + dx) * 5, 4, dx * 0.6, -4 + lev);
      ctx.stroke();
    }
    ctx.fillStyle = fill('#0d0914');
    ctx.beginPath();
    ctx.roundRect(-10, -18 + lev, 20, 26, 5);
    ctx.fill();
    ctx.fillStyle = fill('#31213d');
    ctx.beginPath();
    ctx.roundRect(-8, -16 + lev, 16, 20, 4);
    ctx.fill();
    ctx.fillStyle = fill('#22172b');
    ctx.beginPath();
    ctx.roundRect(-16, -13 + lev, 6, 13, 3);
    ctx.roundRect(10, -13 + lev, 6, 13, 3);
    ctx.fill();

    const headGrad = ctx.createRadialGradient(-2, -26 + lev, 1, 0, -24 + lev, 9);
    headGrad.addColorStop(0, fill('#d4c2d1'));
    headGrad.addColorStop(1, fill('#7a6578'));
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(0, -24 + lev, 7.6, 8.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe4e6';
    ctx.fillRect(-4.5, -25 + lev, 3.2, 2.5);
    ctx.fillRect(1.3, -25 + lev, 3.2, 2.5);

    ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -12 + lev, 18 + Math.sin(time * 6) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'mind_vine') {
    const pulse = 1 + Math.sin(time * 5) * 0.08;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = fill('#210b15');
    ctx.beginPath();
    ctx.ellipse(0, 2, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + Math.sin(time * 2.2 + i) * 0.22;
      const sway = Math.sin(time * 4 + i * 1.4) * 5;
      ctx.strokeStyle = fill(i % 2 === 0 ? '#8a1f33' : '#581326');
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 5);
      ctx.quadraticCurveTo(
        Math.cos(a) * 15 + sway * 0.4,
        Math.sin(a) * 13,
        Math.cos(a) * 24 + sway,
        Math.sin(a) * 20
      );
      ctx.stroke();
    }
    const sacGrad = ctx.createRadialGradient(-2, -3, 1, 0, -1, 11);
    sacGrad.addColorStop(0, '#fff1f2');
    sacGrad.addColorStop(0.45, fill('#fb7185'));
    sacGrad.addColorStop(1, fill('#881337'));
    ctx.fillStyle = sacGrad;
    ctx.beginPath();
    ctx.arc(0, -1, 10.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'demogorgon' || kind === 'alpha_demogorgon') {
    const scale = kind === 'alpha_demogorgon' ? 1.4 : 1.08;
    ctx.scale(scale, scale);
    const leg = Math.sin(walkPhase) * 5;
    const bloom = state === 'windup' || state === 'attack' ? 1.28 : 1;

    ctx.fillStyle = fill('#1d1624');
    ctx.beginPath();
    ctx.roundRect(-10 + leg * 0.4, 0 - bob, 6.5, 16, 3);
    ctx.roundRect(3.5 - leg * 0.4, 0 - bob, 6.5, 16, 3);
    ctx.fill();

    const tGrad = ctx.createRadialGradient(-3, -12 - bob, 2, 0, -9 - bob, 14);
    tGrad.addColorStop(0, fill('#564466'));
    tGrad.addColorStop(0.6, fill('#2b2133'));
    tGrad.addColorStop(1, fill('#16101c'));
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.ellipse(0, -9 - bob, 12.2, 13.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fill('#655178');
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.roundRect(-8 + r * 0.6, -15 + r * 4.5 - bob, 16 - r * 1.2, 2.4, 1.2);
      ctx.fill();
    }

    ctx.strokeStyle = fill('#2b2036');
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -15 - bob);
    ctx.quadraticCurveTo(-18, -7 - bob, -15, 5 - bob);
    ctx.moveTo(10, -15 - bob);
    ctx.quadraticCurveTo(18, -7 - bob, 15, 5 - bob);
    ctx.stroke();

    ctx.fillStyle = '#f1f5f9';
    for (const cx of [-17, -15, -13, 13, 15, 17]) {
      ctx.fillRect(cx, 4 - bob, 1.4, 4.5);
    }

    const headY = -26 - bob;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * 10.5 * bloom;
      const py = headY + Math.sin(a) * 10.5 * bloom;
      ctx.fillStyle = fill('#3b283b');
      ctx.beginPath();
      ctx.ellipse(px, py, 7.8, 5.4, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fill('#a8123c');
      ctx.beginPath();
      ctx.ellipse(px * 0.9, headY + Math.sin(a) * 9.5 * bloom, 5.8, 3.6, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff1f2';
      ctx.beginPath();
      ctx.ellipse(px * 0.8, headY + Math.sin(a) * 8.4 * bloom, 3, 1.3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#140308';
    ctx.beginPath();
    ctx.arc(0, headY, 6.2 * bloom, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2, 2]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (kind === 'alpha_demogorgon') {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -10 - bob, 28 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (kind === 'vecna') {
    const hover = Math.sin(time * 2.5) * 3.5;

    ctx.save();
    ctx.translate(0, -16 + hover);
    const auraGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, 46);
    auraGrad.addColorStop(0, 'rgba(225, 29, 72, 0.34)');
    auraGrad.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = bossPhase >= 2 ? 'rgba(244, 63, 94, 0.88)' : 'rgba(190, 18, 60, 0.58)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();
    for (let h = 0; h < 12; h++) {
      const ha = (h / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ha) * 32, Math.sin(ha) * 32);
      ctx.lineTo(Math.cos(ha) * 37, Math.sin(ha) * 37);
      ctx.stroke();
    }
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(time * 0.8) * 28, Math.sin(time * 0.8) * 28);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(-time * 2.1) * 20, Math.sin(-time * 2.1) * 20);
    ctx.stroke();
    ctx.restore();

    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const sway = Math.sin(time * 3.8 + i * 1.1) * 9;
      ctx.strokeStyle = fill(Math.abs(i) === 1 ? '#881337' : '#4c0f22');
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(i * 4.5, -16 + hover);
      ctx.bezierCurveTo(i * 14, -30 + sway, i * 24, -18 - sway * 0.6, i * 28, -2 + sway);
      ctx.stroke();
    }

    ctx.fillStyle = fill('#1d101b');
    ctx.beginPath();
    ctx.roundRect(-11, 2 + hover, 8, 17, 3);
    ctx.roundRect(3, 2 + hover, 8, 17, 3);
    ctx.fill();

    const vTorso = ctx.createLinearGradient(-15, -22 + hover, 15, 4 + hover);
    vTorso.addColorStop(0, fill('#523249'));
    vTorso.addColorStop(1, fill('#24121f'));
    ctx.fillStyle = vTorso;
    ctx.beginPath();
    ctx.roundRect(-15, -23 + hover, 30, 27, 7);
    ctx.fill();
    ctx.strokeStyle = fill('#9f1239');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-11, -20 + hover);
    ctx.quadraticCurveTo(-4, -10 + hover, -10, 2 + hover);
    ctx.moveTo(11, -20 + hover);
    ctx.quadraticCurveTo(4, -10 + hover, 10, 2 + hover);
    ctx.moveTo(-12, -12 + hover);
    ctx.lineTo(12, -12 + hover);
    ctx.stroke();

    ctx.fillStyle = fill('#4c1d2e');
    ctx.beginPath();
    ctx.roundRect(-24, -19 + hover, 10, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    for (let cl = 0; cl < 4; cl++) {
      ctx.beginPath();
      ctx.roundRect(-25 + cl * 2.8, 3 + hover, 2, 7 + (cl % 2) * 2, 1);
      ctx.fill();
    }

    ctx.fillStyle = fill('#2e1926');
    ctx.beginPath();
    ctx.roundRect(14, -19 + hover, 8, 20, 4);
    ctx.fill();

    ctx.fillStyle = fill('#5c4154');
    ctx.beginPath();
    ctx.ellipse(0, -31 + hover, 10.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = fill('#881337');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -40 + hover);
    ctx.lineTo(-4, -22 + hover);
    ctx.moveTo(6, -40 + hover);
    ctx.lineTo(4, -22 + hover);
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-6, -32 + hover, 4, 2.8);
    ctx.fillRect(2, -32 + hover, 4, 2.8);
  } else if (kind === 'mist_hound') {
    const leg = Math.sin(walkPhase * 1.2) * 5.5;
    // Spectral mist trail behind hound
    const mistGrad = ctx.createRadialGradient(8, -2 - bob, 2, 8, -2 - bob, 22);
    mistGrad.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
    mistGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.arc(8, -2 - bob, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fill('#0c1e2e');
    ctx.beginPath();
    ctx.roundRect(5 - leg * 0.6, 2 - bob, 6.5, 13, 3);
    ctx.roundRect(-11 + leg * 0.6, 2 - bob, 6, 13, 3);
    ctx.fill();

    const bodyGrad = ctx.createRadialGradient(-2, -6 - bob, 2, 1, -2 - bob, 19);
    bodyGrad.addColorStop(0, fill('#38bdf8'));
    bodyGrad.addColorStop(0.5, fill('#164e63'));
    bodyGrad.addColorStop(1, fill('#082032'));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -3 - bob, 17, 10, -0.06, 0, Math.PI * 2);
    ctx.fill();

    // Glowing cyan eyes & jagged snout
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(-11, -5 - bob, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(-17, -2 - bob, 5, 2.4);
  } else if (kind === 'bunker_sentry') {
    // 1985 armored steel bunker turret drone with laser eye
    const hover = Math.sin(time * 5) * 2.2;
    ctx.fillStyle = fill('#1e293b');
    ctx.beginPath();
    ctx.roundRect(-14, -18 + hover, 28, 28, 6);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Yellow-black hazard stripe band
    ctx.fillStyle = fill('#eab308');
    ctx.fillRect(-12, 2 + hover, 24, 4);
    ctx.fillStyle = '#0f172a';
    for (let sx = -10; sx <= 8; sx += 6) {
      ctx.fillRect(sx, 2 + hover, 3, 4);
    }

    // Scanning crimson laser optic
    const eyeX = Math.sin(time * 3.5) * 4;
    const eyeGlow = ctx.createRadialGradient(eyeX, -6 + hover, 1, eyeX, -6 + hover, 10);
    eyeGlow.addColorStop(0, 'rgba(239, 68, 68, 0.95)');
    eyeGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = eyeGlow;
    ctx.beginPath();
    ctx.arc(eyeX, -6 + hover, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fee2e2';
    ctx.beginPath();
    ctx.arc(eyeX, -6 + hover, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'spore_spider') {
    // 8 articulated arachnid legs
    ctx.strokeStyle = fill('#3b0764');
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    for (let side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const legWave = Math.sin(walkPhase * 1.4 + i * 1.2) * 3.5;
        const startY = -6 + i * 4;
        ctx.beginPath();
        ctx.moveTo(side * 7, startY - bob * 0.5);
        ctx.lineTo(side * 17, startY - 6 + legWave);
        ctx.lineTo(side * 22, startY + 5 + legWave);
        ctx.stroke();
      }
    }
    // Pulsing toxic violet spore abdomen
    const abdGrad = ctx.createRadialGradient(0, -10 - bob, 2, 0, -6 - bob, 14);
    abdGrad.addColorStop(0, fill('#e879f9'));
    abdGrad.addColorStop(0.55, fill('#7e22ce'));
    abdGrad.addColorStop(1, fill('#2e1065'));
    ctx.fillStyle = abdGrad;
    ctx.beginPath();
    ctx.ellipse(0, -7 - bob, 11.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // 4 glowing spider eyes
    ctx.fillStyle = '#f0abfc';
    for (const ex of [-5, -2, 2, 5]) {
      ctx.beginPath();
      ctx.arc(ex, 2 - bob, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'crimson_demogorgon') {
    const scale = 1.32;
    ctx.scale(scale, scale);
    const leg = Math.sin(walkPhase) * 5;
    const bloom = state === 'windup' || state === 'attack' ? 1.32 : 1.04;

    ctx.fillStyle = fill('#3b0a16');
    ctx.beginPath();
    ctx.roundRect(-10 + leg * 0.4, 0 - bob, 7, 16, 3);
    ctx.roundRect(3 - leg * 0.4, 0 - bob, 7, 16, 3);
    ctx.fill();

    const tGrad = ctx.createRadialGradient(-2, -12 - bob, 2, 0, -9 - bob, 15);
    tGrad.addColorStop(0, fill('#ef4444'));
    tGrad.addColorStop(0.55, fill('#991b1b'));
    tGrad.addColorStop(1, fill('#3b0a12'));
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.ellipse(0, -9 - bob, 13, 13.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Molten orange chest plates
    ctx.fillStyle = fill('#fb923c');
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.roundRect(-8 + r * 0.7, -15 + r * 4.5 - bob, 16 - r * 1.4, 2.2, 1);
      ctx.fill();
    }

    // 6-petal molten crimson flower head
    const headY = -26 - bob;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * 11 * bloom;
      const py = headY + Math.sin(a) * 11 * bloom;
      ctx.fillStyle = fill('#7f1d1d');
      ctx.beginPath();
      ctx.ellipse(px, py, 8, 5.2, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fill('#f97316');
      ctx.beginPath();
      ctx.ellipse(px * 0.85, headY + Math.sin(a) * 9.2 * bloom, 5.2, 3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#140308';
    ctx.beginPath();
    ctx.arc(0, headY, 6.2 * bloom, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = bossPhase >= 2 ? 'rgba(251, 146, 60, 0.9)' : 'rgba(239, 68, 68, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -10 - bob, 27 + Math.sin(time * 7) * 3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'henry_echo') {
    const hover = Math.sin(time * 3.4) * 4 - 4;
    // Inverted clock halo & shattered psychic rose shards
    ctx.strokeStyle = bossPhase >= 2 ? 'rgba(251, 113, 133, 0.9)' : 'rgba(192, 38, 211, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -14 + hover, 30 + Math.sin(time * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();

    // Floating psychic cloak silhouette
    const hTorso = ctx.createLinearGradient(-13, -20 + hover, 13, 10 + hover);
    hTorso.addColorStop(0, fill('#581c87'));
    hTorso.addColorStop(0.5, fill('#3b0764'));
    hTorso.addColorStop(1, fill('#1c0826'));
    ctx.fillStyle = hTorso;
    ctx.beginPath();
    ctx.roundRect(-13, -20 + hover, 26, 28, 6);
    ctx.fill();

    // Crimson psychic veins & glowing hands
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, -15 + hover);
    ctx.lineTo(0, -6 + hover);
    ctx.lineTo(9, -15 + hover);
    ctx.stroke();

    // Pale psychic head with incandescent eyes
    ctx.fillStyle = fill('#e9d5ff');
    ctx.beginPath();
    ctx.ellipse(0, -29 + hover, 9.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(-5.2, -30 + hover, 3.6, 2.6);
    ctx.fillRect(1.6, -30 + hover, 3.6, 2.6);
  }

  drawEnemyIdentity(ctx, kind, state, time, bob, hitFlash);

  if (flash && state === 'windup') {
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, shadowRx + 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* 4. HD TEXTURED 48x48 MULTI-VARIANT BIOME TILES                             */
/* -------------------------------------------------------------------------- */
export function getBiomeTileCanvas(
  biome: string,
  tile: TileType,
  variant = 0,
  isFrontWall = true
): HTMLCanvasElement {
  const v = ((variant % 4) + 4) % 4;
  const key = `${biome}_${tile}_${v}_${isFrontWall ? 1 : 0}`;
  if (TILE_CACHE.has(key)) return TILE_CACHE.get(key)!;

  const palette = BIOME_PALETTES[biome as MapId] || BIOME_PALETTES.hawkins;
  const size = 48;
  const c = createOffscreenCanvas(size, size);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const addSubtleSpeckle = (density: number, lightCol: string, darkCol: string, seed: number) => {
    for (let i = 0; i < density; i++) {
      const gx = hash2d(i, v, seed) * size;
      const gy = hash2d(i + 37, v, seed + 11) * size;
      ctx.fillStyle = i % 2 === 0 ? lightCol : darkCol;
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  };

  if (tile === 0) {
    // Rain-slicked 1986 wet asphalt base (seamless world texture overlays cleanly in bakeMapTerrain)
    if (drawHdTexturePatch(ctx, 'wetAsphalt', size, v, 0.3)) {
      ctx.fillStyle = 'rgba(18, 25, 42, 0.32)';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = '#252d3f';
      ctx.fillRect(0, 0, size, size);
      addSubtleSpeckle(42, '#343e57', '#1a2030', 101);
    }
  } else if (tile === 1) {
    // 2.5D Textured Architectural Roof vs Biome-Distinct Detailed Front Facade
    if (!isFrontWall) {
      if (drawHdTexturePatch(ctx, 'vintageRoof', size, v, 0.36)) {
        ctx.fillStyle = palette.wallTop;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(0, 0, size, size);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = palette.wallTop;
        ctx.fillRect(0, 0, size, size);
        addSubtleSpeckle(28, 'rgba(255,255,255,0.08)', 'rgba(0,0,0,0.18)', 201);
      }

      // Subtle architectural roof membrane seams
      ctx.strokeStyle = 'rgba(8, 6, 14, 0.36)';
      ctx.lineWidth = 1;
      for (let y = 16; y < size; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }

      if (v === 1 && biome === 'creel_house') {
        // Victorian slate dormer skylight
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(15, 15, 20, 16);
        ctx.fillStyle = '#4c2335';
        ctx.fillRect(14, 13, 20, 16);
        ctx.fillStyle = '#9f1239';
        ctx.fillRect(18, 17, 12, 8);
      }
    } else {
      // Front-facing biome-specific architectural facade with real masonry texture
      if (drawHdTexturePatch(ctx, 'vintageRoof', size, v, 0.34)) {
        ctx.fillStyle = palette.wallFacade;
        ctx.globalAlpha = 0.62;
        ctx.fillRect(0, 0, size, size);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = palette.wallFacade;
        ctx.fillRect(0, 0, size, size);
      }

      // Roof overhang cap + 3D stone cornice bevel & cast drop shadow
      const capGrad = ctx.createLinearGradient(0, 0, 0, 12);
      capGrad.addColorStop(0, palette.wallTopHi);
      capGrad.addColorStop(1, palette.wallTop);
      ctx.fillStyle = capGrad;
      ctx.fillRect(0, 0, size, 11);

      ctx.fillStyle = palette.wallParapet;
      ctx.fillRect(0, 10, size, 3);
      const corniceSh = ctx.createLinearGradient(0, 13, 0, 19);
      corniceSh.addColorStop(0, 'rgba(6, 5, 12, 0.72)');
      corniceSh.addColorStop(1, 'rgba(6, 5, 12, 0)');
      ctx.fillStyle = corniceSh;
      ctx.fillRect(0, 13, size, 6);

      // Subtle brickwork courses
      ctx.strokeStyle = 'rgba(10, 8, 16, 0.28)';
      ctx.lineWidth = 1;
      for (let ry = 20; ry < 44; ry += 6) {
        ctx.beginPath();
        ctx.moveTo(0, ry);
        ctx.lineTo(size, ry);
        ctx.stroke();
      }

      // Stone baseboard plinth
      const baseGrad = ctx.createLinearGradient(0, 42, 0, 48);
      baseGrad.addColorStop(0, '#2a273b');
      baseGrad.addColorStop(1, '#12101c');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 42, size, 6);

      if (biome === 'school' && (v === 1 || v === 3)) {
        // Realistic 1986 High School metallic hallway lockers with louvers & sheen
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(4, 15, 40, 29);
        for (let lx = 6; lx < 42; lx += 12) {
          const lGrad = ctx.createLinearGradient(lx, 17, lx + 10, 42);
          lGrad.addColorStop(0, '#4f6d8c');
          lGrad.addColorStop(0.5, '#354f6b');
          lGrad.addColorStop(1, '#203347');
          ctx.fillStyle = lGrad;
          ctx.fillRect(lx, 17, 10, 25);
          ctx.fillStyle = '#0f1d2e';
          ctx.fillRect(lx + 2, 20, 6, 1.5);
          ctx.fillRect(lx + 2, 23, 6, 1.5);
          ctx.fillRect(lx + 2, 26, 6, 1.5);
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(lx + 8, 31, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (biome === 'lab' || biome === 'russian_bunker') {
        // Brushed Hawkins Lab / Russian Bunker steel plating + recessed viewport
        const stGrad = ctx.createLinearGradient(0, 14, 0, 42);
        stGrad.addColorStop(0, biome === 'russian_bunker' ? '#495a6e' : '#516a82');
        stGrad.addColorStop(0.5, biome === 'russian_bunker' ? '#324154' : '#3b5066');
        stGrad.addColorStop(1, '#202d3d');
        ctx.fillStyle = stGrad;
        ctx.fillRect(0, 14, size, 28);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(2, 16, 20, 22);
        ctx.strokeRect(26, 16, 20, 22);
        // Hazard baseboard stripe
        for (let hx = 0; hx < size; hx += 8) {
          ctx.fillStyle =
            (hx / 8) % 2 === 0 ? (biome === 'russian_bunker' ? '#dc2626' : '#d9a406') : '#18181b';
          ctx.fillRect(hx, 40, 8, 4);
        }
        if (v === 0 || v === 2) {
          ctx.fillStyle = '#0b121c';
          ctx.beginPath();
          ctx.roundRect(7, 19, 34, 15, 2.5);
          ctx.fill();
          const glGrad = ctx.createLinearGradient(9, 21, 39, 32);
          glGrad.addColorStop(0, biome === 'russian_bunker' ? '#fecaca' : '#bae6fd');
          glGrad.addColorStop(0.45, biome === 'russian_bunker' ? '#ef4444' : '#0ea5e9');
          glGrad.addColorStop(1, biome === 'russian_bunker' ? '#7f1d1d' : '#0c4a6e');
          ctx.fillStyle = glGrad;
          ctx.beginPath();
          ctx.roundRect(9, 21, 30, 11, 1.5);
          ctx.fill();
        }
      } else if (biome === 'creel_house' || biome === 'creel_attic') {
        // Victorian mahogany wainscoting + gothic glowing crimson window
        ctx.fillStyle = '#331721';
        ctx.fillRect(0, 31, size, 12);
        ctx.fillStyle = '#733b4e';
        ctx.fillRect(0, 30, size, 2);
        if (v === 0 || v === 2) {
          ctx.fillStyle = '#14080d';
          ctx.beginPath();
          ctx.roundRect(10, 16, 28, 24, [10, 10, 1, 1]);
          ctx.fill();
          const winGrad = ctx.createRadialGradient(24, 26, 2, 24, 28, 16);
          winGrad.addColorStop(0, palette.windowCore);
          winGrad.addColorStop(0.65, palette.windowGlow);
          winGrad.addColorStop(1, '#4c0d1f');
          ctx.fillStyle = winGrad;
          ctx.beginPath();
          ctx.roundRect(12, 18, 24, 20, [8, 8, 0, 0]);
          ctx.fill();
          ctx.fillStyle = '#1f0d14';
          ctx.fillRect(23, 18, 2, 20);
          ctx.fillRect(12, 28, 24, 2);
        } else {
          ctx.strokeStyle = '#be123c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(22, 16);
          ctx.lineTo(25, 24);
          ctx.lineTo(20, 31);
          ctx.lineTo(23, 38);
          ctx.stroke();
        }
      } else if (biome === 'cemetery') {
        // Mossy cemetery perimeter wall + wrought iron spear fence
        ctx.fillStyle = 'rgba(34, 74, 58, 0.55)';
        if (v % 2 === 0) {
          ctx.beginPath();
          ctx.ellipse(12, 37, 8, 4, 0, 0, Math.PI * 2);
          ctx.ellipse(34, 22, 6, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#0f121e';
        for (let ix = 4; ix < size; ix += 8) {
          ctx.fillRect(ix, 2, 2, 11);
        }
        ctx.fillRect(0, 6, size, 2);
      } else if (v === 0 || v === 2) {
        // Warm illuminated 1986 Main-Street storefront window with interior depth & glass reflection
        ctx.fillStyle = '#0d0c16';
        ctx.beginPath();
        ctx.roundRect(7, 17, 34, 23, 2);
        ctx.fill();

        const wGrad = ctx.createRadialGradient(24, 26, 2, 24, 28, 19);
        wGrad.addColorStop(0, palette.windowCore);
        wGrad.addColorStop(0.6, palette.windowGlow);
        wGrad.addColorStop(1, '#3b2416');
        ctx.fillStyle = wGrad;
        ctx.fillRect(9, 19, 30, 19);

        // Interior display silhouette & diagonal glass glare
        ctx.fillStyle = 'rgba(15, 12, 24, 0.36)';
        ctx.fillRect(10, 32, 28, 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.beginPath();
        ctx.moveTo(10, 19);
        ctx.lineTo(18, 19);
        ctx.lineTo(10, 31);
        ctx.closePath();
        ctx.fill();

        // Dark wood mullions & sculpted stone sill
        ctx.fillStyle = '#1b1829';
        ctx.fillRect(23, 19, 2, 19);
        ctx.fillRect(9, 28, 30, 2);
        const sillGrad = ctx.createLinearGradient(0, 38, 0, 42);
        sillGrad.addColorStop(0, '#9a94b3');
        sillGrad.addColorStop(1, '#4b4661');
        ctx.fillStyle = sillGrad;
        ctx.fillRect(6, 38, 36, 4);
      }
    }
  } else if (tile === 2) {
    // Rich damp midnight forest floor / grass using real HD forest texture
    if (drawHdTexturePatch(ctx, 'darkForest', size, v, 0.3)) {
      ctx.fillStyle = biome === 'cemetery' ? 'rgba(24, 48, 56, 0.42)' : 'rgba(10, 26, 20, 0.28)';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = biome === 'cemetery' ? '#1e3538' : '#1b382c';
      ctx.fillRect(0, 0, size, size);
      addSubtleSpeckle(40, '#2e5946', '#10211a', 301);
    }
    if (v === 3 && biome === 'forest') {
      ctx.fillStyle = 'rgba(180, 83, 9, 0.65)';
      ctx.beginPath();
      ctx.ellipse(18, 22, 3, 1.5, 0.5, 0, Math.PI * 2);
      ctx.ellipse(34, 34, 2.8, 1.4, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tile === 3) {
    // Realistic layered organic Mirkwood pine tree over real HD forest floor
    if (!drawHdTexturePatch(ctx, 'darkForest', size, v, 0.3)) {
      ctx.fillStyle = biome === 'cemetery' ? '#1c2f32' : '#162b21';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = 'rgba(8, 18, 14, 0.36)';
      ctx.fillRect(0, 0, size, size);
    }

    // Soft elliptical directional canopy shadow
    const sh = ctx.createRadialGradient(25, 38, 3, 25, 38, 22);
    sh.addColorStop(0, 'rgba(3, 8, 6, 0.78)');
    sh.addColorStop(0.7, 'rgba(3, 8, 6, 0.38)');
    sh.addColorStop(1, 'rgba(3, 8, 6, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(25, 38, 21, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Textured bark trunk with side highlight
    const trunkGrad = ctx.createLinearGradient(19, 28, 29, 44);
    trunkGrad.addColorStop(0, '#6b422a');
    trunkGrad.addColorStop(0.55, '#422516');
    trunkGrad.addColorStop(1, '#21120a');
    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.roundRect(19.5, 28, 9, 15, 2.5);
    ctx.fill();

    // Multi-layered organic scalloped pine canopy (4 overlapping evergreen tiers)
    const ox = v % 2 === 0 ? 0.5 : -0.5;
    const drawCanopyTier = (cy: number, rx: number, ry: number, cLight: string, cDark: string) => {
      const grad = ctx.createRadialGradient(21 + ox, cy - ry * 0.4, 2, 24 + ox, cy, rx);
      grad.addColorStop(0, cLight);
      grad.addColorStop(0.65, cDark);
      grad.addColorStop(1, '#091a13');
      ctx.fillStyle = grad;
      ctx.beginPath();
      const lobes = 9;
      for (let i = 0; i <= lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const jitter = i % 2 === 0 ? 1.08 : 0.84;
        const px = 24 + ox + Math.cos(a) * rx * jitter;
        const py = cy + Math.sin(a) * ry * jitter;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };

    const isCem = biome === 'cemetery';
    drawCanopyTier(28, 20, 11.5, isCem ? '#234a45' : '#1b4d38', isCem ? '#122926' : '#0f2b1f');
    drawCanopyTier(21, 16.5, 9.5, isCem ? '#2f615a' : '#246348', isCem ? '#183632' : '#143b2a');
    drawCanopyTier(14, 12.5, 7.5, isCem ? '#3d7d74' : '#31805d', isCem ? '#1e4540' : '#1b4d37');
    drawCanopyTier(8, 7.5, 5, isCem ? '#6ba89e' : '#52ab83', isCem ? '#2d5c55' : '#26664a');
  } else if (tile === 4) {
    // Aged 1986 dark walnut hardwood planks using real HD interior wood texture
    if (drawHdTexturePatch(ctx, 'interiorFloor', size, v, 0.34)) {
      ctx.fillStyle = 'rgba(20, 10, 6, 0.16)';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = '#472b1f';
      ctx.fillRect(0, 0, size, size);
      for (let row = 0; row < 4; row++) {
        ctx.fillStyle = row % 2 === 0 ? '#543324' : '#40261b';
        ctx.fillRect(0, row * 12, size, 10);
        ctx.fillStyle = '#24140d';
        ctx.fillRect(0, row * 12 + 10, size, 2);
      }
    }
  } else if (tile === 5) {
    // 1986 School / Hawkins Lab waxed slate linoleum with subtle stone texture & specular sheen
    if (drawHdTexturePatch(ctx, 'townCobble', size, v, 0.28)) {
      ctx.fillStyle = biome === 'lab' ? 'rgba(26, 48, 68, 0.68)' : 'rgba(34, 48, 72, 0.68)';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = biome === 'lab' ? '#2c3e52' : '#314056';
      ctx.fillRect(0, 0, size, size);
    }
    ctx.fillStyle = biome === 'lab' ? 'rgba(125, 211, 252, 0.11)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(0, 0, 24, 24);
    ctx.fillRect(24, 24, 24, 24);
    ctx.strokeStyle = 'rgba(12, 18, 28, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(0.6, 0.6, 23, 23);
    ctx.strokeRect(24.6, 0.6, 23, 23);
    ctx.strokeRect(0.6, 24.6, 23, 23);
    ctx.strokeRect(24.6, 24.6, 23, 23);
  } else if (tile === 6) {
    // Lover's Lake deep nocturnal water / NINA Isolation Tank with soft caustic ripples
    const wGrad = ctx.createLinearGradient(0, 0, size, size);
    if (biome === 'lab') {
      wGrad.addColorStop(0, '#0c4e66');
      wGrad.addColorStop(1, '#083345');
    } else {
      wGrad.addColorStop(0, '#0e2d4d');
      wGrad.addColorStop(1, '#081d33');
    }
    ctx.fillStyle = wGrad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = biome === 'lab' ? 'rgba(125, 211, 252, 0.36)' : 'rgba(96, 165, 250, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(4 + v * 3, 12);
    ctx.quadraticCurveTo(18 + v * 2, 8, 30 + v * 2, 13);
    ctx.moveTo(10, 32);
    ctx.quadraticCurveTo(24, 28 + v, 40 - v * 2, 33);
    ctx.stroke();

    if (biome === 'forest' && v === 2) {
      const rGlow = ctx.createRadialGradient(24, 24, 2, 24, 24, 16);
      rGlow.addColorStop(0, 'rgba(244, 63, 94, 0.35)');
      rGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = rGlow;
      ctx.fillRect(0, 0, size, size);
    }
  } else if (tile === 7) {
    // Upside Down / Underground organic creeping crust using real HD Upside Down texture
    const isUnderground = biome === 'underground';
    if (drawHdTexturePatch(ctx, 'upsideDown', size, v, 0.32)) {
      ctx.fillStyle = isUnderground ? 'rgba(26, 16, 36, 0.42)' : 'rgba(38, 6, 20, 0.32)';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = isUnderground ? '#251a28' : '#260f1d';
      ctx.fillRect(0, 0, size, size);
    }
    if (v === 1 || v === 3) {
      const sp = ctx.createRadialGradient(20 + v * 3, 18 + v * 3, 1, 20 + v * 3, 18 + v * 3, 8);
      sp.addColorStop(0, 'rgba(255, 228, 230, 0.72)');
      sp.addColorStop(0.4, 'rgba(244, 63, 94, 0.45)');
      sp.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = sp;
      ctx.beginPath();
      ctx.arc(20 + v * 3, 18 + v * 3, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tile === 8) {
    // Underground cavern rock / Upside Down pulsing hive monolith wall
    const isUnderground = biome === 'underground';
    if (drawHdTexturePatch(ctx, 'upsideDown', size, (v + 2) % 4, 0.3)) {
      ctx.fillStyle = isUnderground ? 'rgba(30, 18, 42, 0.56)' : 'rgba(64, 10, 32, 0.52)';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = isUnderground ? '#2f2233' : '#3d1227';
      ctx.fillRect(0, 0, size, size);
    }
    // Sculpted cliff bevel & bioluminescent crimson vein
    const rim = ctx.createLinearGradient(0, 0, 0, 10);
    rim.addColorStop(0, isUnderground ? 'rgba(139, 108, 158, 0.52)' : 'rgba(244, 63, 94, 0.48)');
    rim.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, size, 10);

    ctx.strokeStyle = '#09040a';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);

    const vein = ctx.createRadialGradient(24, 24, 1, 24, 24, 14);
    vein.addColorStop(0, 'rgba(253, 164, 175, 0.6)');
    vein.addColorStop(0.5, 'rgba(225, 29, 72, 0.35)');
    vein.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = vein;
    ctx.fillRect(6, 12, 36, 24);
  } else if (tile === 9) {
    // Creel House Victorian crimson velvet carpet with antique gold border
    const cGrad = ctx.createLinearGradient(0, 0, size, size);
    cGrad.addColorStop(0, '#6e1932');
    cGrad.addColorStop(0.5, '#591328');
    cGrad.addColorStop(1, '#470e1f');
    ctx.fillStyle = cGrad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(217, 154, 76, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(5, 5, size - 10, size - 10);
    ctx.strokeStyle = 'rgba(163, 46, 77, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(24, 12);
    ctx.lineTo(36, 24);
    ctx.lineTo(24, 36);
    ctx.lineTo(12, 24);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#d49a4c';
    ctx.beginPath();
    ctx.arc(24, 24, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tile === 10) {
    // Forest / Cemetery earthy gravel trail blending real forest floor & damp stone
    if (drawHdTexturePatch(ctx, 'darkForest', size, v, 0.32)) {
      ctx.fillStyle = 'rgba(92, 74, 58, 0.56)';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = '#40372f';
      ctx.fillRect(0, 0, size, size);
    }
    addSubtleSpeckle(30, 'rgba(168, 148, 128, 0.34)', 'rgba(28, 22, 18, 0.42)', 1001);
  } else {
    // Tile 11: Moonlit Hawkins town square flagstones OR Upside Down obsidian sanctum
    const isUpside = biome === 'upside_down';
    if (drawHdTexturePatch(ctx, isUpside ? 'upsideDown' : 'townCobble', size, v, 0.32)) {
      ctx.fillStyle = isUpside ? 'rgba(24, 6, 18, 0.42)' : 'rgba(22, 28, 46, 0.32)';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = isUpside ? '#24101e' : '#383f57';
      ctx.fillRect(0, 0, size, size);
    }
    if (isUpside && (v === 0 || v === 2)) {
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(22, 4);
      ctx.lineTo(22, 22);
      ctx.lineTo(42, 22);
      ctx.stroke();
    }
  }

  TILE_CACHE.set(key, c);
  return c;
}

/* -------------------------------------------------------------------------- */
/* 5. REALISTIC BAKED SCENERY PROPS (1980s CARS, LAMPS, BENCHES, GRAVESTONES) */
/* -------------------------------------------------------------------------- */
export function drawBakedSceneryProp(
  ctx: CanvasRenderingContext2D,
  kind:
    | 'retro_car'
    | 'streetlamp'
    | 'gravestone'
    | 'lab_pod'
    | 'creel_table'
    | 'vine_cluster'
    | 'school_desk'
    | 'hawkins_bench'
    | 'rift_crack'
    | 'arcade_cabinet'
    | 'library_shelf'
    | 'police_desk'
    | 'mall_counter',
  x: number,
  y: number,
  color = '#7f1d1d'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (kind === 'retro_car') {
    // Soft glowing warm halogen headlight beams spilled onto wet asphalt
    const beamGrad = ctx.createLinearGradient(36, 0, 96, 0);
    beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
    beamGrad.addColorStop(0.55, 'rgba(254, 240, 138, 0.1)');
    beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(35, -13);
    ctx.lineTo(96, -30);
    ctx.lineTo(96, 30);
    ctx.lineTo(35, 13);
    ctx.closePath();
    ctx.fill();

    // Subtle ruby taillight asphalt spill behind car
    const tailGrad = ctx.createRadialGradient(-40, 0, 2, -42, 0, 24);
    tailGrad.addColorStop(0, 'rgba(239, 68, 68, 0.28)');
    tailGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.ellipse(-42, 0, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft grounded drop shadow beneath chassis
    ctx.fillStyle = 'rgba(4, 4, 10, 0.66)';
    ctx.beginPath();
    ctx.roundRect(-41, -15, 84, 37, 10);
    ctx.fill();

    // Recessed rubber tires protruding subtly from wheel arches
    ctx.fillStyle = '#09090d';
    for (const [wx, wy] of [
      [-27, -20.5],
      [15, -20.5],
      [-27, 14.5],
      [15, 14.5],
    ]) {
      ctx.beginPath();
      ctx.roundRect(wx, wy, 13, 6, 2.5);
      ctx.fill();
    }

    // Sleek contoured 1980s sedan/coupe body with metallic paint gradient
    const bodyGrad = ctx.createLinearGradient(0, -18, 0, 18);
    bodyGrad.addColorStop(0, '#ffffff44');
    bodyGrad.addColorStop(0.22, color);
    bodyGrad.addColorStop(0.72, color);
    bodyGrad.addColorStop(1, '#090910');

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-39, -18, 78, 36, 9);
    ctx.fill();
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-39, -18, 78, 36, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(7, 7, 14, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Hood contour creases & specular paint highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(12, -10);
    ctx.lineTo(34, -9);
    ctx.moveTo(12, 10);
    ctx.lineTo(34, 9);
    ctx.stroke();

    // Brushed chrome front & rear bumpers
    const chrome = ctx.createLinearGradient(0, -15, 0, 15);
    chrome.addColorStop(0, '#f1f5f9');
    chrome.addColorStop(0.5, '#94a3b8');
    chrome.addColorStop(1, '#475569');
    ctx.fillStyle = chrome;
    ctx.beginPath();
    ctx.roundRect(-40.5, -14.5, 4.5, 29, 2);
    ctx.roundRect(36, -14.5, 4.5, 29, 2);
    ctx.fill();

    // Sloped tinted cabin glass (windshield + rear window) with sky reflection streak
    const glassGrad = ctx.createLinearGradient(-18, -13, 18, 13);
    glassGrad.addColorStop(0, '#1e3a5f');
    glassGrad.addColorStop(0.45, '#0f1c2e');
    glassGrad.addColorStop(1, '#0a121f');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.roundRect(-22, -13.5, 42, 27, 6);
    ctx.fill();

    // Specular sky reflection across windshield
    ctx.fillStyle = 'rgba(186, 230, 253, 0.26)';
    ctx.beginPath();
    ctx.moveTo(6, -12);
    ctx.lineTo(14, -12);
    ctx.lineTo(18, 8);
    ctx.lineTo(10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-19, -11);
    ctx.lineTo(-14, -11);
    ctx.lineTo(-16, 9);
    ctx.lineTo(-20, 9);
    ctx.closePath();
    ctx.fill();

    // Sculpted roof panel with metallic sheen
    const roofGrad = ctx.createLinearGradient(-8, -12, 8, 12);
    roofGrad.addColorStop(0, '#ffffff38');
    roofGrad.addColorStop(0.35, color);
    roofGrad.addColorStop(1, '#0f101a');
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-10, -12, 18, 24, 4);
    ctx.fill();
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.roundRect(-10, -12, 18, 24, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Side-view mirrors
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(10, -21, 5, 3.5, 1.2);
    ctx.roundRect(10, 17.5, 5, 3.5, 1.2);
    ctx.fill();

    // Glowing halogen headlights & ruby taillights
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.roundRect(35.5, -13, 3.8, 6.5, 1.4);
    ctx.roundRect(35.5, 6.5, 3.8, 6.5, 1.4);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(-39.5, -13, 3.6, 6.5, 1.4);
    ctx.roundRect(-39.5, 6.5, 3.6, 6.5, 1.4);
    ctx.fill();
  } else if (kind === 'streetlamp') {
    const sh = ctx.createRadialGradient(2, 4, 1, 2, 4, 14);
    sh.addColorStop(0, 'rgba(0,0,0,0.58)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(2, 4, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tapered cast-iron base & column
    const poleGrad = ctx.createLinearGradient(-4, 0, 4, 0);
    poleGrad.addColorStop(0, '#64748b');
    poleGrad.addColorStop(0.45, '#334155');
    poleGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = poleGrad;
    ctx.beginPath();
    ctx.roundRect(-5, -2, 10, 6, 2);
    ctx.roundRect(-2.6, -38, 5.2, 38, 2);
    ctx.fill();

    // Ornate top lantern housing & warm glowing bulb
    ctx.fillStyle = '#1e2433';
    ctx.beginPath();
    ctx.moveTo(-9, -37);
    ctx.lineTo(0, -44);
    ctx.lineTo(9, -37);
    ctx.closePath();
    ctx.fill();

    const lampGlow = ctx.createRadialGradient(0, -34, 1, 0, -34, 13);
    lampGlow.addColorStop(0, '#fef9c3');
    lampGlow.addColorStop(0.45, 'rgba(251, 191, 36, 0.72)');
    lampGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath();
    ctx.arc(0, -34, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.roundRect(-5.5, -37, 11, 5, 2);
    ctx.fill();
  } else if (kind === 'gravestone') {
    const sh = ctx.createRadialGradient(3, 8, 2, 3, 8, 16);
    sh.addColorStop(0, 'rgba(0,0,0,0.62)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(3, 8, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const stGrad = ctx.createLinearGradient(-12, -22, 12, 10);
    stGrad.addColorStop(0, '#748099');
    stGrad.addColorStop(0.55, '#4b5569');
    stGrad.addColorStop(1, '#262b38');
    ctx.fillStyle = stGrad;
    ctx.beginPath();
    ctx.roundRect(-11, -21, 22, 30, [11, 11, 2, 2]);
    ctx.fill();
    ctx.strokeStyle = '#0f131c';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Chiseled epitaph & moss base
    ctx.strokeStyle = 'rgba(15, 20, 30, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -9);
    ctx.lineTo(6, -9);
    ctx.moveTo(-4, -5);
    ctx.lineTo(4, -5);
    ctx.stroke();
    ctx.fillStyle = 'rgba(42, 92, 72, 0.78)';
    ctx.beginPath();
    ctx.ellipse(-5, 6, 6, 3, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'lab_pod') {
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath();
    ctx.roundRect(-20, -10, 44, 30, 6);
    ctx.fill();

    const podGrad = ctx.createLinearGradient(-20, -16, 20, 16);
    podGrad.addColorStop(0, '#475569');
    podGrad.addColorStop(0.5, '#273549');
    podGrad.addColorStop(1, '#111827');
    ctx.fillStyle = podGrad;
    ctx.beginPath();
    ctx.roundRect(-20, -16, 40, 32, 6);
    ctx.fill();
    ctx.strokeStyle = '#090c14';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const tankGrad = ctx.createLinearGradient(-14, -10, 14, 8);
    tankGrad.addColorStop(0, '#7dd3fc');
    tankGrad.addColorStop(0.35, '#0ea5e9');
    tankGrad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = tankGrad;
    ctx.beginPath();
    ctx.roundRect(-14, -11, 28, 19, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.roundRect(-11, -9, 6, 14, 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-13, 10.5, 6, 2.5);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(-4, 10.5, 6, 2.5);
  } else if (kind === 'creel_table') {
    ctx.fillStyle = 'rgba(0,0,0,0.54)';
    ctx.beginPath();
    ctx.roundRect(-21, -7, 46, 26, 6);
    ctx.fill();
    const wGrad = ctx.createLinearGradient(-22, -14, 22, 12);
    wGrad.addColorStop(0, '#7c422e');
    wGrad.addColorStop(0.5, '#4d2619');
    wGrad.addColorStop(1, '#26110a');
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.roundRect(-22, -14, 44, 26, 5);
    ctx.fill();
    ctx.strokeStyle = '#1a0b07';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Brass candelabrum with warm candle aura
    const aura = ctx.createRadialGradient(0, -12, 1, 0, -12, 16);
    aura.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
    aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -12, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-7, -4, 14, 3);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-6, -11, 2.4, 7);
    ctx.fillRect(3.6, -11, 2.4, 7);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(-4.8, -13, 1.8, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(4.8, -13, 1.8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'vine_cluster') {
    ctx.strokeStyle = '#5c142c';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, 6);
    ctx.quadraticCurveTo(-4, -2, 18, -5);
    ctx.moveTo(-14, -7);
    ctx.quadraticCurveTo(2, 1, 16, 6);
    ctx.stroke();
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-16, 5);
    ctx.quadraticCurveTo(-2, -1, 14, -4);
    ctx.stroke();
  } else if (kind === 'school_desk') {
    ctx.fillStyle = 'rgba(0,0,0,0.46)';
    ctx.beginPath();
    ctx.roundRect(-16, -7, 36, 23, 4);
    ctx.fill();
    const dGrad = ctx.createLinearGradient(-18, -12, 18, 10);
    dGrad.addColorStop(0, '#b07852');
    dGrad.addColorStop(1, '#784e33');
    ctx.fillStyle = dGrad;
    ctx.beginPath();
    ctx.roundRect(-18, -12, 36, 20, 3.5);
    ctx.fill();
    ctx.strokeStyle = '#1e2433';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Angled open notebook paper
    ctx.save();
    ctx.rotate(-0.08);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-7, -7, 12, 9);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-5, -5, 8, 1.4);
    ctx.fillRect(-5, -2, 7, 1.4);
    ctx.restore();
  } else if (kind === 'hawkins_bench') {
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath();
    ctx.roundRect(-21, -1, 44, 15, 4);
    ctx.fill();
    const slatGrad = ctx.createLinearGradient(-22, -10, 22, 6);
    slatGrad.addColorStop(0, '#855132');
    slatGrad.addColorStop(1, '#4f2e1b');
    ctx.fillStyle = slatGrad;
    ctx.beginPath();
    ctx.roundRect(-21, -9, 42, 5.5, 2);
    ctx.roundRect(-21, -2, 42, 5.5, 2);
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Cast-iron armrests & legs
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-20, -10, 4, 17, 1.5);
    ctx.roundRect(16, -10, 4, 17, 1.5);
    ctx.fill();
  } else if (kind === 'rift_crack') {
    const rGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    rGlow.addColorStop(0, 'rgba(244, 63, 94, 0.52)');
    rGlow.addColorStop(0.55, 'rgba(159, 18, 57, 0.25)');
    rGlow.addColorStop(1, 'rgba(159, 18, 57, 0)');
    ctx.fillStyle = rGlow;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#090307';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.lineTo(-6, -3);
    ctx.lineTo(5, 2);
    ctx.lineTo(18, -2);
    ctx.stroke();

    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (kind === 'arcade_cabinet') {
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    ctx.beginPath();
    ctx.roundRect(-16, -2, 34, 20, 4);
    ctx.fill();
    const cabGrad = ctx.createLinearGradient(-15, -24, 15, 14);
    cabGrad.addColorStop(0, '#312e81');
    cabGrad.addColorStop(1, '#111827');
    ctx.fillStyle = cabGrad;
    ctx.beginPath();
    ctx.roundRect(-15, -24, 30, 38, 4);
    ctx.fill();
    ctx.strokeStyle = '#090714';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Glowing 1986 neon marquee header
    ctx.fillStyle = color;
    ctx.fillRect(-12, -21, 24, 5);
    // Illuminated CRT screen
    const crt = ctx.createLinearGradient(-11, -13, 11, 2);
    crt.addColorStop(0, '#38bdf8');
    crt.addColorStop(0.5, color);
    crt.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = crt;
    ctx.beginPath();
    ctx.roundRect(-11, -13, 22, 14, 2);
    ctx.fill();
    // Control deck with joystick & red buttons
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-12, 3, 24, 7);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-6, 6.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(3, 6.5, 1.8, 0, Math.PI * 2);
    ctx.arc(8, 6.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'library_shelf') {
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath();
    ctx.roundRect(-24, -4, 50, 22, 4);
    ctx.fill();
    const wood = ctx.createLinearGradient(-24, -18, 24, 14);
    wood.addColorStop(0, '#6e452b');
    wood.addColorStop(1, '#3b2214');
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.roundRect(-24, -18, 48, 30, 3);
    ctx.fill();
    ctx.strokeStyle = '#1a0e08';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Colorful vintage hardcovers in 2 rows
    const bookColors = ['#b91c1c', '#1d4ed8', '#15803d', '#b45309', '#6d28d9', '#0f766e'];
    for (let row = 0; row < 2; row++) {
      const by = -14 + row * 12;
      ctx.fillStyle = '#1f120b';
      ctx.fillRect(-21, by, 42, 9);
      for (let b = 0; b < 8; b++) {
        ctx.fillStyle = bookColors[(b + row * 3) % bookColors.length];
        ctx.fillRect(-20 + b * 5, by + 1, 4, 7);
      }
    }
  } else if (kind === 'police_desk') {
    ctx.fillStyle = 'rgba(0,0,0,0.54)';
    ctx.beginPath();
    ctx.roundRect(-22, -6, 46, 26, 4);
    ctx.fill();
    const desk = ctx.createLinearGradient(-22, -13, 22, 13);
    desk.addColorStop(0, '#64748b');
    desk.addColorStop(1, '#334155');
    ctx.fillStyle = desk;
    ctx.beginPath();
    ctx.roundRect(-22, -13, 44, 24, 3);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Case folders & warm brass desk lamp
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-15, -8, 13, 9);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-13, -6, 9, 5);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(12, -5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'mall_counter') {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.roundRect(-26, -6, 54, 24, 4);
    ctx.fill();
    // Nautical Scoops Ahoy blue/white striped counter
    for (let sx = -26; sx < 26; sx += 8) {
      ctx.fillStyle = Math.floor((sx + 26) / 8) % 2 === 0 ? '#0284c7' : '#f1f5f9';
      ctx.fillRect(sx, -11, 8, 22);
    }
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-26, -11, 52, 22);
    // Pastel ice cream tubs along top glass
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(-18, -7, 10, 6);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-5, -7, 10, 6);
    ctx.fillStyle = '#6ee7b7';
    ctx.fillRect(8, -7, 10, 6);
  }

  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* 6. INTERACTABLE WORLD PROPS                                                */
/* -------------------------------------------------------------------------- */
export function drawInteractableProp(
  ctx: CanvasRenderingContext2D,
  spriteId: string,
  x: number,
  y: number,
  time: number,
  isCompleted: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  if (
    spriteId === 'robin' ||
    spriteId === 'eddie' ||
    spriteId === 'joyce' ||
    spriteId === 'hopper' ||
    spriteId === 'owens' ||
    spriteId === 'murray' ||
    spriteId === 'erica'
  ) {
    drawCharacterSprite(ctx, spriteId, 0, 0, 'down', Math.sin(time * 2) * 0.25, false, false);
    if (!isCompleted) {
      const bob = Math.sin(time * 4) * 3;
      ctx.fillStyle = 'rgba(9, 9, 16, 0.9)';
      ctx.beginPath();
      ctx.roundRect(-5, -48 + bob, 10, 19, 4);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(-2.5, -45.5 + bob, 5, 9.5, 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -32.5 + bob, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const sh = ctx.createRadialGradient(0, 12, 2, 0, 12, 18);
  sh.addColorStop(0, 'rgba(0,0,0,0.58)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(0, 12, 18, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (spriteId === 'grandfather_clock') {
    ctx.fillStyle = '#180c08';
    ctx.beginPath();
    ctx.roundRect(-16, -50, 32, 62, [7, 7, 2, 2]);
    ctx.fill();
    const clkGrad = ctx.createLinearGradient(-13, -47, 13, 9);
    clkGrad.addColorStop(0, '#693420');
    clkGrad.addColorStop(1, '#36190f');
    ctx.fillStyle = clkGrad;
    ctx.beginPath();
    ctx.roundRect(-13, -47, 26, 56, [5, 5, 1, 1]);
    ctx.fill();
    ctx.strokeStyle = '#8a482d';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-11, -44, 22, 50);
    ctx.fillStyle = '#1c0e08';
    ctx.fillRect(-8, -20, 16, 25);
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(0, -33, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isCompleted ? '#bae6fd' : '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, -33, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c0f0a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(0, -40);
    ctx.moveTo(0, -33);
    ctx.lineTo(5.5, -33);
    ctx.stroke();
    const swing = Math.sin(time * 3.5) * 5;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(swing, -2);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(swing, -1, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (spriteId === 'checkpoint') {
    const rGrad = ctx.createLinearGradient(-14, -12, 14, 10);
    rGrad.addColorStop(0, '#475569');
    rGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = rGrad;
    ctx.beginPath();
    ctx.roundRect(-14, -12, 28, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-10, -8, 10, 13, 2);
    ctx.fill();
    ctx.fillStyle = '#0c1f1a';
    ctx.fillRect(2, -7, 8, 6);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(3, -5, 6, 2);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(8, -28, 2, 16);
    const pulse = 0.6 + Math.sin(time * 5) * 0.4;
    const beacon = ctx.createRadialGradient(9, -29, 1, 9, -29, 9);
    beacon.addColorStop(0, `rgba(110, 231, 183, ${pulse})`);
    beacon.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = beacon;
    ctx.beginPath();
    ctx.arc(9, -29, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(9, -29, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (spriteId === 'chest') {
    const cGrad = ctx.createLinearGradient(-15, -11, 15, 11);
    cGrad.addColorStop(0, isCompleted ? '#4b5563' : '#a8652e');
    cGrad.addColorStop(1, isCompleted ? '#1f2937' : '#573114');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.roundRect(-15, -11, 30, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#140c08';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = isCompleted ? '#6b7280' : '#f59e0b';
    ctx.fillRect(-14, -2, 28, 3);
    ctx.beginPath();
    ctx.roundRect(-3.5, -5, 7, 8, 1.5);
    ctx.fill();
  } else if (spriteId === 'document') {
    const bob = Math.sin(time * 3.5) * 2;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-10, -11 + bob, 20, 23, 2.5);
    ctx.fill();
    ctx.fillStyle = isCompleted ? '#94a3b8' : '#fef3c7';
    ctx.fillRect(-8, -9 + bob, 16, 19);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-6, -6 + bob, 8, 2);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-6, -2 + bob, 12, 2);
    ctx.fillRect(-6, 2 + bob, 12, 2);
    ctx.fillRect(-6, 6 + bob, 8, 2);
  } else if (spriteId === 'terminal') {
    const tGrad = ctx.createLinearGradient(-15, -26, 15, 10);
    tGrad.addColorStop(0, '#525e73');
    tGrad.addColorStop(1, '#222836');
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.roundRect(-15, -26, 30, 36, 4);
    ctx.fill();
    ctx.strokeStyle = '#0b0f17';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = isCompleted ? '#064e3b' : '#3b0c16';
    ctx.beginPath();
    ctx.roundRect(-10, -21, 20, 14, 2);
    ctx.fill();
    ctx.strokeStyle = isCompleted ? '#10b981' : '#f43f5e';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = isCompleted ? '#6ee7b7' : '#fda4af';
    ctx.fillRect(-8, -19 + (Math.floor(time * 8) % 9), 16, 2);
    ctx.fillStyle = '#1f2633';
    ctx.fillRect(-11, -3, 22, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-9, -1, 18, 4);
  } else if (spriteId === 'anchor' || spriteId === 'clock_echo') {
    const bob = Math.sin(time * 4) * 3;
    const color = isCompleted ? '#38bdf8' : '#e11d48';
    const aGrad = ctx.createRadialGradient(0, -10 + bob, 2, 0, -10 + bob, 26);
    aGrad.addColorStop(0, `${color}88`);
    aGrad.addColorStop(1, `${color}00`);
    ctx.fillStyle = aGrad;
    ctx.beginPath();
    ctx.arc(0, -10 + bob, 26 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -10 + bob, 15 + Math.cos(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -29 + bob);
    ctx.lineTo(12, -10 + bob);
    ctx.lineTo(0, 9 + bob);
    ctx.lineTo(-12, -10 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(-2, -16 + bob, 4, 12);
  } else if (spriteId === 'christmas_wall') {
    // Iconic Byers living-room floral wallpaper board with blinking multicolored Christmas bulbs
    const wGrad = ctx.createLinearGradient(-26, -34, 26, 8);
    wGrad.addColorStop(0, '#d6b98c');
    wGrad.addColorStop(1, '#9c7c52');
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.roundRect(-26, -34, 52, 42, 4);
    ctx.fill();
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draped black wire across the wall
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, -24);
    ctx.quadraticCurveTo(0, -17, 22, -24);
    ctx.moveTo(-22, -10);
    ctx.quadraticCurveTo(0, -3, 22, -10);
    ctx.stroke();

    const bulbs = [
      { bx: -16, by: -21, c: '#ef4444' },
      { bx: -6, by: -19, c: '#3b82f6' },
      { bx: 6, by: -19, c: '#facc15' },
      { bx: 16, by: -21, c: '#22c55e' },
      { bx: -12, by: -7, c: '#ec4899' },
      { bx: 0, by: -5, c: '#f59e0b' },
      { bx: 12, by: -7, c: '#38bdf8' },
    ];
    for (let i = 0; i < bulbs.length; i++) {
      const b = bulbs[i];
      const lit = isCompleted || Math.sin(time * 5 + i * 1.3) > -0.15;
      if (lit) {
        const g = ctx.createRadialGradient(b.bx, b.by, 1, b.bx, b.by, 9);
        g.addColorStop(0, `${b.c}cc`);
        g.addColorStop(1, `${b.c}00`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.bx, b.by, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = lit ? b.c : '#374151';
      ctx.beginPath();
      ctx.arc(b.bx, b.by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function clearArtCaches(): void {
  TILE_CACHE.clear();
  PORTRAIT_CACHE.clear();
}

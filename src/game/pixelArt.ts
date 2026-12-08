import type { CharacterId, Direction, EnemyKind, MapId, TileType } from './types';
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
  CharacterId | 'robin' | 'eddie' | 'joyce' | 'hopper' | 'vecna' | 'owens',
  CharacterPalette
> = {
  eleven: {
    hair: '#432517',
    hairHi: '#6e402a',
    hairSh: '#26140c',
    skin: '#eec0a2',
    skinHi: '#fad9c2',
    skinSh: '#c78c6d',
    jacket: '#253b61',
    jacketHi: '#39578a',
    jacketSh: '#14223b',
    shirt: '#d46a84',
    pants: '#1e2838',
    pantsSh: '#111824',
    accent: '#e11d48',
    eye: '#261a14',
  },
  steve: {
    hair: '#3a2215',
    hairHi: '#6b422a',
    hairSh: '#1f120b',
    skin: '#ebb997',
    skinHi: '#f8d2b6',
    skinSh: '#c28967',
    jacket: '#36558f',
    jacketHi: '#5277ba',
    jacketSh: '#1f345c',
    shirt: '#e5e7eb',
    pants: '#2e3c52',
    pantsSh: '#1b2433',
    accent: '#f59e0b',
    eye: '#241812',
  },
  max: {
    hair: '#b83c0c',
    hairHi: '#ea5c1f',
    hairSh: '#7c2406',
    skin: '#f4c8ad',
    skinHi: '#ffe0cc',
    skinSh: '#cf9374',
    jacket: '#1e48c2',
    jacketHi: '#3b6ef0',
    jacketSh: '#142f82',
    shirt: '#facc15',
    pants: '#1d2a3d',
    pantsSh: '#101826',
    accent: '#fb7185',
    eye: '#1c3b4d',
  },
  dustin: {
    hair: '#422313',
    hairHi: '#6e3d24',
    hairSh: '#24120a',
    skin: '#eec0a2',
    skinHi: '#fbd8c0',
    skinSh: '#c78d6e',
    jacket: '#167539',
    jacketHi: '#229c4e',
    jacketSh: '#0e4a24',
    shirt: '#facc15',
    pants: '#343e4f',
    pantsSh: '#1f2530',
    accent: '#38bdf8',
    eye: '#221712',
    hat: '#2563eb',
    hatAccent: '#f8fafc',
  },
  lucas: {
    hair: '#1a120f',
    hairHi: '#332520',
    hairSh: '#0d0907',
    skin: '#7c4b30',
    skinHi: '#9e6545',
    skinSh: '#54301c',
    jacket: '#196335',
    jacketHi: '#27874b',
    jacketSh: '#0e3d20',
    shirt: '#eab308',
    pants: '#222b38',
    pantsSh: '#121821',
    accent: '#34d399',
    eye: '#0a0909',
    hat: '#4d7c0f',
    hatAccent: '#a3e635',
  },
  nancy: {
    hair: '#572f1f',
    hairHi: '#8a5138',
    hairSh: '#331a11',
    skin: '#f2c5aa',
    skinHi: '#ffdec9',
    skinSh: '#cc9174',
    jacket: '#7f1d24',
    jacketHi: '#ab2e37',
    jacketSh: '#4c1015',
    shirt: '#fef3c7',
    pants: '#262830',
    pantsSh: '#14161c',
    accent: '#c084fc',
    eye: '#1d3647',
  },
  robin: {
    hair: '#704326',
    hairHi: '#a3643d',
    hairSh: '#422514',
    skin: '#f2c7ae',
    skinHi: '#ffdfcc',
    skinSh: '#cc9276',
    jacket: '#1d44a8',
    jacketHi: '#3463d6',
    jacketSh: '#132a6e',
    shirt: '#facc15',
    pants: '#303e54',
    pantsSh: '#1c2533',
    accent: '#60a5fa',
    eye: '#1f3645',
  },
  eddie: {
    hair: '#1a1211',
    hairHi: '#3b2b27',
    hairSh: '#0c0808',
    skin: '#ecc0a4',
    skinHi: '#f9d8c3',
    skinSh: '#c48d70',
    jacket: '#1f2937',
    jacketHi: '#374151',
    jacketSh: '#0f141c',
    shirt: '#f1f5f9',
    pants: '#111827',
    pantsSh: '#080b12',
    accent: '#ef4444',
    eye: '#141111',
  },
  joyce: {
    hair: '#3a2217',
    hairHi: '#613a28',
    hairSh: '#1f110b',
    skin: '#edbda0',
    skinHi: '#fad5be',
    skinSh: '#c48b6d',
    jacket: '#4b5c40',
    jacketHi: '#657a57',
    jacketSh: '#2e3827',
    shirt: '#d6c5b3',
    pants: '#292524',
    pantsSh: '#171413',
    accent: '#fbbf24',
    eye: '#261a14',
  },
  hopper: {
    hair: '#473020',
    hairHi: '#6e4b34',
    hairSh: '#261810',
    skin: '#e6b191',
    skinHi: '#f5ccb2',
    skinSh: '#bd8566',
    jacket: '#9c825a',
    jacketHi: '#bd9f73',
    jacketSh: '#6b573a',
    shirt: '#d4c3a3',
    pants: '#443a2e',
    pantsSh: '#29221b',
    accent: '#f59e0b',
    eye: '#222b33',
    hat: '#806642',
    hatAccent: '#f59e0b',
  },
  vecna: {
    hair: '#3b1521',
    hairHi: '#6e1d32',
    hairSh: '#1b070e',
    skin: '#52404d',
    skinHi: '#786071',
    skinSh: '#2b1e28',
    jacket: '#63172c',
    jacketHi: '#9f1239',
    jacketSh: '#2e0b16',
    shirt: '#7f1d1d',
    pants: '#24141d',
    pantsSh: '#12090e',
    accent: '#f43f5e',
    eye: '#bae6fd',
  },
  owens: {
    hair: '#9ca3af',
    hairHi: '#e5e7eb',
    hairSh: '#6b7280',
    skin: '#ecbe9f',
    skinHi: '#fad6be',
    skinSh: '#c48d6e',
    jacket: '#e2e8f0',
    jacketHi: '#f8fafc',
    jacketSh: '#94a3b8',
    shirt: '#38bdf8',
    pants: '#374151',
    pantsSh: '#1f2937',
    accent: '#38bdf8',
    eye: '#1c2430',
  },
};

const PORTRAIT_CACHE = new Map<string, string>();
const TILE_CACHE = new Map<string, HTMLCanvasElement>();

/* -------------------------------------------------------------------------- */
/* 1. COHESIVE 48x48 -> 96x96 INTEGER-SCALED PIXEL-ART PORTRAITS              */
/* -------------------------------------------------------------------------- */
export function getPortraitDataUrl(
  id: CharacterId | 'robin' | 'eddie' | 'joyce' | 'hopper' | 'vecna' | 'owens' | 'narrator'
): string {
  if (PORTRAIT_CACHE.has(id)) return PORTRAIT_CACHE.get(id)!;

  const p = id === 'narrator' ? CHARACTER_PALETTES.eleven : CHARACTER_PALETTES[id];
  const isVecna = id === 'vecna';
  const low = createOffscreenCanvas(
    PIXEL_BIBLE.portraitLogicalSize,
    PIXEL_BIBLE.portraitLogicalSize
  );
  const ctx = low.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // Banded 1986 pixel-art studio backdrop (cool slate-indigo vs Upside Down crimson)
  px(0, 0, 48, 48, isVecna ? '#12050b' : '#0b0e1c');
  px(0, 0, 48, 34, isVecna ? '#240814' : '#141a30');
  px(4, 4, 40, 26, isVecna ? '#3d0c1f' : '#1e2745');
  px(10, 6, 28, 18, isVecna ? '#59112b' : '#28365c');

  // Subtle Bayer checkerboard pixel dither + right-side accent backlight
  for (let y = 0; y < 48; y += 2) {
    for (let x = 0; x < 48; x += 2) {
      if ((x + y) % 4 === 0 && x > 28 && y < 32) {
        px(x, y, 1, 1, p.accent + '66');
      } else if ((x * 3 + y * 5) % 19 === 0 && y < 36) {
        px(x, y, 1, 1, isVecna ? 'rgba(253,164,175,0.45)' : 'rgba(186,230,253,0.28)');
      }
    }
  }

  // Shoulders & 1980s jacket silhouette with dark ink outline
  px(5, 34, 38, 14, PIXEL_BIBLE.inkOutline);
  px(8, 32, 32, 16, PIXEL_BIBLE.inkOutline);
  px(7, 35, 34, 13, p.jacket);
  px(9, 33, 30, 15, p.jacket);
  // Shoulder top moonlight highlight & deep right shadow
  px(9, 33, 14, 3, p.jacketHi);
  px(7, 36, 4, 12, p.jacketHi);
  px(33, 35, 8, 13, p.jacketSh);
  // Accent rim pixel bounce on right shoulder
  px(39, 36, 2, 11, p.accent);

  // Inner shirt + jacket collar lapels
  px(19, 33, 10, 15, p.shirt);
  px(20, 34, 8, 14, p.shirt);
  px(16, 33, 3, 7, p.jacketSh);
  px(18, 38, 3, 6, p.jacketSh);
  px(29, 33, 3, 7, p.jacketSh);
  px(27, 38, 3, 6, p.jacketSh);

  // Neck + cast jaw shadow
  px(19, 28, 10, 7, PIXEL_BIBLE.inkOutline);
  px(20, 28, 8, 6, p.skin);
  px(20, 28, 8, 3, p.skinSh);

  // Back hair mass for longer-haired characters
  if (id === 'eleven' || id === 'max' || id === 'nancy' || id === 'eddie' || id === 'joyce' || id === 'robin') {
    px(11, 13, 26, 21, PIXEL_BIBLE.inkOutline);
    px(12, 14, 24, 19, p.hairSh);
    px(13, 14, 22, 15, p.hair);
    if (id === 'eddie' || id === 'nancy' || id === 'max') {
      px(10, 18, 4, 14, PIXEL_BIBLE.inkOutline);
      px(34, 18, 4, 14, PIXEL_BIBLE.inkOutline);
      px(11, 19, 3, 12, p.hair);
      px(34, 19, 3, 12, p.hairSh);
    }
  }

  // Ears
  px(13, 20, 2, 5, PIXEL_BIBLE.inkOutline);
  px(33, 20, 2, 5, PIXEL_BIBLE.inkOutline);
  px(14, 21, 1, 3, p.skin);
  px(33, 21, 1, 3, p.skinSh);

  // Sculpted pixel-art head & jaw with 3-step shading
  px(14, 10, 20, 19, PIXEL_BIBLE.inkOutline);
  px(16, 29, 16, 2, PIXEL_BIBLE.inkOutline);
  px(19, 31, 10, 1, PIXEL_BIBLE.inkOutline);

  px(15, 11, 18, 17, p.skin);
  px(17, 28, 14, 2, p.skin);
  px(20, 30, 8, 1, p.skinSh);
  // Left moonlight cheek/forehead highlight + right shadow + crimson/accent rim
  px(16, 13, 9, 6, p.skinHi);
  px(16, 20, 5, 5, p.skinHi);
  px(29, 13, 4, 15, p.skinSh);
  px(17, 27, 14, 2, p.skinSh);
  px(32, 16, 1, 10, p.accent);

  if (isVecna) {
    // Organic scarred veins across Vecna's face
    px(18, 11, 1, 17, '#7f1d2e');
    px(23, 11, 2, 18, '#7f1d2e');
    px(29, 12, 1, 16, '#7f1d2e');
    px(16, 16, 16, 1, '#581224');
    // Sunken dark sockets + icy glowing blue pupils
    px(17, 19, 5, 3, '#170710');
    px(26, 19, 5, 3, '#170710');
    px(19, 20, 2, 1, '#e0f2fe');
    px(27, 20, 2, 1, '#e0f2fe');
    // Scarred grim mouth
    px(20, 26, 8, 2, '#1a0710');
    px(21, 26, 6, 1, '#9f1239');
  } else {
    // Expressive pixel eyes (brow + sclera + iris + specular catchlight)
    const drawPixelEye = (ex: number) => {
      px(ex - 1, 17, 5, 1, p.hairSh);
      px(ex, 19, 4, 3, '#f8fafc');
      px(ex + 1, 19, 2, 3, p.eye);
      px(ex + 1, 19, 1, 1, '#ffffff');
      px(ex, 19, 4, 1, '#181014');
    };
    drawPixelEye(17);
    drawPixelEye(27);

    // Nose bridge & shadow
    px(23, 21, 2, 3, p.skinSh);
    px(23, 21, 1, 2, p.skinHi);

    // Mouth
    px(21, 26, 6, 1, '#8c4b45');
    px(22, 27, 4, 1, p.skinSh);

    // Signature character facial markers
    if (id === 'eleven') {
      px(22, 24, 1, 3, '#dc2626');
    }
    if (id === 'hopper') {
      px(19, 25, 10, 2, p.hair);
      px(20, 25, 8, 1, p.hairHi);
    }

    // Hair / Hat with crisp pixel silhouette
    if (p.hat) {
      px(13, 12, 22, 4, p.hair);
      if (id === 'dustin') {
        // Curly locks poking from under Thinking Cap
        px(11, 14, 4, 7, PIXEL_BIBLE.inkOutline);
        px(33, 14, 4, 7, PIXEL_BIBLE.inkOutline);
        px(12, 15, 3, 5, p.hair);
        px(33, 15, 3, 5, p.hair);
        px(12, 16, 2, 2, p.hairHi);
      }
      // Hat crown & brim
      px(13, 6, 22, 8, PIXEL_BIBLE.inkOutline);
      px(14, 7, 20, 6, p.hat);
      if (p.hatAccent) {
        if (id === 'hopper') {
          px(22, 9, 4, 3, p.hatAccent);
        } else {
          px(18, 7, 12, 5, p.hatAccent);
        }
      }
      const brimPad = id === 'hopper' ? 4 : 2;
      px(12 - brimPad, 12, 24 + brimPad * 2, 3, PIXEL_BIBLE.inkOutline);
      px(13 - brimPad, 13, 22 + brimPad * 2, 1, p.hat);
    } else {
      // Sculpted 1980s pixel hair silhouette
      px(13, 6, 22, 7, PIXEL_BIBLE.inkOutline);
      px(12, 9, 24, 7, PIXEL_BIBLE.inkOutline);
      px(14, 7, 20, 6, p.hair);
      px(13, 10, 22, 5, p.hair);
      // Hair sheen highlights
      px(16, 8, 12, 2, p.hairHi);
      px(15, 11, 8, 1, p.hairHi);
      // Side bangs framing face
      px(14, 14, 2, 5, p.hair);
      px(32, 14, 2, 5, p.hairSh);
      if (id === 'steve') {
        // Iconic elevated feathered quiff
        px(14, 4, 20, 4, PIXEL_BIBLE.inkOutline);
        px(15, 5, 18, 3, p.hair);
        px(17, 6, 13, 1, p.hairHi);
      }
    }

    // Max's Walkman headphones
    if (id === 'max') {
      px(11, 15, 2, 9, PIXEL_BIBLE.inkOutline);
      px(35, 15, 2, 9, PIXEL_BIBLE.inkOutline);
      px(11, 16, 2, 7, '#e2e8f0');
      px(35, 16, 2, 7, '#e2e8f0');
      px(12, 17, 1, 5, '#fb7185');
      px(35, 17, 1, 5, '#fb7185');
      px(13, 7, 22, 1, '#cbd5e1');
    }
  }

  // Crisp 1px inner frame vignette
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 47, 47);

  // Integer upscale 2x (48x48 -> 96x96) with zero smoothing for razor-sharp pixel art
  const out = createOffscreenCanvas(
    PIXEL_BIBLE.portraitOutputSize,
    PIXEL_BIBLE.portraitOutputSize
  );
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(low, 0, 0, PIXEL_BIBLE.portraitOutputSize, PIXEL_BIBLE.portraitOutputSize);

  const url = out.toDataURL();
  PORTRAIT_CACHE.set(id, url);
  return url;
}

/* -------------------------------------------------------------------------- */
/* 2. ANATOMICAL HD PIXEL-ART CHARACTER SPRITES                               */
/* -------------------------------------------------------------------------- */
export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  id: CharacterId | 'robin' | 'eddie' | 'joyce' | 'hopper',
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
  const bob = Math.abs(Math.sin(walkPhase)) * 2.4;
  const breathe = Math.sin(walkPhase * 0.5) * 0.4;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Soft elliptical ambient contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 18, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(scaleX, scaleY);
  const c = (col: string) => (hitFlash ? '#ffffff' : col);

  // Pixel-snapped 2px-grid block helper so characters match the 48x48 pixel-art world
  const drawRounded = (rx: number, ry: number, rw: number, rh: number, _r: number, fillCol: string) => {
    ctx.fillStyle = c(fillCol);
    const sx = Math.round(rx / 2) * 2;
    const sy = Math.round((ry - bob) / 2) * 2;
    const sw = Math.max(2, Math.round(rw / 2) * 2);
    const sh = Math.max(2, Math.round(rh / 2) * 2);
    ctx.fillRect(sx, sy, sw, sh);
  };

  // Articulated legs + jeans shading + 80s sneakers with white soles
  const leftLegY = 4 + stride * 0.6;
  const rightLegY = 4 - stride * 0.6;

  // Left leg
  drawRounded(-7, leftLegY, 6, 11, 2, '#0a0910');
  drawRounded(-6, leftLegY + 1, 4, 8, 1.5, p.pants);
  drawRounded(-6, leftLegY + 6, 4, 3, 1, p.pantsSh);
  drawRounded(-7, leftLegY + 9, 6.5, 3, 1.2, '#1f2937');
  drawRounded(-6.5, leftLegY + 11, 5.5, 1.2, 0.5, '#e2e8f0');

  // Right leg
  drawRounded(1, rightLegY, 6, 11, 2, '#0a0910');
  drawRounded(2, rightLegY + 1, 4, 8, 1.5, p.pants);
  drawRounded(2, rightLegY + 6, 4, 3, 1, p.pantsSh);
  drawRounded(0.5, rightLegY + 9, 6.5, 3, 1.2, '#1f2937');
  drawRounded(1, rightLegY + 11, 5.5, 1.2, 0.5, '#e2e8f0');

  // Dustin's backpack when facing up or side
  if (id === 'dustin' && facing !== 'down') {
    drawRounded(facing === 'right' ? -10 : -5, -11, 10, 12, 3, '#78350f');
    drawRounded(facing === 'right' ? -9 : -4, -9, 8, 5, 2, '#b45309');
  }

  // Sculpted torso (jacket + inner tee + shoulder highlights + belt)
  drawRounded(-10, -12 + breathe, 20, 18, 4, '#0b0910');
  drawRounded(-9, -11 + breathe, 18, 16, 3.5, p.jacket);
  drawRounded(-9, -11 + breathe, 18, 4.5, 3, p.jacketHi);
  drawRounded(-9, -1 + breathe, 18, 6, 2, p.jacketSh);

  if (facing !== 'up') {
    // Inner shirt & jacket lapels
    drawRounded(-3.5, -10.5 + breathe, 7, 14, 1.5, p.shirt);
    drawRounded(-5, -10.5 + breathe, 2, 13, 1, p.jacketSh);
    drawRounded(3, -10.5 + breathe, 2, 13, 1, p.jacketSh);
  }
  // Belt
  drawRounded(-8.5, 3 + breathe, 17, 2.2, 1, '#1c1917');
  drawRounded(-1.5, 3 + breathe, 3, 2.2, 0.5, '#d97706');

  // Articulated arms + skin hands
  const armSwing = isAttacking ? -5 : stride * 0.7;
  const leftArmY = -10 + armSwing * 0.45;
  const rightArmY = -10 - armSwing * 0.45;

  drawRounded(-13.5, leftArmY, 5.5, 13, 2.5, '#0b0910');
  drawRounded(-12.5, leftArmY + 1, 3.5, 9, 1.8, p.jacketSh);
  drawRounded(-12.5, leftArmY + 9.5, 3.5, 3, 1.5, p.skin);

  drawRounded(8, rightArmY, 5.5, 13, 2.5, '#0b0910');
  drawRounded(9, rightArmY + 1, 3.5, 9, 1.8, p.jacket);
  drawRounded(9, rightArmY + 9.5, 3.5, 3, 1.5, p.skin);

  // Sculpted Head + Neck + 3-Tone Skin Shading
  drawRounded(-3, -14, 6, 4, 1.5, p.skinSh);
  drawRounded(-9.5, -30, 19, 17, 7, '#0b0910');
  drawRounded(-8.5, -29, 17, 15, 6.2, p.skin);
  // Moonlight top highlight & jaw shadow
  drawRounded(-6.5, -28.5, 13, 5, 3, p.skinHi);
  drawRounded(-8, -18, 16, 4, 3, p.skinSh);

  // Detailed Hair / Hat
  if (p.hat) {
    drawRounded(-10, -33.5, 20, 8, 4, '#0b0910');
    drawRounded(-9, -32.5, 18, 6.5, 3.5, p.hat);
    if (p.hatAccent) {
      drawRounded(-5, -32, 10, 4.5, 1.5, p.hatAccent);
    }
    drawRounded(-11.5, -27.5, 23, 3, 1.5, p.hat);
    drawRounded(-9, -25.5, 18, 2.5, 1, p.hair);
  } else {
    drawRounded(-10.5, -32.5, 21, 9.5, 5, '#0b0910');
    drawRounded(-9.5, -31.5, 19, 8, 4.5, p.hair);
    drawRounded(-6.5, -30.5, 13, 3, 2, p.hairHi);
    if (facing === 'up') {
      drawRounded(-9, -27, 18, 12, 4, p.hair);
      drawRounded(-7, -25, 14, 4, 2, p.hairHi);
    } else if (facing === 'left') {
      drawRounded(-1, -28, 10, 12, 3, p.hair);
    } else if (facing === 'right') {
      drawRounded(-9, -28, 10, 12, 3, p.hair);
    } else {
      // Side locks framing face
      drawRounded(-9.5, -26, 3.5, 10.5, 1.5, p.hair);
      drawRounded(6, -26, 3.5, 10.5, 1.5, p.hair);
    }
  }

  // Expressive Eyes with tiny white catchlight
  const drawEye = (ex: number, ey: number) => {
    drawRounded(ex, ey, 2.8, 3.2, 1, p.eye);
    if (!hitFlash) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(ex + 0.4), Math.round(ey - bob + 0.4), 1, 1);
    }
  };
  if (facing === 'down') {
    drawEye(-5.2, -22.2);
    drawEye(2.4, -22.2);
    if (id === 'eleven') {
      drawRounded(-1.2, -18.5, 1.4, 3, 0.5, '#dc2626');
    }
  } else if (facing === 'left') {
    drawEye(-6.4, -22.2);
  } else if (facing === 'right') {
    drawEye(3.6, -22.2);
  }

  // Signature Character Props & Weapons
  if (id === 'steve') {
    const bx = facing === 'left' ? -17 : 11;
    const swingOff = isAttacking ? -8 : 0;
    drawRounded(bx, -19 + swingOff, 4, 22, 1.5, '#78350f');
    drawRounded(bx + 1, -18 + swingOff, 1.5, 18, 0.8, '#b45309');
    // Metallic nails gleaming on the bat
    drawRounded(bx - 2, -18 + swingOff, 8, 1.5, 0.5, '#e2e8f0');
    drawRounded(bx - 2, -14 + swingOff, 8, 1.5, 0.5, '#cbd5e1');
    drawRounded(bx - 2, -10 + swingOff, 8, 1.5, 0.5, '#e2e8f0');
  } else if (id === 'max') {
    // Headphones with glowing pink cushions
    drawRounded(-11, -25, 2.6, 7, 1, '#e2e8f0');
    drawRounded(8.4, -25, 2.6, 7, 1, '#e2e8f0');
    drawRounded(-10.5, -24, 1.8, 5, 0.8, '#fb7185');
    drawRounded(8.7, -24, 1.8, 5, 0.8, '#fb7185');
  } else if (id === 'eleven' && isAttacking) {
    const hx = facing === 'left' ? -16 : 16;
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, -4 - bob, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
    ctx.beginPath();
    ctx.arc(hx, -4 - bob, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'nancy') {
    const gx = facing === 'left' ? -18 : 8;
    drawRounded(gx, -5, 11, 3.2, 1, '#334155');
    drawRounded(gx + (facing === 'left' ? 7 : 0), -3.5, 4, 4, 1, '#78350f');
    drawRounded(gx + (facing === 'left' ? 0 : 9), -5.5, 2.5, 2, 0.5, '#94a3b8');
  } else if (id === 'lucas') {
    const sx = facing === 'left' ? -16 : 11;
    drawRounded(sx, -8, 3, 8, 1, '#854d0e');
    drawRounded(sx - 2, -11, 7, 2.5, 1, '#ef4444');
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
  ctx.translate(Math.round(x), Math.round(y));

  if (state === 'ko') {
    const t = Math.max(0, 1 - koTimer / 0.45);
    ctx.globalAlpha = Math.max(0.05, 1 - t);
    ctx.rotate(t * 0.75);
    ctx.scale(1 + t * 0.15, Math.max(0.25, 1 - t * 0.65));
  }

  const windupPulse = state === 'windup' ? Math.sin(time * 32) > 0 : false;
  const flash = hitFlash || windupPulse;
  const bob = Math.sin(walkPhase) * 2.5;

  // Ground contact shadow
  const shadowRx =
    kind === 'vecna' || kind === 'alpha_demogorgon' ? 28 : kind === 'demogorgon' ? 20 : 16;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 15, shadowRx, shadowRx * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  const fill = (c: string) => (hitFlash ? '#ffffff' : windupPulse ? '#fda4af' : c);

  if (kind === 'demodog') {
    // Hunched muscular quadruped with glistening dorsal spine & 5-petal fanged maw
    const leg = Math.sin(walkPhase) * 5;
    // Hind & front articulated legs
    ctx.fillStyle = fill('#14101c');
    ctx.beginPath();
    ctx.roundRect(5 - leg * 0.6, 2 - bob, 7, 13, 3);
    ctx.roundRect(-12 + leg * 0.6, 2 - bob, 6, 13, 3);
    ctx.fill();
    // Tail
    ctx.strokeStyle = fill('#2b2136');
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(14, -2 - bob);
    ctx.quadraticCurveTo(23, -8 + Math.sin(time * 8) * 3, 25, 0);
    ctx.stroke();
    // Muscular body & ribcage highlight
    ctx.fillStyle = fill('#1d1729');
    ctx.beginPath();
    ctx.ellipse(1, -2 - bob, 17, 10, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fill('#3b2f4d');
    ctx.beginPath();
    ctx.ellipse(2, -5 - bob, 13, 5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Dorsal ridge highlights
    ctx.fillStyle = fill('#625278');
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(i * 4, -10 - bob, 2.5, 3);
    }
    // Blooming 5-petal predator face
    const open = state === 'windup' || state === 'attack' ? 1.3 : 1;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const px = -14 + Math.cos(a) * 5.2 * open;
      const py = -3 - bob + Math.sin(a) * 5.5 * open;
      ctx.fillStyle = fill('#881337');
      ctx.beginPath();
      ctx.ellipse(px, py, 4.5, 3.2, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe4e6';
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }
    ctx.fillStyle = '#140309';
    ctx.beginPath();
    ctx.arc(-14, -3 - bob, 3.8 * open, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'demobat') {
    const flap = Math.sin(time * 16 + walkPhase) * 9;
    const hover = Math.sin(time * 6) * 5 - 11;
    // Leathery bat wings with translucent crimson membrane ribs
    for (const side of [-1, 1]) {
      ctx.fillStyle = fill('#251021');
      ctx.beginPath();
      ctx.moveTo(0, hover - 2);
      ctx.quadraticCurveTo(side * 12, hover - 14 + flap, side * 25, hover - 7 + flap);
      ctx.quadraticCurveTo(side * 20, hover + 5 + flap * 0.5, side * 12, hover + 8 + flap * 0.3);
      ctx.quadraticCurveTo(side * 6, hover + 4, 0, hover + 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = fill('#6e2144');
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(side * 2, hover);
      ctx.lineTo(side * 22, hover - 6 + flap);
      ctx.moveTo(side * 2, hover + 2);
      ctx.lineTo(side * 15, hover + 6 + flap * 0.4);
      ctx.stroke();
    }
    // Whip-like barbed tail
    ctx.strokeStyle = fill('#581c3a');
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, hover + 6);
    ctx.bezierCurveTo(10, hover + 13, -8, hover + 18, 4, hover + 24);
    ctx.stroke();
    // Spine torso & fanged maw
    ctx.fillStyle = fill('#471936');
    ctx.beginPath();
    ctx.ellipse(0, hover, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fill('#e11d48');
    ctx.beginPath();
    ctx.arc(0, hover - 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(-2.5, hover - 3, 1.5, 2);
    ctx.fillRect(1, hover - 3, 1.5, 2);
  } else if (kind === 'thrall') {
    const lev = Math.sin(time * 4.5) * 4.5 - 5;
    // Crackling psychic vine tethers below levitating body
    ctx.strokeStyle = 'rgba(190, 18, 60, 0.55)';
    ctx.lineWidth = 1.8;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(dx, 14);
      ctx.quadraticCurveTo(dx + Math.sin(time * 5 + dx) * 5, 4, dx * 0.6, -4 + lev);
      ctx.stroke();
    }
    // Tattered dark 80s coat & arched levitating torso
    ctx.fillStyle = fill('#0d0914');
    ctx.beginPath();
    ctx.roundRect(-10, -18 + lev, 20, 26, 5);
    ctx.fill();
    ctx.fillStyle = fill('#2d1f38');
    ctx.beginPath();
    ctx.roundRect(-8, -16 + lev, 16, 20, 4);
    ctx.fill();
    // Unnaturally angled floating arms
    ctx.fillStyle = fill('#22172b');
    ctx.beginPath();
    ctx.roundRect(-16, -13 + lev, 6, 13, 3);
    ctx.roundRect(10, -13 + lev, 6, 13, 3);
    ctx.fill();
    // Pale head with glowing rolled-back eyes
    ctx.fillStyle = fill('#b8a5b5');
    ctx.beginPath();
    ctx.ellipse(0, -24 + lev, 7.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe4e6';
    ctx.fillRect(-4.5, -25 + lev, 3.2, 2.5);
    ctx.fillRect(1.3, -25 + lev, 3.2, 2.5);
    // Psychic resonance halo
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -12 + lev, 18 + Math.sin(time * 6) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'mind_vine') {
    const pulse = 1 + Math.sin(time * 5) * 0.08;
    ctx.scale(pulse, pulse);
    // Cracked organic mound
    ctx.fillStyle = fill('#210b15');
    ctx.beginPath();
    ctx.ellipse(0, 2, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Writhing curved hive tendrils
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + Math.sin(time * 2.2 + i) * 0.22;
      const sway = Math.sin(time * 4 + i * 1.4) * 5;
      ctx.strokeStyle = fill(i % 2 === 0 ? '#7f1d2e' : '#581326');
      ctx.lineWidth = 3.8;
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
    // Bioluminescent spore sac core
    ctx.fillStyle = fill('#9f1239');
    ctx.beginPath();
    ctx.arc(0, -1, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fill('#fb7185');
    ctx.beginPath();
    ctx.arc(-1, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(-2.5, -3.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'demogorgon' || kind === 'alpha_demogorgon') {
    const scale = kind === 'alpha_demogorgon' ? 1.4 : 1.08;
    ctx.scale(scale, scale);
    const leg = Math.sin(walkPhase) * 5;
    const bloom = state === 'windup' || state === 'attack' ? 1.28 : 1;

    // Tall digitigrade sinewy legs
    ctx.fillStyle = fill('#1d1624');
    ctx.beginPath();
    ctx.roundRect(-10 + leg * 0.4, 0 - bob, 6.5, 16, 3);
    ctx.roundRect(3.5 - leg * 0.4, 0 - bob, 6.5, 16, 3);
    ctx.fill();

    // Sculpted gaunt torso + wet ribcage highlights
    ctx.fillStyle = fill('#2b2133');
    ctx.beginPath();
    ctx.ellipse(0, -9 - bob, 12, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fill('#4a3a57');
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.roundRect(-8 + r * 0.6, -15 + r * 4.5 - bob, 16 - r * 1.2, 2.4, 1);
      ctx.fill();
    }

    // Elongated clawed arms
    ctx.strokeStyle = fill('#261d2e');
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -15 - bob);
    ctx.quadraticCurveTo(-18, -7 - bob, -15, 5 - bob);
    ctx.moveTo(10, -15 - bob);
    ctx.quadraticCurveTo(18, -7 - bob, 15, 5 - bob);
    ctx.stroke();
    // Bone claws
    ctx.fillStyle = '#f1f5f9';
    for (const cx of [-17, -15, -13, 13, 15, 17]) {
      ctx.fillRect(cx, 4 - bob, 1.4, 4.5);
    }

    // Iconic blooming 5-petal flesh-flower head with concentric teeth
    const headY = -26 - bob;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * 10.5 * bloom;
      const py = headY + Math.sin(a) * 10.5 * bloom;
      // Outer dark petal shell
      ctx.fillStyle = fill('#3b283b');
      ctx.beginPath();
      ctx.ellipse(px, py, 7.6, 5.2, a, 0, Math.PI * 2);
      ctx.fill();
      // Wet crimson inner petal
      ctx.fillStyle = fill('#9f1239');
      ctx.beginPath();
      ctx.ellipse(px * 0.9, headY + Math.sin(a) * 9.5 * bloom, 5.8, 3.6, a, 0, Math.PI * 2);
      ctx.fill();
      // Razor white teeth along petal center
      ctx.fillStyle = '#fff1f2';
      ctx.beginPath();
      ctx.ellipse(px * 0.8, headY + Math.sin(a) * 8.4 * bloom, 3, 1.3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pitch-black abyss gullet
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

    // Rotating antique crimson Creel Clock psychic sigil behind Vecna
    ctx.save();
    ctx.translate(0, -16 + hover);
    ctx.strokeStyle = bossPhase >= 2 ? 'rgba(244, 63, 94, 0.85)' : 'rgba(190, 18, 60, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();
    // 12 clock ticks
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

    // Writhing organic hive tendrils emerging from back
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const sway = Math.sin(time * 3.8 + i * 1.1) * 9;
      ctx.strokeStyle = fill(Math.abs(i) === 1 ? '#881337' : '#4c0f22');
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(i * 4.5, -16 + hover);
      ctx.bezierCurveTo(i * 14, -30 + sway, i * 24, -18 - sway * 0.6, i * 28, -2 + sway);
      ctx.stroke();
    }

    // Sculpted sinewy legs
    ctx.fillStyle = fill('#1d101b');
    ctx.beginPath();
    ctx.roundRect(-11, 2 + hover, 8, 17, 3);
    ctx.roundRect(3, 2 + hover, 8, 17, 3);
    ctx.fill();

    // Charred muscular chest wrapped in crimson sinew cables
    ctx.fillStyle = fill('#382132');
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

    // Enlarged grotesque clawed left hand
    ctx.fillStyle = fill('#4c1d2e');
    ctx.beginPath();
    ctx.roundRect(-24, -19 + hover, 10, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    for (let c = 0; c < 4; c++) {
      ctx.beginPath();
      ctx.roundRect(-25 + c * 2.8, 3 + hover, 2, 7 + (c % 2) * 2, 1);
      ctx.fill();
    }

    // Right arm
    ctx.fillStyle = fill('#2e1926');
    ctx.beginPath();
    ctx.roundRect(14, -19 + hover, 8, 20, 4);
    ctx.fill();

    // Gaunt skull-like head & piercing icy eyes
    ctx.fillStyle = fill('#523a4b');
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
  }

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
/* 4. HIGH-DETAIL 48x48 MULTI-VARIANT BIOME TILES (VISUAL BIBLE COMPLIANT)    */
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
  ctx.imageSmoothingEnabled = false;

  // Fine 2px-grid micro-grain helper for cohesive pixel-art surface texture
  const addGrain = (density: number, lightCol: string, darkCol: string, seed: number) => {
    for (let i = 0; i < density; i++) {
      const gx = Math.floor(hash2d(i, v, seed) * 24) * 2;
      const gy = Math.floor(hash2d(i + 37, v, seed + 11) * 24) * 2;
      ctx.fillStyle = i % 2 === 0 ? lightCol : darkCol;
      ctx.fillRect(gx, gy, 2, 2);
    }
  };

  if (tile === 0) {
    // Rain-slicked 1986 Hawkins asphalt with pixel puddles & tar seams
    ctx.fillStyle = '#272f42';
    ctx.fillRect(0, 0, size, size);
    addGrain(44, '#343e57', '#1d2333', 101);

    if (v === 1) {
      // Hairline asphalt crack
      ctx.fillStyle = '#161b29';
      ctx.fillRect(10, 14, 14, 2);
      ctx.fillRect(22, 16, 2, 10);
      ctx.fillRect(24, 24, 8, 2);
    } else if (v === 2) {
      // Wet puddle catching cool moonlight & subtle neon glint
      ctx.fillStyle = '#1f3654';
      ctx.fillRect(10, 20, 26, 12);
      ctx.fillRect(14, 18, 18, 16);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.24)';
      ctx.fillRect(14, 22, 14, 2);
      ctx.fillRect(20, 28, 10, 2);
    } else if (v === 3) {
      // Patched tarmac slab
      ctx.fillStyle = '#21283a';
      ctx.fillRect(6, 8, 22, 16);
      ctx.fillStyle = '#333d54';
      ctx.fillRect(6, 8, 22, 2);
    }
  } else if (tile === 1) {
    // 2.5D Architectural Roof vs Biome-Distinct Front Facade
    if (!isFrontWall) {
      // Structured roof shingles / tar-and-gravel deck with skylight / HVAC / chimney
      ctx.fillStyle = palette.wallTop;
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 8) {
        ctx.fillStyle = y % 16 === 0 ? palette.wallTopHi : palette.wallTop;
        ctx.fillRect(0, y, size, 6);
        ctx.fillStyle = PIXEL_BIBLE.inkOutline;
        ctx.fillRect(0, y + 6, size, 2);
      }
      // Subtle vertical shingle seams
      ctx.fillStyle = 'rgba(11, 8, 18, 0.45)';
      for (let y = 0; y < size; y += 8) {
        const shift = ((y / 8) % 2) * 12;
        ctx.fillRect((12 + shift) % 48, y, 2, 6);
        ctx.fillRect((36 + shift) % 48, y, 2, 6);
      }
      addGrain(18, 'rgba(255,255,255,0.06)', 'rgba(0,0,0,0.12)', 201);

      if (v === 2 && (biome === 'hawkins' || biome === 'lab' || biome === 'school')) {
        // Pixel-art metallic HVAC vent unit
        ctx.fillStyle = PIXEL_BIBLE.inkOutline;
        ctx.fillRect(10, 10, 28, 24);
        ctx.fillStyle = '#475569';
        ctx.fillRect(12, 12, 24, 20);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(12, 12, 24, 4);
        ctx.fillStyle = '#1e293b';
        for (let sy = 18; sy < 30; sy += 4) {
          ctx.fillRect(16, sy, 16, 2);
        }
      } else if (v === 1 && biome === 'creel_house') {
        // Victorian slate dormer vent
        ctx.fillStyle = PIXEL_BIBLE.inkOutline;
        ctx.fillRect(14, 14, 20, 16);
        ctx.fillStyle = '#5c3144';
        ctx.fillRect(16, 16, 16, 12);
        ctx.fillStyle = '#9f1239';
        ctx.fillRect(20, 20, 8, 4);
      }
    } else {
      // Front-facing biome-specific architectural facade
      ctx.fillStyle = palette.wallTop;
      ctx.fillRect(0, 0, size, 10);
      // Cornice highlight & shadow underhang
      ctx.fillStyle = palette.wallParapet;
      ctx.fillRect(0, 10, size, 3);
      ctx.fillStyle = PIXEL_BIBLE.inkOutline;
      ctx.fillRect(0, 13, size, 2);

      // Masonry body
      ctx.fillStyle = palette.wallFacade;
      ctx.fillRect(0, 15, size, 29);
      for (let ry = 17; ry < 42; ry += 6) {
        const offset = ((ry - 17) / 6) % 2 === 0 ? 0 : 6;
        for (let rx = -offset; rx < size; rx += 12) {
          ctx.fillStyle = palette.wallBrick;
          ctx.fillRect(rx + 1, ry, 10, 4);
        }
      }
      // Baseboard plinth
      ctx.fillStyle = '#181424';
      ctx.fillRect(0, 44, size, 4);

      if (biome === 'school' && (v === 1 || v === 3)) {
        // 1986 High School hallway steel lockers
        ctx.fillStyle = PIXEL_BIBLE.inkOutline;
        ctx.fillRect(4, 16, 40, 28);
        for (let lx = 6; lx < 42; lx += 12) {
          ctx.fillStyle = '#334e68';
          ctx.fillRect(lx, 18, 10, 24);
          ctx.fillStyle = '#486581';
          ctx.fillRect(lx, 18, 10, 3);
          ctx.fillStyle = '#102a43';
          ctx.fillRect(lx + 2, 22, 6, 2);
          ctx.fillRect(lx + 2, 26, 6, 2);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(lx + 7, 31, 2, 2);
        }
      } else if (biome === 'lab') {
        // Sterile Hawkins Lab steel wall plating + caution hazard stripe + cyan viewport
        ctx.fillStyle = '#334659';
        ctx.fillRect(0, 15, size, 29);
        ctx.fillStyle = '#4a627a';
        ctx.fillRect(2, 17, 44, 22);
        ctx.fillStyle = '#1e2c3b';
        ctx.fillRect(23, 17, 2, 22);
        // Yellow/black lab baseboard stripe
        for (let hx = 0; hx < size; hx += 8) {
          ctx.fillStyle = (hx / 8) % 2 === 0 ? '#eab308' : '#18181b';
          ctx.fillRect(hx, 40, 8, 4);
        }
        if (v === 0 || v === 2) {
          ctx.fillStyle = PIXEL_BIBLE.inkOutline;
          ctx.fillRect(8, 20, 32, 14);
          ctx.fillStyle = '#0ea5e9';
          ctx.fillRect(10, 22, 28, 10);
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(12, 24, 12, 4);
        }
      } else if (biome === 'creel_house') {
        // Victorian wainscoting + creeping crimson cracks + arched red-lit window
        ctx.fillStyle = '#361b25';
        ctx.fillRect(0, 32, size, 12);
        ctx.fillStyle = '#693949';
        ctx.fillRect(0, 30, size, 2);
        if (v === 0 || v === 2) {
          ctx.fillStyle = PIXEL_BIBLE.inkOutline;
          ctx.fillRect(10, 17, 28, 22);
          ctx.fillStyle = palette.windowGlow;
          ctx.fillRect(12, 19, 24, 18);
          ctx.fillStyle = palette.windowCore;
          ctx.fillRect(14, 21, 8, 7);
          ctx.fillRect(26, 21, 8, 7);
          ctx.fillStyle = '#241219';
          ctx.fillRect(23, 19, 2, 18);
          ctx.fillRect(12, 29, 24, 2);
        } else {
          // Creeping dark crimson crack along wallpaper
          ctx.fillStyle = '#9f1239';
          ctx.fillRect(22, 18, 2, 8);
          ctx.fillRect(24, 24, 2, 8);
          ctx.fillRect(20, 26, 2, 6);
        }
      } else if (biome === 'cemetery') {
        // Weathered cemetery stone perimeter wall with moss patches
        ctx.fillStyle = '#2b4a3e';
        if (v % 2 === 0) {
          ctx.fillRect(6, 36, 12, 6);
          ctx.fillRect(30, 18, 10, 4);
        }
        // Wrought-iron top fence spikes
        ctx.fillStyle = '#11131f';
        for (let ix = 4; ix < size; ix += 8) {
          ctx.fillRect(ix, 2, 2, 10);
        }
        ctx.fillRect(0, 6, size, 2);
      } else if (v === 0 || v === 2) {
        // Illuminated 1986 Hawkins / School storefront windows with interior display glint
        ctx.fillStyle = PIXEL_BIBLE.inkOutline;
        ctx.fillRect(8, 18, 32, 21);
        ctx.fillStyle = palette.windowGlow;
        ctx.fillRect(10, 20, 28, 17);
        ctx.fillStyle = palette.windowCore;
        ctx.fillRect(12, 22, 10, 6);
        ctx.fillRect(26, 22, 10, 6);
        // Subtle 80s shop shelf silhouette inside window
        ctx.fillStyle = 'rgba(20, 14, 30, 0.35)';
        ctx.fillRect(12, 32, 24, 5);
        // Muntins & stone sill
        ctx.fillStyle = '#1c1829';
        ctx.fillRect(23, 20, 2, 17);
        ctx.fillRect(10, 29, 28, 2);
        ctx.fillStyle = '#8b84a3';
        ctx.fillRect(6, 39, 36, 3);
      }
    }
  } else if (tile === 2) {
    // Rich nocturnal meadow grass with multi-tone blades & forest litter
    const bg = biome === 'cemetery' ? '#203638' : '#1d3b2f';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    addGrain(38, biome === 'cemetery' ? '#2d4c4f' : '#285240', '#142921', 301);

    for (let i = 0; i < 8; i++) {
      const gx = 4 + Math.floor(hash2d(i, v, 311) * 38);
      const gy = 6 + Math.floor(hash2d(i + 19, v, 317) * 36);
      ctx.fillStyle = '#11241c';
      ctx.fillRect(gx, gy + 4, 6, 2);
      ctx.fillStyle = biome === 'cemetery' ? '#3a6263' : '#316b52';
      ctx.fillRect(gx, gy, 2, 5);
      ctx.fillRect(gx + 3, gy - 1, 2, 6);
      ctx.fillStyle = biome === 'cemetery' ? '#568c8c' : '#4a9472';
      ctx.fillRect(gx + 3, gy - 1, 2, 2);
    }
    if (v === 3 && biome === 'forest') {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(16, 20, 4, 2);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(32, 34, 4, 2);
    }
  } else if (tile === 3) {
    // Layered pixel-art Mirkwood pine tree with grounded trunk & moonlit needle crown
    ctx.fillStyle = biome === 'cemetery' ? '#1c2f32' : '#183025';
    ctx.fillRect(0, 0, size, size);
    // Contact canopy shadow
    ctx.fillStyle = 'rgba(6, 12, 10, 0.62)';
    ctx.fillRect(8, 34, 32, 10);
    ctx.fillRect(12, 32, 24, 14);
    // Textured bark trunk
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(18, 28, 12, 16);
    ctx.fillStyle = '#472819';
    ctx.fillRect(20, 28, 8, 14);
    ctx.fillStyle = '#6b402a';
    ctx.fillRect(20, 28, 3, 13);
    // Tiered pixel-stepped pine boughs
    const tiers = [
      { x: 6, y: 20, w: 36, h: 12, col: '#133829', hi: '#1e523d' },
      { x: 10, y: 12, w: 28, h: 10, col: '#1c4d39', hi: '#2b6e53' },
      { x: 14, y: 6, w: 20, h: 8, col: '#28664d', hi: '#3d8f6e' },
      { x: 18, y: 2, w: 12, h: 6, col: '#3a8768', hi: '#6ee7b7' },
    ];
    for (const t of tiers) {
      const shift = (v - 1.5) > 0 ? 1 : 0;
      ctx.fillStyle = PIXEL_BIBLE.inkOutline;
      ctx.fillRect(t.x - 2 + shift, t.y, t.w + 4, t.h + 2);
      ctx.fillStyle = t.col;
      ctx.fillRect(t.x + shift, t.y, t.w, t.h);
      ctx.fillStyle = t.hi;
      ctx.fillRect(t.x + 2 + shift, t.y, Math.max(4, t.w - 8), 2);
    }
  } else if (tile === 4) {
    // Aged Victorian mahogany planks (Creel House / Forest Dock)
    ctx.fillStyle = '#4a2e22';
    ctx.fillRect(0, 0, size, size);
    const tones = ['#593728', '#4d3023', '#613c2c', '#452a1f'];
    for (let row = 0; row < 4; row++) {
      const y = row * 12;
      ctx.fillStyle = tones[(row + v) % tones.length];
      ctx.fillRect(0, y, size, 10);
      ctx.fillStyle = 'rgba(255, 224, 190, 0.08)';
      ctx.fillRect(4 + ((row * 9 + v * 7) % 24), y + 2, 18, 2);
      ctx.fillStyle = '#26160f';
      ctx.fillRect(0, y + 10, size, 2);
      const seamX = ((row * 17 + v * 11) % 38) + 4;
      ctx.fillRect(seamX, y, 2, 10);
      ctx.fillStyle = '#170d09';
      ctx.fillRect(seamX + 4, y + 2, 2, 2);
      ctx.fillRect(seamX + 4, y + 7, 2, 2);
    }
  } else if (tile === 5) {
    // 1986 School / Hawkins Lab waxed checkered linoleum
    const darkSq = biome === 'lab' ? '#2c3d4f' : '#313f54';
    const lightSq = biome === 'lab' ? '#3a5066' : '#40526b';
    ctx.fillStyle = darkSq;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = lightSq;
    ctx.fillRect(0, 0, 24, 24);
    ctx.fillRect(24, 24, 24, 24);
    ctx.fillStyle = '#1d2736';
    ctx.fillRect(0, 22, size, 2);
    ctx.fillRect(22, 0, 2, size);
    ctx.fillRect(0, 46, size, 2);
    ctx.fillRect(46, 0, 2, size);
    ctx.fillStyle = biome === 'lab' ? 'rgba(125, 211, 252, 0.18)' : 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(4, 4, 10, 2);
    ctx.fillRect(28, 28, 10, 2);
  } else if (tile === 6) {
    // Lover's Lake deep water / NINA Isolation Tank with caustic shimmer
    ctx.fillStyle = biome === 'lab' ? '#0c4b63' : '#103252';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = biome === 'lab' ? '#106280' : '#184773';
    ctx.fillRect(0, 6, size, 12);
    ctx.fillRect(0, 28, size, 12);
    ctx.fillStyle = biome === 'lab' ? '#7dd3fc' : '#60a5fa';
    ctx.globalAlpha = 0.5;
    ctx.fillRect(6 + v * 4, 10, 14, 2);
    ctx.fillRect(20 - v * 3, 32, 16, 2);
    if (biome === 'forest' && v === 2) {
      // Eerie crimson underwater rift reflection on Lover's Lake
      ctx.fillStyle = '#f43f5e';
      ctx.globalAlpha = 0.28;
      ctx.fillRect(10, 20, 24, 6);
    }
    ctx.globalAlpha = 1;
  } else if (tile === 7) {
    // Distinct Underground damp cavern vs Upside Down charred crimson organic crust
    const isUnderground = biome === 'underground';
    ctx.fillStyle = isUnderground ? '#251a28' : '#260f1d';
    ctx.fillRect(0, 0, size, size);
    addGrain(
      46,
      isUnderground ? '#38293d' : '#3d1930',
      isUnderground ? '#160f19' : '#170811',
      701
    );
    // Pixel-stepped creeping veins / magma-crimson tendrils
    ctx.fillStyle = isUnderground ? '#52223c' : '#5e1735';
    ctx.fillRect(0, 10 + v * 6, 18, 4);
    ctx.fillRect(16, 12 + v * 6, 16, 4);
    ctx.fillRect(30, 16 + v * 4, 18, 4);
    ctx.fillStyle = isUnderground ? '#9f1239' : '#be123c';
    ctx.fillRect(4, 34 - v * 4, 16, 2);
    ctx.fillRect(18, 30 - v * 4, 20, 2);
    if (v === 1 || v === 3) {
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(18 + v * 4, 14 + v * 4, 4, 4);
      ctx.fillStyle = '#ffe4e6';
      ctx.fillRect(20 + v * 4, 16 + v * 4, 2, 2);
    }
  } else if (tile === 8) {
    // Underground cavern rock wall vs Upside Down pulsing fleshy hive monolith
    const isUnderground = biome === 'underground';
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = isUnderground ? '#2f2233' : '#3d1227';
    ctx.fillRect(2, 2, 44, 44);
    // Top rim highlight for strong wall-vs-floor readability
    ctx.fillStyle = isUnderground ? '#4c3854' : '#6e1b3c';
    ctx.fillRect(2, 2, 44, 6);
    // Interlaced tendrils / root ribs
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#7f1d3a' : '#581229';
      ctx.fillRect(6 + i * 10, 4, 4, 40);
      ctx.fillStyle = '#9f1239';
      ctx.fillRect(8 + i * 10, 10 + ((i + v) % 3) * 6, 2, 14);
    }
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(14, 20, 20, 6);
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(18, 22, 10, 2);
  } else if (tile === 9) {
    // Creel House Victorian damask carpet with antique gold trim
    ctx.fillStyle = '#63182d';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#7a1f38';
    ctx.fillRect(4, 4, 40, 40);
    ctx.fillStyle = '#a32e4d';
    ctx.fillRect(8, 8, 32, 2);
    ctx.fillRect(8, 38, 32, 2);
    ctx.fillRect(8, 8, 2, 32);
    ctx.fillRect(38, 8, 2, 32);
    ctx.fillStyle = '#4d1122';
    ctx.fillRect(16, 16, 16, 16);
    ctx.fillStyle = '#d49a4c';
    ctx.fillRect(22, 22, 4, 4);
  } else if (tile === 10) {
    // Forest / Cemetery earthy gravel path with worn pebbles
    ctx.fillStyle = '#40372f';
    ctx.fillRect(0, 0, size, size);
    addGrain(48, '#594d42', '#2e2722', 1001);
    ctx.fillStyle = '#6b5d50';
    ctx.fillRect(8 + v * 6, 12, 6, 4);
    ctx.fillRect(28 - v * 4, 32, 6, 4);
    ctx.fillStyle = '#26201b';
    ctx.fillRect(10 + v * 6, 16, 6, 2);
  } else {
    // Tile 11: Moonlit Hawkins plaza cobblestone OR Upside Down obsidian sanctum flagstones
    const isUpside = biome === 'upside_down';
    ctx.fillStyle = isUpside ? '#180a14' : '#252a3d';
    ctx.fillRect(0, 0, size, size);
    const stones = [
      [2, 2, 20, 20],
      [24, 2, 22, 20],
      [2, 24, 14, 22],
      [18, 24, 28, 22],
    ];
    stones.forEach(([sx, sy, sw, sh], idx) => {
      const shades = isUpside
        ? ['#2e1627', '#271221', '#361a2e', '#24101e']
        : ['#3f4661', '#383f57', '#464d6b', '#353c52'];
      ctx.fillStyle = shades[(idx + v) % 4];
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = isUpside ? 'rgba(244, 63, 94, 0.24)' : 'rgba(226, 232, 240, 0.14)';
      ctx.fillRect(sx, sy, sw, 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.fillRect(sx, sy + sh - 2, sw, 2);
    });
    if (isUpside && (v === 0 || v === 2)) {
      // Glowing crimson mortar seam inside Vecna's sanctum
      ctx.fillStyle = '#be123c';
      ctx.fillRect(22, 4, 2, 18);
      ctx.fillRect(16, 22, 24, 2);
    }
  }

  TILE_CACHE.set(key, c);
  return c;
}

/* -------------------------------------------------------------------------- */
/* 5. BAKED SCENERY PROPS (CARS, LAMPS, DESKS, BENCHES, GRAVESTONES, RIFTS)   */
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
    | 'rift_crack',
  x: number,
  y: number,
  color = '#7f1d1d'
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  if (kind === 'retro_car') {
    // Subtle warm headlight cone cast onto wet asphalt ahead
    ctx.fillStyle = 'rgba(254, 240, 138, 0.12)';
    ctx.beginPath();
    ctx.moveTo(36, -12);
    ctx.lineTo(74, -22);
    ctx.lineTo(74, 22);
    ctx.lineTo(36, 12);
    ctx.closePath();
    ctx.fill();

    // Grounded contact shadow
    ctx.fillStyle = 'rgba(6, 5, 12, 0.58)';
    ctx.fillRect(-38, -14, 78, 34);
    // Wheels
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(-28, -20, 12, 6);
    ctx.fillRect(14, -20, 12, 6);
    ctx.fillRect(-28, 14, 12, 6);
    ctx.fillRect(14, 14, 12, 6);
    // Chassis outline + body
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(-38, -18, 76, 36);
    ctx.fillStyle = color;
    ctx.fillRect(-36, -16, 72, 32);
    // Hood sheen
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(-34, -14, 68, 4);
    // Chrome bumpers
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-38, -14, 4, 28);
    ctx.fillRect(34, -14, 4, 28);
    // Windshield & rear glass
    ctx.fillStyle = '#17253d';
    ctx.fillRect(-18, -12, 36, 24);
    ctx.fillStyle = '#3b5c8c';
    ctx.fillRect(-16, -10, 8, 20);
    ctx.fillRect(8, -10, 8, 20);
    // Roof panel
    ctx.fillStyle = color;
    ctx.fillRect(-6, -12, 14, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-4, -10, 10, 4);
    // Headlights & crimson taillights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(34, -12, 4, 6);
    ctx.fillRect(34, 6, 4, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-38, -12, 4, 6);
    ctx.fillRect(-38, 6, 4, 6);
  } else if (kind === 'streetlamp') {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-10, 2, 20, 6);
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(-4, -38, 8, 44);
    ctx.fillStyle = '#333b4f';
    ctx.fillRect(-2, -36, 4, 40);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-2, -36, 2, 40);
    ctx.fillStyle = '#1e2433';
    ctx.fillRect(-8, -40, 16, 6);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-6, -34, 12, 4);
  } else if (kind === 'gravestone') {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(-12, 6, 26, 6);
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(-12, -18, 24, 28);
    ctx.fillRect(-8, -22, 16, 4);
    ctx.fillStyle = '#475063';
    ctx.fillRect(-10, -16, 20, 24);
    ctx.fillRect(-6, -20, 12, 4);
    ctx.fillStyle = '#64708a';
    ctx.fillRect(-10, -16, 4, 22);
    ctx.fillStyle = '#242936';
    ctx.fillRect(-6, -8, 12, 2);
    ctx.fillRect(-4, -4, 8, 2);
    ctx.fillStyle = '#2d5c48';
    ctx.fillRect(-10, 4, 8, 4);
  } else if (kind === 'lab_pod') {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(-20, -10, 42, 28);
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(-20, -16, 40, 32);
    ctx.fillStyle = '#273549';
    ctx.fillRect(-18, -14, 36, 28);
    ctx.fillStyle = '#0e526b';
    ctx.fillRect(-14, -10, 28, 18);
    ctx.fillStyle = '#7dd3fc';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-12, -8, 8, 12);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-14, 10, 6, 2);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(-4, 10, 6, 2);
  } else if (kind === 'creel_table') {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-20, -8, 44, 24);
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(-22, -14, 44, 26);
    ctx.fillStyle = '#4a2619';
    ctx.fillRect(-20, -12, 40, 22);
    ctx.fillStyle = '#6b3927';
    ctx.fillRect(-18, -10, 36, 18);
    // Brass candelabrum
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-6, -4, 12, 4);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-6, -10, 2, 6);
    ctx.fillRect(4, -10, 2, 6);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-6, -14, 2, 4);
    ctx.fillRect(4, -14, 2, 4);
  } else if (kind === 'vine_cluster') {
    ctx.fillStyle = '#5c142c';
    ctx.fillRect(-18, 4, 12, 4);
    ctx.fillRect(-8, 0, 14, 4);
    ctx.fillRect(4, -4, 14, 4);
    ctx.fillStyle = '#be123c';
    ctx.fillRect(-14, -6, 10, 2);
    ctx.fillRect(-4, -2, 12, 2);
    ctx.fillRect(8, 2, 10, 2);
  } else if (kind === 'school_desk') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-16, -8, 34, 22);
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(-18, -12, 36, 22);
    ctx.fillStyle = '#85583a';
    ctx.fillRect(-16, -10, 32, 16);
    ctx.fillStyle = '#a36e4a';
    ctx.fillRect(-16, -10, 32, 4);
    // Notebook paper on desk
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-6, -6, 10, 8);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-4, -4, 6, 2);
  } else if (kind === 'hawkins_bench') {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(-20, -2, 42, 14);
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(-22, -10, 44, 18);
    ctx.fillStyle = '#6b4228';
    ctx.fillRect(-20, -8, 40, 4);
    ctx.fillRect(-20, -2, 40, 4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-18, -8, 4, 14);
    ctx.fillRect(14, -8, 4, 14);
  } else if (kind === 'rift_crack') {
    ctx.fillStyle = 'rgba(225, 29, 72, 0.25)';
    ctx.fillRect(-22, -8, 44, 16);
    ctx.fillStyle = PIXEL_BIBLE.inkOutline;
    ctx.fillRect(-18, -4, 36, 8);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(-16, -2, 32, 4);
    ctx.fillStyle = '#ffe4e6';
    ctx.fillRect(-8, -1, 16, 2);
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
  ctx.translate(Math.round(x), Math.round(y));

  if (spriteId === 'robin' || spriteId === 'eddie' || spriteId === 'joyce' || spriteId === 'hopper') {
    drawCharacterSprite(ctx, spriteId, 0, 0, 'down', Math.sin(time * 2) * 0.25, false, false);
    if (!isCompleted) {
      const bob = Math.sin(time * 4) * 3;
      ctx.fillStyle = '#090910';
      ctx.fillRect(-4, -47 + bob, 8, 18);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-3, -46 + bob, 6, 10);
      ctx.fillRect(-3, -33 + bob, 6, 3);
    }
    ctx.restore();
    return;
  }

  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (spriteId === 'grandfather_clock') {
    // Carved mahogany Creel House Grandfather Clock with brass trim & glass reflection
    ctx.fillStyle = '#180c08';
    ctx.beginPath();
    ctx.roundRect(-16, -50, 32, 62, [6, 6, 2, 2]);
    ctx.fill();
    ctx.fillStyle = '#4a2517';
    ctx.beginPath();
    ctx.roundRect(-13, -47, 26, 56, [4, 4, 1, 1]);
    ctx.fill();
    ctx.strokeStyle = '#783e26';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-11, -44, 22, 50);
    // Glass pendulum chamber
    ctx.fillStyle = '#1f100a';
    ctx.fillRect(-8, -20, 16, 25);
    // Brass bezel & clock dial
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(0, -33, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isCompleted ? '#bae6fd' : '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, -33, 8.8, 0, Math.PI * 2);
    ctx.fill();
    // Hands
    ctx.strokeStyle = '#1c0f0a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(0, -40);
    ctx.moveTo(0, -33);
    ctx.lineTo(5.5, -33);
    ctx.stroke();
    // Swinging gold pendulum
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
    // 1986 Hawkins Ham Radio Checkpoint with glowing VU dial & signal wave
    ctx.fillStyle = '#141923';
    ctx.beginPath();
    ctx.roundRect(-14, -12, 28, 22, 3);
    ctx.fill();
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(-12, -10, 24, 18);
    // Speaker grill
    ctx.fillStyle = '#111827';
    ctx.fillRect(-10, -7, 10, 12);
    // Illuminated amber frequency tuner
    ctx.fillStyle = '#0c1f1a';
    ctx.fillRect(2, -7, 8, 6);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(3, -5, 6, 2);
    // Telescoping antenna + blinking beacon
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(8, -28, 2, 16);
    const pulse = Math.sin(time * 5) > 0;
    ctx.fillStyle = pulse ? '#34d399' : '#059669';
    ctx.beginPath();
    ctx.arc(9, -29, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (spriteId === 'chest') {
    ctx.fillStyle = '#18110e';
    ctx.beginPath();
    ctx.roundRect(-15, -11, 30, 22, 3);
    ctx.fill();
    ctx.fillStyle = isCompleted ? '#374151' : '#7c4a21';
    ctx.fillRect(-13, -9, 26, 18);
    ctx.fillStyle = isCompleted ? '#4b5563' : '#9c5f2c';
    ctx.fillRect(-13, -9, 26, 5);
    ctx.fillStyle = isCompleted ? '#6b7280' : '#f59e0b';
    ctx.fillRect(-13, -2, 26, 3);
    ctx.fillRect(-3.5, -5, 7, 8);
  } else if (spriteId === 'document') {
    const bob = Math.sin(time * 3.5) * 2;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-10, -11 + bob, 20, 23, 2);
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
    // Retro 1986 CRT Computer Terminal
    ctx.fillStyle = '#0f141e';
    ctx.beginPath();
    ctx.roundRect(-15, -26, 30, 36, 3);
    ctx.fill();
    ctx.fillStyle = '#3b4454';
    ctx.fillRect(-13, -24, 26, 32);
    ctx.fillStyle = isCompleted ? '#064e3b' : '#3b0c16';
    ctx.fillRect(-10, -21, 20, 14);
    ctx.strokeStyle = isCompleted ? '#10b981' : '#f43f5e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-10, -21, 20, 14);
    // Animated CRT phosphor scanline
    ctx.fillStyle = isCompleted ? '#6ee7b7' : '#fda4af';
    ctx.fillRect(-8, -19 + (Math.floor(time * 8) % 9), 16, 2);
    // Keyboard deck
    ctx.fillStyle = '#1f2633';
    ctx.fillRect(-11, -3, 22, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-9, -1, 18, 4);
  } else if (spriteId === 'anchor' || spriteId === 'clock_echo') {
    const bob = Math.sin(time * 4) * 3;
    const color = isCompleted ? '#38bdf8' : '#e11d48';
    ctx.fillStyle = color + '44';
    ctx.beginPath();
    ctx.arc(0, -10 + bob, 22 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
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
  }

  ctx.restore();
}

export function clearArtCaches(): void {
  TILE_CACHE.clear();
  PORTRAIT_CACHE.clear();
}

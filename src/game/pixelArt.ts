import type { CharacterId, Direction, EnemyKind, TileType } from './types';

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
/* 1. HIGH-DEFINITION 96x96 SHADED PIXEL-ART PORTRAITS                        */
/* -------------------------------------------------------------------------- */
export function getPortraitDataUrl(
  id: CharacterId | 'robin' | 'eddie' | 'joyce' | 'hopper' | 'vecna' | 'owens' | 'narrator'
): string {
  if (PORTRAIT_CACHE.has(id)) return PORTRAIT_CACHE.get(id)!;

  const p = id === 'narrator' ? CHARACTER_PALETTES.eleven : CHARACTER_PALETTES[id];
  const isVecna = id === 'vecna';
  const canvas = createOffscreenCanvas(96, 96);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;

  // Dramatic 1986 nocturnal studio backdrop with moonlight + crimson rim bounce
  const bg = ctx.createRadialGradient(48, 38, 6, 48, 52, 62);
  if (isVecna) {
    bg.addColorStop(0, '#590c22');
    bg.addColorStop(0.55, '#240712');
    bg.addColorStop(1, '#08050a');
  } else {
    bg.addColorStop(0, '#26324d');
    bg.addColorStop(0.58, '#131626');
    bg.addColorStop(1, '#08080f');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 96, 96);

  // Subtle atmospheric backlight halo
  const rim = ctx.createRadialGradient(78, 22, 2, 78, 22, 54);
  rim.addColorStop(0, p.accent + '55');
  rim.addColorStop(1, p.accent + '00');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, 96, 96);

  // Subtle floating dust / Upside Down spores in portrait frame
  ctx.fillStyle = isVecna ? 'rgba(253, 164, 175, 0.35)' : 'rgba(226, 232, 240, 0.2)';
  for (let i = 0; i < 10; i++) {
    const sx = Math.round(hash2d(i, 3, id.length) * 88) + 4;
    const sy = Math.round(hash2d(i, 9, id.length) * 84) + 4;
    ctx.fillRect(sx, sy, 2, 2);
  }

  // Shoulders & layered 1980s jacket/collar
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(10, 96);
  ctx.quadraticCurveTo(14, 70, 34, 66);
  ctx.lineTo(62, 66);
  ctx.quadraticCurveTo(82, 70, 86, 96);
  ctx.closePath();
  const coatGrad = ctx.createLinearGradient(16, 66, 80, 96);
  coatGrad.addColorStop(0, p.jacketHi);
  coatGrad.addColorStop(0.55, p.jacket);
  coatGrad.addColorStop(1, p.jacketSh);
  ctx.fillStyle = coatGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#09070d';
  ctx.stroke();

  // Inner shirt / V-neck & jacket lapels
  ctx.fillStyle = p.shirt;
  ctx.beginPath();
  ctx.moveTo(39, 66);
  ctx.lineTo(57, 66);
  ctx.lineTo(52, 96);
  ctx.lineTo(44, 96);
  ctx.closePath();
  ctx.fill();

  // Jacket collar folds
  ctx.fillStyle = p.jacketSh;
  ctx.beginPath();
  ctx.moveTo(32, 66);
  ctx.lineTo(42, 82);
  ctx.lineTo(34, 86);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(64, 66);
  ctx.lineTo(54, 82);
  ctx.lineTo(62, 86);
  ctx.closePath();
  ctx.fill();

  // Neck + cast chin shadow
  ctx.fillStyle = p.skin;
  ctx.fillRect(40, 56, 16, 14);
  ctx.fillStyle = p.skinSh;
  ctx.beginPath();
  ctx.ellipse(48, 60, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back hair volume (for longer-haired characters)
  if (id === 'eleven' || id === 'max' || id === 'nancy' || id === 'eddie' || id === 'joyce' || id === 'robin') {
    ctx.fillStyle = p.hairSh;
    ctx.beginPath();
    ctx.ellipse(48, 42, 26, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.ellipse(48, 39, 24, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ears
  ctx.fillStyle = p.skinSh;
  ctx.beginPath();
  ctx.ellipse(27, 44, 4.2, 6.2, 0, 0, Math.PI * 2);
  ctx.ellipse(69, 44, 4.2, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted head & jaw with 3-tone shading
  const faceGrad = ctx.createRadialGradient(42, 36, 4, 48, 44, 25);
  faceGrad.addColorStop(0, p.skinHi);
  faceGrad.addColorStop(0.6, p.skin);
  faceGrad.addColorStop(1, p.skinSh);
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.moveTo(29, 34);
  ctx.quadraticCurveTo(28, 56, 48, 63);
  ctx.quadraticCurveTo(68, 56, 67, 34);
  ctx.quadraticCurveTo(66, 18, 48, 18);
  ctx.quadraticCurveTo(30, 18, 29, 34);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#0c0810';
  ctx.stroke();

  // Subtle cheekbone & crimson rim light on right cheek
  ctx.strokeStyle = p.accent + '66';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(48, 42, 18.5, -0.5, 0.75);
  ctx.stroke();

  if (isVecna) {
    // Organic scarred veins across face & skull
    ctx.strokeStyle = '#7f1d2e';
    ctx.lineWidth = 2.2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(48 + i * 7, 19);
      ctx.quadraticCurveTo(48 + i * 9, 40, 48 + i * 6, 61);
      ctx.stroke();
    }
    // Glowing pale blue eyes with dark sockets
    ctx.fillStyle = '#1a0912';
    ctx.beginPath();
    ctx.ellipse(39, 40, 5.5, 3.6, 0, 0, Math.PI * 2);
    ctx.ellipse(57, 40, 5.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(39, 40, 2.5, 0, Math.PI * 2);
    ctx.arc(57, 40, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Grim scarred mouth slit
    ctx.strokeStyle = '#1c0711';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(39, 53);
    ctx.quadraticCurveTo(48, 51, 57, 53);
    ctx.stroke();
  } else {
    // Expressive eyes (sclera + iris + pupil + specular catchlight)
    const drawEye = (ex: number) => {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(ex, 41, 4.4, 2.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.eye;
      ctx.beginPath();
      ctx.arc(ex, 41, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - 1.4, 39.4, 1.3, 1.3);
      // Upper lash line & brow
      ctx.strokeStyle = '#140e0d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex - 4.5, 39.4);
      ctx.quadraticCurveTo(ex, 37.6, ex + 4.5, 39.4);
      ctx.stroke();
      ctx.strokeStyle = p.hairSh;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ex - 5, 35.6);
      ctx.quadraticCurveTo(ex, 34, ex + 5, 35.8);
      ctx.stroke();
    };
    drawEye(39);
    drawEye(57);

    // Sculpted nose bridge & shadow
    ctx.strokeStyle = p.skinSh;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(48, 41);
    ctx.lineTo(47, 48);
    ctx.lineTo(50, 48.5);
    ctx.stroke();

    // Mouth & subtle lower lip highlight
    ctx.strokeStyle = '#8c4b45';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(42, 54);
    ctx.quadraticCurveTo(48, 55.8, 54, 54);
    ctx.stroke();

    // Hopper iconic mustache
    if (id === 'hopper') {
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.ellipse(48, 52.2, 8.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eleven telekinetic nosebleed
    if (id === 'eleven') {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(45.5, 48.5, 2.2, 5.2);
    }

    // Layered Hair / Hat
    if (p.hat) {
      // Hair peeks below cap/hat
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.arc(48, 29, 21, Math.PI, Math.PI * 2);
      ctx.fill();
      if (id === 'dustin') {
        // Curly sides under Thinking Cap
        for (const cx of [27, 29, 67, 69]) {
          ctx.beginPath();
          ctx.arc(cx, 35, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Cap / Sheriff Hat crown
      ctx.fillStyle = p.hat;
      ctx.beginPath();
      ctx.ellipse(48, 24, 21, 12, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(27, 21, 42, 7);
      // White front panel (Dustin) or Sheriff star / Camo band
      if (p.hatAccent) {
        ctx.fillStyle = p.hatAccent;
        if (id === 'hopper') {
          ctx.fillRect(45, 21, 6, 5);
        } else {
          ctx.fillRect(36, 17, 24, 9);
        }
      }
      // Hat brim
      ctx.fillStyle = p.hat;
      ctx.beginPath();
      ctx.ellipse(48, 28, id === 'hopper' ? 28 : 24, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#09070d';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      // Rich volumetric 1980s hair silhouette
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.moveTo(26, 36);
      ctx.quadraticCurveTo(24, 14, 48, 13);
      ctx.quadraticCurveTo(72, 14, 70, 36);
      ctx.quadraticCurveTo(64, 24, 48, 26);
      ctx.quadraticCurveTo(32, 24, 26, 36);
      ctx.closePath();
      ctx.fill();
      // Feathered hair sheen highlights
      ctx.strokeStyle = p.hairHi;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(34, 20);
      ctx.quadraticCurveTo(48, 15, 62, 20);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(32, 25);
      ctx.quadraticCurveTo(46, 21, 58, 24);
      ctx.stroke();
      // Steve's extra feathered quiff height
      if (id === 'steve') {
        ctx.fillStyle = p.hair;
        ctx.beginPath();
        ctx.ellipse(48, 16, 18, 9, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.hairHi;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(35, 16);
        ctx.quadraticCurveTo(48, 10, 62, 16);
        ctx.stroke();
      }
    }

    // Max's iconic Walkman headphones
    if (id === 'max') {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(48, 36, 24, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(21, 35, 6, 14);
      ctx.fillRect(69, 35, 6, 14);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(22, 37, 4, 10);
      ctx.fillRect(70, 37, 4, 10);
    }
  }

  // Subtle pixel-dither texture overlay for crisp HD pixel-art cohesion
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let y = 0; y < 96; y += 3) {
    ctx.fillRect(0, y, 96, 1);
  }
  ctx.restore();

  const url = canvas.toDataURL();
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

  const drawRounded = (rx: number, ry: number, rw: number, rh: number, r: number, fillCol: string) => {
    ctx.fillStyle = c(fillCol);
    ctx.beginPath();
    ctx.roundRect(Math.round(rx), Math.round(ry - bob), Math.round(rw), Math.round(rh), r);
    ctx.fill();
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
/* 4. HIGH-DETAIL 48x48 MULTI-VARIANT BIOME TILES (NO REPETITIVE GRID LOOK!)  */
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

  const size = 48;
  const c = createOffscreenCanvas(size, size);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Fine micro-grain helper for realistic pixel-art surface texture
  const addGrain = (density: number, lightCol: string, darkCol: string, seed: number) => {
    for (let i = 0; i < density; i++) {
      const gx = Math.floor(hash2d(i, v, seed) * 24) * 2;
      const gy = Math.floor(hash2d(i + 37, v, seed + 11) * 24) * 2;
      ctx.fillStyle = i % 2 === 0 ? lightCol : darkCol;
      ctx.fillRect(gx, gy, 2, 2);
    }
  };

  if (tile === 0) {
    // Realistic weathered 1986 Hawkins rain-slicked asphalt (NO repeating dash per tile!)
    ctx.fillStyle = '#252b3b';
    ctx.fillRect(0, 0, size, size);
    addGrain(46, '#30374c', '#1c212e', 101);

    // Subtle aggregate cracks & tar patches depending on variant
    if (v === 1) {
      ctx.fillStyle = '#181c28';
      ctx.fillRect(10, 14, 14, 2);
      ctx.fillRect(22, 16, 2, 10);
      ctx.fillRect(24, 24, 8, 2);
    } else if (v === 2) {
      // Wet asphalt puddle reflecting cool moonlight
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.ellipse(24, 26, 15, 9, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
      ctx.fillRect(16, 22, 10, 2);
    } else if (v === 3) {
      // Subtle patched tarmac sheen
      ctx.fillStyle = '#202636';
      ctx.fillRect(6, 8, 20, 16);
      ctx.fillStyle = '#2e364a';
      ctx.fillRect(6, 8, 20, 2);
    }
  } else if (tile === 1) {
    // 2.5D Architectural Roof vs Front-Facing Brick/Stone Facade
    const roofBase =
      biome === 'creel_house'
        ? '#261720'
        : biome === 'lab'
        ? '#212b3a'
        : biome === 'school'
        ? '#2a3342'
        : '#221e2e';
    const roofHi =
      biome === 'creel_house'
        ? '#3b2432'
        : biome === 'lab'
        ? '#314054'
        : '#352f47';

    if (!isFrontWall) {
      // Top-down architectural roof shingles / HVAC vents / slate panels
      ctx.fillStyle = roofBase;
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 8) {
        ctx.fillStyle = y % 16 === 0 ? roofHi : roofBase;
        ctx.fillRect(0, y, size, 6);
        ctx.fillStyle = '#14111c';
        ctx.fillRect(0, y + 6, size, 2);
      }
      addGrain(20, 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.12)', 201);
      if (v === 2 && (biome === 'hawkins' || biome === 'lab' || biome === 'school')) {
        // Rooftop metallic AC vent / skylight detail
        ctx.fillStyle = '#151924';
        ctx.fillRect(10, 10, 28, 24);
        ctx.fillStyle = '#3b475e';
        ctx.fillRect(12, 12, 24, 20);
        ctx.fillStyle = '#1e2636';
        for (let sy = 15; sy < 30; sy += 4) {
          ctx.fillRect(15, sy, 18, 2);
        }
      }
    } else {
      // Front-facing building wall facade with cornice, realistic bricks, & warm glowing windows
      const wallBase =
        biome === 'creel_house'
          ? '#4b2c36'
          : biome === 'lab'
          ? '#3b4a5e'
          : biome === 'school'
          ? '#593b3b'
          : '#43354a';
      const wallBrick =
        biome === 'creel_house'
          ? '#633c48'
          : biome === 'lab'
          ? '#4c5f78'
          : biome === 'school'
          ? '#734d4d'
          : '#594763';

      ctx.fillStyle = roofBase;
      ctx.fillRect(0, 0, size, 12);
      // Stone cornice trim
      ctx.fillStyle = '#8b87a8';
      ctx.fillRect(0, 10, size, 3);
      ctx.fillStyle = '#191524';
      ctx.fillRect(0, 13, size, 2);

      // Wall masonry body
      ctx.fillStyle = wallBase;
      ctx.fillRect(0, 15, size, 33);
      for (let ry = 17; ry < 44; ry += 6) {
        const offset = ((ry - 17) / 6) % 2 === 0 ? 0 : 6;
        for (let rx = -offset; rx < size; rx += 12) {
          ctx.fillStyle = wallBrick;
          ctx.fillRect(rx + 1, ry, 10, 4);
        }
      }
      // Baseboard plinth
      ctx.fillStyle = '#1b1724';
      ctx.fillRect(0, 44, size, 4);

      // Illuminated 1986 storefront / Victorian / lab windows on variants 0 & 2
      if (v === 0 || v === 2) {
        const winGlow =
          biome === 'creel_house'
            ? '#b91c3c'
            : biome === 'lab'
            ? '#38bdf8'
            : '#f59e0b';
        const winCore =
          biome === 'creel_house'
            ? '#fda4af'
            : biome === 'lab'
            ? '#bae6fd'
            : '#fef3c7';
        ctx.fillStyle = '#14111c';
        ctx.fillRect(10, 19, 28, 20);
        ctx.fillStyle = winGlow;
        ctx.fillRect(12, 21, 24, 16);
        ctx.fillStyle = winCore;
        ctx.fillRect(14, 23, 9, 6);
        ctx.fillRect(25, 23, 9, 6);
        // Window muntins & sill
        ctx.fillStyle = '#1f1b29';
        ctx.fillRect(23, 21, 2, 16);
        ctx.fillRect(12, 29, 24, 2);
        ctx.fillStyle = '#736d8a';
        ctx.fillRect(8, 39, 32, 3);
      }
    }
  } else if (tile === 2) {
    // Rich nocturnal Hawkins meadow grass with multi-tone blades, clover, and soil depth
    const bg = biome === 'cemetery' ? '#1f3334' : '#1b362b';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    addGrain(40, biome === 'cemetery' ? '#2a4547' : '#254a3a', '#13261e', 301);

    // Individual pixel-art grass tufts
    for (let i = 0; i < 8; i++) {
      const gx = 4 + Math.floor(hash2d(i, v, 311) * 38);
      const gy = 6 + Math.floor(hash2d(i + 19, v, 317) * 36);
      ctx.fillStyle = '#12241c';
      ctx.fillRect(gx, gy + 4, 6, 2);
      ctx.fillStyle = biome === 'cemetery' ? '#365b5c' : '#2f634c';
      ctx.fillRect(gx, gy, 2, 5);
      ctx.fillRect(gx + 3, gy - 1, 2, 6);
      ctx.fillStyle = biome === 'cemetery' ? '#4d7d7d' : '#458a6a';
      ctx.fillRect(gx + 3, gy - 1, 2, 2);
    }
    // Occasional tiny wildflower or fallen autumn leaf
    if (v === 3 && biome === 'forest') {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(16, 20, 4, 2);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(32, 34, 3, 2);
    }
  } else if (tile === 3) {
    // Layered moonlit Mirkwood pine tree with grounded trunk, canopy shadow, & needle clusters
    ctx.fillStyle = biome === 'cemetery' ? '#1c2e30' : '#182e24';
    ctx.fillRect(0, 0, size, size);
    // Cast forest canopy shadow
    ctx.fillStyle = 'rgba(6, 12, 10, 0.6)';
    ctx.beginPath();
    ctx.ellipse(25, 38, 19, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Textured bark trunk
    ctx.fillStyle = '#3b2216';
    ctx.fillRect(20, 28, 8, 14);
    ctx.fillStyle = '#5c3825';
    ctx.fillRect(21, 28, 3, 13);
    // Tiered dark pine boughs with crisp moonlit top rim
    const tiers = [
      { y: 24, rx: 19, ry: 11, col: '#133326' },
      { y: 17, rx: 16, ry: 9, col: '#1c4a37' },
      { y: 11, rx: 12, ry: 7.5, col: '#28634b' },
      { y: 6, rx: 7, ry: 5, col: '#3a8566' },
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.col;
      ctx.beginPath();
      ctx.ellipse(24 + (v - 1.5) * 0.8, t.y, t.rx, t.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Moonlit needle rim flecks
    ctx.fillStyle = '#6ee7b7';
    ctx.globalAlpha = 0.32;
    ctx.fillRect(20, 4, 6, 2);
    ctx.fillRect(15, 10, 8, 2);
    ctx.fillRect(26, 15, 7, 2);
    ctx.globalAlpha = 1;
  } else if (tile === 4) {
    // Creel House aged Victorian mahogany planks with wood grain & nail heads
    ctx.fillStyle = '#472c20';
    ctx.fillRect(0, 0, size, size);
    const tones = ['#543426', '#4a2e22', '#5c392a', '#43291e'];
    for (let row = 0; row < 4; row++) {
      const y = row * 12;
      ctx.fillStyle = tones[(row + v) % tones.length];
      ctx.fillRect(0, y, size, 10);
      // Subtle wood grain streaks
      ctx.fillStyle = 'rgba(255, 220, 185, 0.06)';
      ctx.fillRect(4 + ((row * 9 + v * 7) % 24), y + 3, 18, 2);
      ctx.fillStyle = '#26160f';
      ctx.fillRect(0, y + 10, size, 2);
      // Plank seam + nails
      const seamX = (row * 17 + v * 11) % 40 + 4;
      ctx.fillRect(seamX, y, 2, 10);
      ctx.fillStyle = '#170d09';
      ctx.fillRect(seamX + 3, y + 2, 2, 2);
      ctx.fillRect(seamX + 3, y + 7, 2, 2);
    }
  } else if (tile === 5) {
    // 1980s School / Hawkins Lab waxed checkered linoleum with fluorescent floor sheen
    ctx.fillStyle = '#2d3a4d';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#3b4c63';
    ctx.fillRect(0, 0, 24, 24);
    ctx.fillRect(24, 24, 24, 24);
    // Grout lines
    ctx.fillStyle = '#1e2736';
    ctx.fillRect(0, 23, size, 2);
    ctx.fillRect(23, 0, 2, size);
    ctx.fillRect(0, 47, size, 1);
    ctx.fillRect(47, 0, 1, size);
    // Scuff & glossy tile highlight
    ctx.fillStyle = biome === 'lab' ? 'rgba(125, 211, 252, 0.14)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(3, 3, 10, 3);
    ctx.fillRect(27, 27, 10, 3);
    if (v === 2) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(14, 30, 14, 4);
    }
  } else if (tile === 6) {
    // Deep water / NINA isolation tank with layered caustic depth
    ctx.fillStyle = biome === 'lab' ? '#0b4459' : '#0f2d4a';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = biome === 'lab' ? '#0e5873' : '#163f66';
    ctx.fillRect(0, 6, size, 14);
    ctx.fillRect(0, 28, size, 12);
    ctx.fillStyle = biome === 'lab' ? '#7dd3fc' : '#60a5fa';
    ctx.globalAlpha = 0.45;
    ctx.fillRect(6 + v * 4, 10, 14, 2);
    ctx.fillRect(20 - v * 3, 32, 16, 2);
    ctx.globalAlpha = 1;
  } else if (tile === 7) {
    // Upside Down glistening organic crust with bioluminescent crimson capillary vines
    ctx.fillStyle = '#220f1c';
    ctx.fillRect(0, 0, size, size);
    addGrain(48, '#36182c', '#140810', 701);
    // Raised sinew ridges
    ctx.strokeStyle = '#4a1830';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 10 + v * 7);
    ctx.bezierCurveTo(16, 4 + v * 5, 32, 34 - v * 4, 48, 22 + v * 3);
    ctx.stroke();
    ctx.strokeStyle = '#9f1239';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(4, 42 - v * 6);
    ctx.quadraticCurveTo(24, 20, 44, 12 + v * 5);
    ctx.stroke();
    if (v === 1 || v === 3) {
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(18 + v * 4, 14 + v * 5, 3, 3);
    }
  } else if (tile === 8) {
    // Upside Down thick fleshy vine wall with pulsing rib tendons
    ctx.fillStyle = '#180812';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#381226';
    ctx.beginPath();
    ctx.roundRect(2, 2, 44, 44, 6);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i % 2 === 0 ? '#6e1938' : '#4f1229';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(6 + i * 11, 2);
      ctx.quadraticCurveTo(12 + i * 9, 24, 5 + i * 11, 46);
      ctx.stroke();
    }
    ctx.fillStyle = '#be123c';
    ctx.fillRect(14, 18, 20, 6);
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(19, 20, 9, 2);
  } else if (tile === 9) {
    // Creel House intricate Victorian damask carpet with gold thread borders
    ctx.fillStyle = '#5e162a';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#751c35';
    ctx.fillRect(4, 4, 40, 40);
    ctx.strokeStyle = '#9f2a47';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, 32, 32);
    // Ornamental diamond motif
    ctx.fillStyle = '#4a1020';
    ctx.beginPath();
    ctx.moveTo(24, 10);
    ctx.lineTo(38, 24);
    ctx.lineTo(24, 38);
    ctx.lineTo(10, 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c28b42';
    ctx.fillRect(22, 22, 4, 4);
  } else if (tile === 10) {
    // Forest / Cemetery earthy gravel path with pebbles & worn ruts
    ctx.fillStyle = '#3b332c';
    ctx.fillRect(0, 0, size, size);
    addGrain(52, '#52473d', '#2b2520', 1001);
    ctx.fillStyle = '#63564a';
    ctx.fillRect(8 + v * 6, 12, 5, 3);
    ctx.fillRect(28 - v * 4, 32, 6, 3);
    ctx.fillStyle = '#26201b';
    ctx.fillRect(10 + v * 6, 15, 5, 2);
  } else {
    // Tile 11: Moonlit Hawkins plaza cobblestone with realistic mortar bevels
    ctx.fillStyle = '#232636';
    ctx.fillRect(0, 0, size, size);
    const stones = [
      [2, 2, 20, 20],
      [25, 2, 21, 20],
      [2, 25, 13, 21],
      [18, 25, 28, 21],
    ];
    stones.forEach(([sx, sy, sw, sh], idx) => {
      const shade = ['#3a3f57', '#353a50', '#40455e', '#32374c'][(idx + v) % 4];
      ctx.fillStyle = shade;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.1)';
      ctx.fillRect(sx, sy, sw, 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(sx, sy + sh - 2, sw, 2);
    });
  }

  TILE_CACHE.set(key, c);
  return c;
}

/* -------------------------------------------------------------------------- */
/* 5. BAKED SCENERY PROPS (1986 CARS, STREETLAMPS, GRAVESTONES, CRATES)       */
/* -------------------------------------------------------------------------- */
export function drawBakedSceneryProp(
  ctx: CanvasRenderingContext2D,
  kind: 'retro_car' | 'streetlamp' | 'gravestone' | 'lab_pod' | 'creel_table' | 'vine_cluster',
  x: number,
  y: number,
  color = '#7f1d1d'
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  if (kind === 'retro_car') {
    // 1986 Hawkins station wagon / sedan parked along the curb
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.roundRect(-36, -15, 76, 36, 8);
    ctx.fill();
    // Wheels
    ctx.fillStyle = '#09090d';
    ctx.fillRect(-28, -19, 12, 5);
    ctx.fillRect(14, -19, 12, 5);
    ctx.fillRect(-28, 14, 12, 5);
    ctx.fillRect(14, 14, 12, 5);
    // Metallic chassis
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-35, -17, 70, 34, 6);
    ctx.fill();
    ctx.strokeStyle = '#111018';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Chrome bumpers
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-37, -14, 3, 28);
    ctx.fillRect(34, -14, 3, 28);
    // Windshield & rear glass reflecting night sky
    ctx.fillStyle = '#17253d';
    ctx.beginPath();
    ctx.roundRect(-18, -13, 36, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#334e78';
    ctx.fillRect(-15, -11, 8, 22);
    ctx.fillRect(8, -11, 7, 22);
    // Roof panel with subtle moonlight highlight
    ctx.fillStyle = color;
    ctx.fillRect(-6, -12, 14, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(-5, -10, 12, 4);
    // Warm amber headlights & crimson taillights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(33, -13, 3, 6);
    ctx.fillRect(33, 7, 3, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-36, -13, 3, 6);
    ctx.fillRect(-36, 7, 3, 6);
  } else if (kind === 'streetlamp') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b3140';
    ctx.fillRect(-3, -34, 6, 40);
    ctx.fillStyle = '#4b556b';
    ctx.fillRect(-1, -34, 2, 40);
    ctx.fillStyle = '#1f2430';
    ctx.fillRect(-7, -38, 14, 5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-5, -33, 10, 4);
  } else if (kind === 'gravestone') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(2, 10, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b4252';
    ctx.beginPath();
    ctx.roundRect(-11, -18, 22, 28, [10, 10, 2, 2]);
    ctx.fill();
    ctx.fillStyle = '#566075';
    ctx.fillRect(-9, -15, 4, 22);
    ctx.fillStyle = '#242936';
    ctx.fillRect(-6, -8, 12, 2);
    ctx.fillRect(-4, -3, 8, 2);
    ctx.fillStyle = '#2a4d3f';
    ctx.fillRect(-11, 5, 8, 4);
  } else if (kind === 'lab_pod') {
    ctx.fillStyle = '#17202e';
    ctx.beginPath();
    ctx.roundRect(-18, -14, 36, 28, 5);
    ctx.fill();
    ctx.fillStyle = '#0e4c63';
    ctx.fillRect(-14, -10, 28, 18);
    ctx.fillStyle = '#7dd3fc';
    ctx.globalAlpha = 0.45;
    ctx.fillRect(-11, -7, 8, 12);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-14, 10, 6, 2);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(-5, 10, 6, 2);
  } else if (kind === 'creel_table') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-20, -10, 42, 24);
    ctx.fillStyle = '#472518';
    ctx.fillRect(-20, -12, 40, 22);
    ctx.fillStyle = '#633524';
    ctx.fillRect(-18, -10, 36, 18);
    // Flickering antique brass candelabrum
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-6, -4, 12, 3);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-5, -10, 2, 6);
    ctx.fillRect(3, -10, 2, 6);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-5, -13, 2, 3);
    ctx.fillRect(3, -13, 2, 3);
  } else if (kind === 'vine_cluster') {
    ctx.strokeStyle = '#5c142c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, 8);
    ctx.bezierCurveTo(-6, -10, 8, 12, 20, -6);
    ctx.stroke();
    ctx.strokeStyle = '#9f1239';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.quadraticCurveTo(0, 6, 16, 10);
    ctx.stroke();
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

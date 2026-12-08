import type { CharacterId, Direction, EnemyKind, TileType } from './types';

type PixelGrid = string[];

function createOffscreenCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawGridToCanvas(
  grid: PixelGrid,
  palette: Record<string, string>,
  scale: number
): HTMLCanvasElement {
  const h = grid.length;
  const w = grid[0].length;
  const canvas = createOffscreenCanvas(w * scale, h * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return canvas;
}

interface CharacterPalette {
  hair: string;
  hairHi: string;
  skin: string;
  skinSh: string;
  jacket: string;
  jacketSh: string;
  shirt: string;
  pants: string;
  accent: string;
  eye: string;
  hat?: string;
}

export const CHARACTER_PALETTES: Record<
  CharacterId | 'robin' | 'eddie' | 'joyce' | 'hopper' | 'vecna' | 'owens',
  CharacterPalette
> = {
  eleven: {
    hair: '#4a2c1d',
    hairHi: '#6b422d',
    skin: '#f2c6a8',
    skinSh: '#d49a7c',
    jacket: '#253a5e',
    jacketSh: '#172540',
    shirt: '#d9778b',
    pants: '#1f2937',
    accent: '#e11d48',
    eye: '#1c1917',
  },
  steve: {
    hair: '#3d2518',
    hairHi: '#69422b',
    skin: '#f0c2a0',
    skinSh: '#cf9574',
    jacket: '#3b5998',
    jacketSh: '#243a69',
    shirt: '#e5e7eb',
    pants: '#334155',
    accent: '#f59e0b',
    eye: '#1c1917',
  },
  max: {
    hair: '#c2410c',
    hairHi: '#ea580c',
    skin: '#f7cbb0',
    skinSh: '#d89d7f',
    jacket: '#1d4ed8',
    jacketSh: '#1e3a8a',
    shirt: '#fde047',
    pants: '#1e293b',
    accent: '#fb7185',
    eye: '#0f172a',
  },
  dustin: {
    hair: '#452616',
    hairHi: '#6d3e24',
    skin: '#f2c4a6',
    skinSh: '#cf9777',
    jacket: '#15803d',
    jacketSh: '#14532d',
    shirt: '#facc15',
    pants: '#374151',
    accent: '#38bdf8',
    eye: '#1c1917',
    hat: '#2563eb',
  },
  lucas: {
    hair: '#1c1411',
    hairHi: '#332520',
    skin: '#7c4b30',
    skinSh: '#5c341f',
    jacket: '#166534',
    jacketSh: '#0f4724',
    shirt: '#eab308',
    pants: '#1f2937',
    accent: '#34d399',
    eye: '#0a0a0a',
    hat: '#4d7c0f',
  },
  nancy: {
    hair: '#5c3322',
    hairHi: '#854d35',
    skin: '#f5cab0',
    skinSh: '#d69d80',
    jacket: '#7f1d1d',
    jacketSh: '#521111',
    shirt: '#fef3c7',
    pants: '#27272a',
    accent: '#c084fc',
    eye: '#1c1917',
  },
  robin: {
    hair: '#78482a',
    hairHi: '#a1623d',
    skin: '#f5cbb2',
    skinSh: '#d49d80',
    jacket: '#1e40af',
    jacketSh: '#1e3a8a',
    shirt: '#facc15',
    pants: '#334155',
    accent: '#60a5fa',
    eye: '#1c1917',
  },
  eddie: {
    hair: '#1f1614',
    hairHi: '#3b2b27',
    skin: '#f0c4a8',
    skinSh: '#cc977a',
    jacket: '#1f2937',
    jacketSh: '#111827',
    shirt: '#f3f4f6',
    pants: '#0f172a',
    accent: '#ef4444',
    eye: '#111827',
  },
  joyce: {
    hair: '#3d2419',
    hairHi: '#5e3827',
    skin: '#f0c1a5',
    skinSh: '#ce9576',
    jacket: '#4d5d42',
    jacketSh: '#34402d',
    shirt: '#d6c5b3',
    pants: '#292524',
    accent: '#fbbf24',
    eye: '#1c1917',
  },
  hopper: {
    hair: '#4a3222',
    hairHi: '#6b4933',
    skin: '#eab696',
    skinSh: '#c48d6d',
    jacket: '#a1865f',
    jacketSh: '#786244',
    shirt: '#d4c3a3',
    pants: '#443a2e',
    accent: '#f59e0b',
    eye: '#1c1917',
    hat: '#856b47',
  },
  vecna: {
    hair: '#3b1521',
    hairHi: '#6e1d32',
    skin: '#4a3a44',
    skinSh: '#2b1e28',
    jacket: '#5e172a',
    jacketSh: '#2e0b16',
    shirt: '#7f1d1d',
    pants: '#24141d',
    accent: '#f43f5e',
    eye: '#bae6fd',
  },
  owens: {
    hair: '#9ca3af',
    hairHi: '#d1d5db',
    skin: '#efc2a5',
    skinSh: '#cc9678',
    jacket: '#e5e7eb',
    jacketSh: '#9ca3af',
    shirt: '#38bdf8',
    pants: '#374151',
    accent: '#38bdf8',
    eye: '#111827',
  },
};

const PORTRAIT_CACHE = new Map<string, string>();
const TILE_CACHE = new Map<string, HTMLCanvasElement>();
const PROP_CACHE = new Map<string, HTMLCanvasElement>();

export function getPortraitDataUrl(
  id: CharacterId | 'robin' | 'eddie' | 'joyce' | 'hopper' | 'vecna' | 'owens' | 'narrator'
): string {
  if (PORTRAIT_CACHE.has(id)) return PORTRAIT_CACHE.get(id)!;

  const p = id === 'narrator' ? CHARACTER_PALETTES.eleven : CHARACTER_PALETTES[id];
  const isVecna = id === 'vecna';
  const hasHat = Boolean(p.hat);

  const grid: PixelGrid = isVecna
    ? [
        '................',
        '....oooooooo....',
        '...oVVVVVVVVo...',
        '..oVVsVsVsVVVo..',
        '..oVsssssssVVo..',
        '..osEesVsEeso...',
        '..ossssssssso...',
        '..osssVVsssso...',
        '...oVsVVVsVo....',
        '...oVsssssVo....',
        '..oOVVVVVVVOo...',
        '.oOOVVAVAVVOOo..',
        '.oOOVAVVVAVOOo..',
        '.oOOVVVVVVVOOo..',
        '..oOVVAVAVVOo...',
        '................',
      ]
    : [
        '................',
        hasHat ? '....oTTTTTTo....' : '....ohhhhhho....',
        hasHat ? '...oTTTTTTTTTo..' : '...ohHHHHHHho...',
        '...ohHhhhhhho...',
        '..ohHssssssHho..',
        '..ohsEssssEsho..',
        '..ohssssssssho..',
        '..ohsSssssSsho..',
        '...ohsSSSSsho...',
        '....osssssso....',
        '..ooJJSSSJJo....',
        '.oJJJJAAAJJJJo..',
        '.oJJjJAAAJjJJo..',
        '.oJJjJJJJJjJJo..',
        '..oJjJJJJJjJo...',
        '................',
      ];

  const palette: Record<string, string> = isVecna
    ? {
        o: '#09040a',
        V: p.jacket,
        O: p.jacketSh,
        s: p.skin,
        E: p.eye,
        e: '#ffffff',
        A: p.accent,
      }
    : {
        o: '#0b0a10',
        h: p.hair,
        H: p.hairHi,
        T: p.hat || p.hair,
        s: p.skin,
        S: p.skinSh,
        E: p.eye,
        J: p.jacket,
        j: p.jacketSh,
        A: p.shirt,
      };

  const canvas = createOffscreenCanvas(48, 48);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Atmospheric dark portrait background
  const grad = ctx.createRadialGradient(24, 22, 4, 24, 24, 30);
  grad.addColorStop(0, isVecna ? '#4c0b1d' : '#1e2438');
  grad.addColorStop(1, '#090910');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 48, 48);

  // Subtle rim light halo
  ctx.fillStyle = p.accent + '28';
  ctx.fillRect(6, 6, 36, 36);

  const sprite = drawGridToCanvas(grid, palette, 3);
  ctx.drawImage(sprite, 0, 0);

  // Max headphones or Eleven nosebleed detail
  if (id === 'max') {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(6, 15, 3, 9);
    ctx.fillRect(39, 15, 3, 9);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(6, 17, 3, 5);
    ctx.fillRect(39, 17, 3, 5);
  } else if (id === 'eleven') {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(21, 21, 2, 4);
  }

  const url = canvas.toDataURL();
  PORTRAIT_CACHE.set(id, url);
  return url;
}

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
  const stride = Math.sin(walkPhase) * 3.5;
  const bob = Math.abs(Math.sin(walkPhase)) * 2.2;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(scaleX, scaleY);
  const px = 2; // Crisp 2px pixel blocks

  const rect = (gx: number, gy: number, gw: number, gh: number, color: string) => {
    ctx.fillStyle = hitFlash ? '#ffffff' : color;
    ctx.fillRect(
      Math.round(gx * px),
      Math.round((gy * px) - bob),
      Math.round(gw * px),
      Math.round(gh * px)
    );
  };

  // Legs (animated walk cycle)
  const leftLegOff = Math.round(stride * 0.5);
  const rightLegOff = Math.round(-stride * 0.5);
  rect(-4, 2 + leftLegOff * 0.4, 3, 5, '#0b0a10');
  rect(-3.5, 2.5 + leftLegOff * 0.4, 2, 4, p.pants);
  rect(1, 2 + rightLegOff * 0.4, 3, 5, '#0b0a10');
  rect(1.5, 2.5 + rightLegOff * 0.4, 2, 4, p.pants);

  // Shoes
  rect(-4, 6.5 + leftLegOff * 0.4, 3.5, 1.5, '#111827');
  rect(1, 6.5 + rightLegOff * 0.4, 3.5, 1.5, '#111827');

  // Torso outline + 80s Jacket + Shirt
  rect(-6, -6, 12, 9, '#0b0a10');
  rect(-5, -5, 10, 7, p.jacket);
  rect(-5, -1, 10, 3, p.jacketSh);
  if (facing !== 'up') {
    rect(-2, -5, 4, 7, p.shirt);
  }

  // Arms
  const armSwing = isAttacking ? -3 : stride * 0.45;
  rect(-7.5, -5 + armSwing * 0.3, 2.5, 6, '#0b0a10');
  rect(-7, -4.5 + armSwing * 0.3, 1.5, 5, p.jacketSh);
  rect(5, -5 - armSwing * 0.3, 2.5, 6, '#0b0a10');
  rect(5.5, -4.5 - armSwing * 0.3, 1.5, 5, p.jacket);

  // Head
  rect(-5.5, -15, 11, 10, '#0b0a10');
  rect(-4.5, -14, 9, 8, p.skin);
  rect(-4.5, -8, 9, 2, p.skinSh);

  // Hair / Hat
  if (p.hat) {
    rect(-5.5, -16.5, 11, 4, p.hat);
    rect(-4.5, -15.5, 9, 1.5, '#ffffff');
    rect(-6, -13, 12, 1.5, p.hair);
  } else {
    rect(-5.5, -16, 11, 4.5, p.hair);
    rect(-4, -15, 7, 1.5, p.hairHi);
    if (facing === 'up') {
      rect(-4.5, -13, 9, 6, p.hair);
    } else if (facing === 'left') {
      rect(0, -14, 5, 6, p.hair);
    } else if (facing === 'right') {
      rect(-5, -14, 5, 6, p.hair);
    } else {
      // Side locks
      rect(-5.5, -13, 1.8, 5, p.hair);
      rect(3.7, -13, 1.8, 5, p.hair);
    }
  }

  // Eyes (facing-aware)
  if (facing === 'down') {
    rect(-3, -10.5, 1.6, 1.8, p.eye);
    rect(1.4, -10.5, 1.6, 1.8, p.eye);
  } else if (facing === 'left') {
    rect(-3.8, -10.5, 1.6, 1.8, p.eye);
  } else if (facing === 'right') {
    rect(2.2, -10.5, 1.6, 1.8, p.eye);
  }

  // Character signature props
  if (id === 'steve') {
    // Spiked bat
    const batOffX = facing === 'left' ? -11 : 6;
    const batAngle = isAttacking ? -5 : 0;
    rect(batOffX, -9 + batAngle, 2, 11, '#92400e');
    rect(batOffX - 0.8, -9 + batAngle, 3.6, 1, '#e5e7eb');
    rect(batOffX - 0.8, -6.5 + batAngle, 3.6, 1, '#e5e7eb');
  } else if (id === 'max') {
    // Iconic headphones
    rect(-6, -12, 1.4, 3.5, '#fb7185');
    rect(4.6, -12, 1.4, 3.5, '#fb7185');
  } else if (id === 'eleven' && isAttacking) {
    // Telekinetic crimson aura on hand
    ctx.fillStyle = 'rgba(225, 29, 72, 0.7)';
    ctx.beginPath();
    ctx.arc(facing === 'left' ? -14 : 14, -4 - bob, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'nancy') {
    const gunX = facing === 'left' ? -11 : 5;
    rect(gunX, -3, 6, 2, '#374151');
    rect(gunX + (facing === 'left' ? 4 : 0), -2, 2, 2.5, '#78350f');
  }

  ctx.restore();
}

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

  // Shadow
  const shadowRx = kind === 'vecna' || kind === 'alpha_demogorgon' ? 24 : kind === 'demogorgon' ? 18 : 14;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(0, 14, shadowRx, shadowRx * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  const fill = (c: string) => (hitFlash ? '#ffffff' : windupPulse ? '#fda4af' : c);

  if (kind === 'demodog') {
    // Muscular dark quadruped with blooming crimson petal mouth
    ctx.fillStyle = fill('#1a1622');
    ctx.fillRect(-16, -6 - bob, 32, 14);
    ctx.fillStyle = fill('#31283d');
    ctx.fillRect(-14, -4 - bob, 28, 10);
    // Legs
    const leg = Math.sin(walkPhase) * 4;
    ctx.fillStyle = fill('#1f1929');
    ctx.fillRect(-13 + leg, 6 - bob, 5, 9);
    ctx.fillRect(8 - leg, 6 - bob, 5, 9);
    // Split petal maw
    ctx.fillStyle = fill('#9f1239');
    ctx.fillRect(-19, -7 - bob, 8, 12);
    ctx.fillStyle = fill('#fda4af');
    ctx.fillRect(-18, -5 - bob, 3, 2);
    ctx.fillRect(-18, 1 - bob, 3, 2);
  } else if (kind === 'demobat') {
    // Winged Upside Down flyer with animated wings
    const flap = Math.sin(time * 15 + walkPhase) * 8;
    const hover = Math.sin(time * 6) * 5 - 10;
    ctx.fillStyle = fill('#271224');
    // Left & right leathery wings
    ctx.beginPath();
    ctx.moveTo(0, hover);
    ctx.lineTo(-22, hover - 8 + flap);
    ctx.lineTo(-16, hover + 8 + flap * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, hover);
    ctx.lineTo(22, hover - 8 + flap);
    ctx.lineTo(16, hover + 8 + flap * 0.5);
    ctx.closePath();
    ctx.fill();
    // Body & crimson eye-maw
    ctx.fillStyle = fill('#4c1d3d');
    ctx.fillRect(-6, hover - 6, 12, 13);
    ctx.fillStyle = fill('#f43f5e');
    ctx.fillRect(-3, hover - 3, 6, 5);
    // Barbed tail
    ctx.strokeStyle = fill('#581c3a');
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, hover + 7);
    ctx.quadraticCurveTo(8, hover + 15, 2, hover + 21);
    ctx.stroke();
  } else if (kind === 'thrall') {
    // Vecna-controlled levitating psychic figure
    const lev = Math.sin(time * 4.5) * 4 - 4;
    ctx.fillStyle = fill('#0c0914');
    ctx.fillRect(-10, -20 + lev, 20, 28);
    ctx.fillStyle = fill('#2c1d33');
    ctx.fillRect(-8, -18 + lev, 16, 22);
    // Floating arms
    ctx.fillStyle = fill('#1d1324');
    ctx.fillRect(-14, -14 + lev, 5, 13);
    ctx.fillRect(9, -14 + lev, 5, 13);
    // Glowing milky-crimson eyes
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(-5, -15 + lev, 3, 3);
    ctx.fillRect(2, -15 + lev, 3, 3);
    // Psychic aura ring
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -6 + lev, 16 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'mind_vine') {
    // Pulsing organic area-denial turret
    const pulse = 1 + Math.sin(time * 5) * 0.1;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = fill('#2b0f1b');
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    // Writhing outer tendrils
    ctx.strokeStyle = fill('#7f1d1d');
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.sin(time * 2 + i) * 0.25;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.stroke();
    }
    // Glowing spore core
    ctx.fillStyle = fill('#f43f5e');
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe4e6';
    ctx.beginPath();
    ctx.arc(-2, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'demogorgon' || kind === 'alpha_demogorgon') {
    const scale = kind === 'alpha_demogorgon' ? 1.38 : 1.05;
    ctx.scale(scale, scale);
    const leg = Math.sin(walkPhase) * 4;
    // Tall sinewy limbs
    ctx.fillStyle = fill('#241c29');
    ctx.fillRect(-10 + leg * 0.4, 2 - bob, 6, 14);
    ctx.fillRect(4 - leg * 0.4, 2 - bob, 6, 14);
    // Torso + ribs
    ctx.fillStyle = fill('#3b2f42');
    ctx.fillRect(-11, -16 - bob, 22, 20);
    ctx.fillStyle = fill('#574461');
    ctx.fillRect(-7, -12 - bob, 14, 3);
    ctx.fillRect(-6, -7 - bob, 12, 3);
    // Long clawed arms
    ctx.fillStyle = fill('#2d2233');
    ctx.fillRect(-17, -14 - bob, 6, 18);
    ctx.fillRect(11, -14 - bob, 6, 18);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(-17, 3 - bob, 6, 3);
    ctx.fillRect(11, 3 - bob, 6, 3);
    // Iconic 5-petal blooming head
    const petals = 5;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * 10;
      const py = -24 - bob + Math.sin(a) * 10;
      ctx.fillStyle = fill('#881337');
      ctx.beginPath();
      ctx.arc(px, py, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fill('#fda4af');
      ctx.fillRect(px - 2, py - 1.5, 4, 3);
    }
    ctx.fillStyle = '#1f0610';
    ctx.beginPath();
    ctx.arc(0, -24 - bob, 6.5, 0, Math.PI * 2);
    ctx.fill();
    if (kind === 'alpha_demogorgon') {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -10 - bob, 26 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (kind === 'vecna') {
    // Final Boss: Vecna (001) — imposing crimson-veined silhouette with psychic clock aura
    const hover = Math.sin(time * 2.5) * 3;
    // Rotating crimson clock-sigil halo behind Vecna
    ctx.save();
    ctx.translate(0, -14 + hover);
    ctx.strokeStyle = bossPhase >= 2 ? 'rgba(244, 63, 94, 0.78)' : 'rgba(190, 18, 60, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    // Clock hands rotating ominously
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(time * 0.9) * 26, Math.sin(time * 0.9) * 26);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(-time * 2.1) * 18, Math.sin(-time * 2.1) * 18);
    ctx.stroke();
    ctx.restore();

    // Writhing back tendrils
    ctx.strokeStyle = fill('#5e1024');
    ctx.lineWidth = 3.5;
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const sway = Math.sin(time * 4 + i * 1.3) * 8;
      ctx.beginPath();
      ctx.moveTo(i * 5, -16 + hover);
      ctx.quadraticCurveTo(i * 15, -26 + sway, i * 24, -6 + sway);
      ctx.stroke();
    }

    // Legs & charred muscular torso
    ctx.fillStyle = fill('#1d111a');
    ctx.fillRect(-11, 2 + hover, 8, 16);
    ctx.fillRect(3, 2 + hover, 8, 16);
    ctx.fillStyle = fill('#3b2333');
    ctx.fillRect(-14, -22 + hover, 28, 26);
    // Crimson organic veins across chest
    ctx.fillStyle = fill('#9f1239');
    ctx.fillRect(-10, -18 + hover, 4, 18);
    ctx.fillRect(6, -18 + hover, 4, 18);
    ctx.fillRect(-6, -10 + hover, 12, 4);
    // Iconic enlarged clawed left hand
    ctx.fillStyle = fill('#4a1d2d');
    ctx.fillRect(-23, -18 + hover, 9, 22);
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(-24, 3 + hover, 3, 6);
    ctx.fillRect(-20, 4 + hover, 3, 7);
    ctx.fillRect(-16, 3 + hover, 3, 6);
    // Right arm
    ctx.fillStyle = fill('#2e1926');
    ctx.fillRect(14, -18 + hover, 7, 19);
    // Head & eerie pale blue eyes
    ctx.fillStyle = fill('#4c3645');
    ctx.fillRect(-10, -37 + hover, 20, 16);
    ctx.fillStyle = fill('#7f1d1d');
    ctx.fillRect(-10, -37 + hover, 20, 4);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-6, -30 + hover, 4, 3);
    ctx.fillRect(2, -30 + hover, 4, 3);
  }

  // Non-boss HP bar above damaged enemy
  if (flash && state === 'windup') {
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, shadowRx + 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function getBiomeTileCanvas(biome: string, tile: TileType): HTMLCanvasElement {
  const key = `${biome}_${tile}`;
  if (TILE_CACHE.has(key)) return TILE_CACHE.get(key)!;

  const size = 48;
  const c = createOffscreenCanvas(size, size);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const px = 3; // 16x16 logical HD pixel grid scaled x3

  const p = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * px, y * px, w * px, h * px);
  };

  if (tile === 0) {
    // Rain-slicked 1986 Hawkins moonlit asphalt with crisp road dashes & curbs
    p(0, 0, 16, 16, '#2b3145');
    p(2, 3, 2, 1, '#39415c');
    p(10, 11, 3, 1, '#363e57');
    p(6, 7, 2, 2, '#222738');
    p(0, 15, 16, 1, '#1e2230');
    p(5, 7, 6, 2, '#d4a737'); // Crisp 1986 yellow center road dash
  } else if (tile === 1) {
    // Detailed brick / building facade or Victorian stone wall with warm lit windows
    const base =
      biome === 'creel_house'
        ? '#4a2e38'
        : biome === 'lab' || biome === 'school'
        ? '#39495e'
        : '#3d344a';
    const hi =
      biome === 'creel_house'
        ? '#66404d'
        : biome === 'lab' || biome === 'school'
        ? '#506480'
        : '#544866';
    const roof =
      biome === 'creel_house'
        ? '#26171d'
        : biome === 'lab'
        ? '#222e3d'
        : '#231e2e';

    p(0, 0, 16, 16, roof);
    p(0, 4, 16, 12, base);
    // Brick / paneling dithering
    for (let ry = 5; ry < 15; ry += 3) {
      for (let rx = (ry % 2) * 2; rx < 16; rx += 4) {
        p(rx, ry, 3, 2, hi);
      }
    }
    // Top roof cornice highlight
    p(0, 3, 16, 1, '#7c7899');
    p(0, 15, 16, 1, '#16131f');
    // Warm lit 1986 storefront / Victorian windows
    if (biome === 'hawkins' || biome === 'creel_house') {
      p(4, 7, 8, 5, '#171422');
      p(5, 8, 6, 3, biome === 'creel_house' ? '#9f1239' : '#d97706');
      p(6, 8, 3, 2, biome === 'creel_house' ? '#fda4af' : '#fde68a');
    }
  } else if (tile === 2) {
    // Rich moonlit Hawkins grass / moss with crisp pixel blades
    const bg = biome === 'cemetery' ? '#243638' : '#1f3b2f';
    p(0, 0, 16, 16, bg);
    p(2, 2, 1, 2, '#2e5744');
    p(11, 4, 1, 2, '#34634e');
    p(5, 11, 2, 1, '#2c5240');
    p(13, 13, 1, 2, '#182e24');
    p(8, 7, 2, 1, '#3e755c');
  } else if (tile === 3) {
    // Layered dark pine tree canopy with trunk & crisp moonlit rim highlights
    p(0, 0, 16, 16, '#1a3027');
    p(3, 12, 10, 4, '#10211a');
    p(6, 10, 4, 5, '#593624');
    p(2, 6, 12, 6, '#1d4535');
    p(3, 3, 10, 5, '#275e48');
    p(5, 1, 6, 4, '#367d60');
    p(7, 2, 2, 2, '#52a885');
  } else if (tile === 4) {
    // Creel Victorian mahogany hardwood floorboards
    p(0, 0, 16, 16, '#4d3024');
    for (let y = 0; y < 16; y += 4) {
      p(0, y, 16, 3, y % 8 === 0 ? '#5e3b2c' : '#543427');
      p(0, y + 3, 16, 1, '#2e1b13');
    }
    p(7, 0, 1, 4, '#2e1b13');
    p(12, 8, 1, 4, '#2e1b13');
  } else if (tile === 5) {
    // Checkered 1980s school / lab linoleum tiles
    p(0, 0, 16, 16, '#334154');
    p(0, 0, 8, 8, '#415269');
    p(8, 8, 8, 8, '#415269');
    p(0, 15, 16, 1, '#222c3b');
    p(15, 0, 1, 16, '#222c3b');
    if (biome === 'lab') {
      p(2, 2, 2, 1, '#60a5fa');
    }
  } else if (tile === 6) {
    // Deep water / NINA isolation tank with shimmering highlights
    const water = biome === 'lab' ? '#0e4c63' : '#133557';
    const shimmer = biome === 'lab' ? '#7dd3fc' : '#3b82f6';
    p(0, 0, 16, 16, water);
    p(2, 4, 5, 1, shimmer);
    p(9, 10, 5, 1, shimmer);
    p(4, 13, 3, 1, '#60a5fa');
  } else if (tile === 7) {
    // Upside Down organic crust floor with glowing crimson veins
    p(0, 0, 16, 16, '#291321');
    p(2, 3, 4, 2, '#3d1b30');
    p(9, 9, 5, 2, '#451d34');
    p(1, 12, 3, 1, '#7f1d3a');
    p(7, 4, 1, 6, '#5c182f');
    p(12, 2, 2, 2, '#be123c');
  } else if (tile === 8) {
    // Upside Down fleshy vine wall solid
    p(0, 0, 16, 16, '#1e0b16');
    p(1, 2, 14, 12, '#3d1429');
    p(2, 4, 4, 9, '#6b1936');
    p(9, 3, 5, 10, '#591630');
    p(5, 6, 6, 3, '#b91c1c');
    p(6, 7, 3, 1, '#fb7185');
  } else if (tile === 9) {
    // Creel House crimson damask carpet
    p(0, 0, 16, 16, '#6e1b31');
    p(2, 2, 12, 12, '#85223c');
    p(4, 4, 8, 8, '#591426');
    p(6, 6, 4, 4, '#b82d4d');
  } else if (tile === 10) {
    // Dirt / gravel forest & cemetery trail
    p(0, 0, 16, 16, '#423932');
    p(2, 3, 2, 2, '#574b42');
    p(10, 6, 2, 1, '#5e5045');
    p(6, 12, 3, 2, '#332b26');
    p(12, 13, 2, 1, '#6b5c4f');
  } else {
    // Tile 11: Moonlit plaza cobblestone / sanctum stone
    p(0, 0, 16, 16, '#36394f');
    p(1, 1, 6, 6, '#454963');
    p(9, 1, 6, 6, '#40445e');
    p(1, 9, 6, 6, '#3d4159');
    p(9, 9, 6, 6, '#4a4e6b');
    p(0, 7, 16, 1, '#262838');
    p(7, 0, 1, 16, '#262838');
  }

  TILE_CACHE.set(key, c);
  return c;
}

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
    // Subtle quest indicator bobbing above NPC
    if (!isCompleted) {
      const bob = Math.sin(time * 4) * 3;
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-3, -44 + bob, 6, 10);
      ctx.fillRect(-3, -31 + bob, 6, 4);
    }
    ctx.restore();
    return;
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (spriteId === 'grandfather_clock') {
    // Iconic Creel House Grandfather Clock
    ctx.fillStyle = '#1c0f0a';
    ctx.fillRect(-15, -46, 30, 58);
    ctx.fillStyle = '#452316';
    ctx.fillRect(-12, -43, 24, 52);
    ctx.fillStyle = '#26120b';
    ctx.fillRect(-8, -20, 16, 24);
    // Glowing clock face
    ctx.fillStyle = isCompleted ? '#38bdf8' : '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, -32, 9, 0, Math.PI * 2);
    ctx.fill();
    // Clock hands
    ctx.strokeStyle = '#1c0f0a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(0, -38);
    ctx.moveTo(0, -32);
    ctx.lineTo(5, -32);
    ctx.stroke();
    // Swinging gold pendulum
    const swing = Math.sin(time * 3.5) * 5;
    ctx.strokeStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(swing, -3);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(swing, -2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (spriteId === 'checkpoint') {
    // 1986 Radio / Campfire Checkpoint Beacon
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-12, -10, 24, 20);
    ctx.fillStyle = '#374151';
    ctx.fillRect(-10, -8, 20, 16);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-8, -5, 16, 8);
    // Blinking green/amber signal LED & antenna
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(6, -26, 2, 16);
    const pulse = Math.sin(time * 5) > 0;
    ctx.fillStyle = pulse ? '#34d399' : '#10b981';
    ctx.fillRect(4, -29, 6, 4);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-6, -3, 12, 3);
  } else if (spriteId === 'chest') {
    // Supply crate / chest
    ctx.fillStyle = '#1f1612';
    ctx.fillRect(-14, -10, 28, 20);
    ctx.fillStyle = isCompleted ? '#374151' : '#7c4a21';
    ctx.fillRect(-12, -8, 24, 16);
    ctx.fillStyle = isCompleted ? '#4b5563' : '#f59e0b';
    ctx.fillRect(-12, -2, 24, 3);
    ctx.fillRect(-3, -4, 6, 7);
  } else if (spriteId === 'document') {
    // Glowing collectible dossier / diary
    const bob = Math.sin(time * 3.5) * 2;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -10 + bob, 20, 22);
    ctx.fillStyle = isCompleted ? '#94a3b8' : '#fef3c7';
    ctx.fillRect(-8, -8 + bob, 16, 18);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-5, -4 + bob, 10, 2);
    ctx.fillRect(-5, 0 + bob, 10, 2);
    ctx.fillRect(-5, 4 + bob, 7, 2);
  } else if (spriteId === 'terminal') {
    // Retro 1986 CRT Terminal / Frequency Lock
    ctx.fillStyle = '#111827';
    ctx.fillRect(-14, -24, 28, 34);
    ctx.fillStyle = '#374151';
    ctx.fillRect(-12, -22, 24, 30);
    ctx.fillStyle = isCompleted ? '#10b981' : '#ef4444';
    ctx.fillRect(-9, -19, 18, 13);
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(-7, -17, 14, 9);
    // CRT scanline
    ctx.fillStyle = isCompleted ? '#6ee7b7' : '#fca5a5';
    ctx.fillRect(-6, -15 + ((Math.floor(time * 8) % 6)), 12, 2);
  } else if (spriteId === 'anchor' || spriteId === 'clock_echo') {
    // Pulsing Upside Down Psychic Anchor / Rift Echo
    const bob = Math.sin(time * 4) * 3;
    const color = isCompleted ? '#38bdf8' : '#e11d48';
    ctx.fillStyle = color + '44';
    ctx.beginPath();
    ctx.arc(0, -10 + bob, 20 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -28 + bob);
    ctx.lineTo(12, -10 + bob);
    ctx.lineTo(0, 8 + bob);
    ctx.lineTo(-12, -10 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(-2, -15 + bob, 4, 10);
  }

  ctx.restore();
}

export function clearArtCaches(): void {
  TILE_CACHE.clear();
  PROP_CACHE.clear();
}

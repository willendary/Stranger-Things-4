import type { MapId } from './types';

export type GraphicsQuality = 'high' | 'low';

export const GRAPHICS_QUALITY_STORAGE_KEY = 'st_hawkins_graphics_quality_v1';

/**
 * Cohesive Pixel-Art Visual Bible
 * - Base tile grid: 48x48 px rendered on a crisp 2px pixel-unit grid (24x24 logical pixels)
 * - Portrait grid: 48x48 logical pixels upscaled 2x (integer scaling) to 96x96
 * - Unified dark-plum ink outline (#0b0812) across all characters, props, and creatures
 */
export const PIXEL_BIBLE = {
  tileSize: 48,
  pixelUnit: 2,
  portraitLogicalSize: 48,
  portraitOutputSize: 96,
  inkOutline: '#0b0812',
  inkSoft: '#161124',
  moonRimLight: '#93c5fd',
  upsideDownRimLight: '#fb7185',
} as const;

export interface BiomePalette {
  id: MapId;
  worldTone: 'normal' | 'corrupted' | 'upside_down';
  ambientTint: string;
  ambientDarkness: number;
  fogColor: string;
  fogDensity: number;
  rimHighlight: string;
  wallTop: string;
  wallTopHi: string;
  wallParapet: string;
  wallFacade: string;
  wallBrick: string;
  windowGlow: string;
  windowCore: string;
  minimapFloor: string;
  minimapRoad: string;
  minimapWall: string;
  minimapWater: string;
  minimapRift: string;
}

export const BIOME_PALETTES: Record<MapId, BiomePalette> = {
  hawkins: {
    id: 'hawkins',
    worldTone: 'normal',
    ambientTint: '#0d152c',
    ambientDarkness: 0.22,
    fogColor: '#1e3054',
    fogDensity: 0.14,
    rimHighlight: '#93c5fd',
    wallTop: '#242236',
    wallTopHi: '#34304d',
    wallParapet: '#5d577a',
    wallFacade: '#473952',
    wallBrick: '#5e4b6b',
    windowGlow: '#f59e0b',
    windowCore: '#fef3c7',
    minimapFloor: '#243c32',
    minimapRoad: '#39435c',
    minimapWall: '#151221',
    minimapWater: '#1c4f78',
    minimapRift: '#be123c',
  },
  school: {
    id: 'school',
    worldTone: 'normal',
    ambientTint: '#0f1b2e',
    ambientDarkness: 0.28,
    fogColor: '#1e324a',
    fogDensity: 0.12,
    rimHighlight: '#bae6fd',
    wallTop: '#283142',
    wallTopHi: '#39465e',
    wallParapet: '#64748b',
    wallFacade: '#634141',
    wallBrick: '#7d5454',
    windowGlow: '#fde68a',
    windowCore: '#fffbeb',
    minimapFloor: '#3d4c63',
    minimapRoad: '#4f3b32',
    minimapWall: '#141926',
    minimapWater: '#1d4ed8',
    minimapRift: '#be123c',
  },
  forest: {
    id: 'forest',
    worldTone: 'normal',
    ambientTint: '#0b1d21',
    ambientDarkness: 0.27,
    fogColor: '#183c42',
    fogDensity: 0.2,
    rimHighlight: '#6ee7b7',
    wallTop: '#16362a',
    wallTopHi: '#245240',
    wallParapet: '#39785f',
    wallFacade: '#3b2b23',
    wallBrick: '#4f3a2f',
    windowGlow: '#fb923c',
    windowCore: '#ffedd5',
    minimapFloor: '#1f4233',
    minimapRoad: '#4d4137',
    minimapWall: '#0f211a',
    minimapWater: '#164e63',
    minimapRift: '#be123c',
  },
  cemetery: {
    id: 'cemetery',
    worldTone: 'normal',
    ambientTint: '#111229',
    ambientDarkness: 0.3,
    fogColor: '#28294f',
    fogDensity: 0.22,
    rimHighlight: '#a5b4fc',
    wallTop: '#272a3d',
    wallTopHi: '#383d57',
    wallParapet: '#62688a',
    wallFacade: '#3c4054',
    wallBrick: '#4f546e',
    windowGlow: '#93c5fd',
    windowCore: '#e0f2fe',
    minimapFloor: '#243a3c',
    minimapRoad: '#4b433c',
    minimapWall: '#141524',
    minimapWater: '#1e3a5f',
    minimapRift: '#dc2626',
  },
  creel_house: {
    id: 'creel_house',
    worldTone: 'corrupted',
    ambientTint: '#1d1018',
    ambientDarkness: 0.31,
    fogColor: '#3b1926',
    fogDensity: 0.19,
    rimHighlight: '#fda4af',
    wallTop: '#2b1822',
    wallTopHi: '#422535',
    wallParapet: '#78485e',
    wallFacade: '#522f3c',
    wallBrick: '#6b3e4f',
    windowGlow: '#e11d48',
    windowCore: '#fecdd3',
    minimapFloor: '#543528',
    minimapRoad: '#781f38',
    minimapWall: '#1b0e15',
    minimapWater: '#1d4ed8',
    minimapRift: '#e11d48',
  },
  lab: {
    id: 'lab',
    worldTone: 'normal',
    ambientTint: '#0c1c29',
    ambientDarkness: 0.26,
    fogColor: '#15394a',
    fogDensity: 0.14,
    rimHighlight: '#7dd3fc',
    wallTop: '#202d3d',
    wallTopHi: '#2f4259',
    wallParapet: '#647d99',
    wallFacade: '#3d5066',
    wallBrick: '#4f6782',
    windowGlow: '#38bdf8',
    windowCore: '#e0f2fe',
    minimapFloor: '#364a5e',
    minimapRoad: '#49586b',
    minimapWall: '#121b26',
    minimapWater: '#0e7490',
    minimapRift: '#be123c',
  },
  underground: {
    id: 'underground',
    worldTone: 'upside_down',
    ambientTint: '#1f0b18',
    ambientDarkness: 0.32,
    fogColor: '#451228',
    fogDensity: 0.24,
    rimHighlight: '#fb7185',
    wallTop: '#260d1b',
    wallTopHi: '#3d152c',
    wallParapet: '#7a2248',
    wallFacade: '#3b1629',
    wallBrick: '#541e3a',
    windowGlow: '#fb7185',
    windowCore: '#ffe4e6',
    minimapFloor: '#331728',
    minimapRoad: '#453d4f',
    minimapWall: '#14070e',
    minimapWater: '#164e63',
    minimapRift: '#e11d48',
  },
  upside_down: {
    id: 'upside_down',
    worldTone: 'upside_down',
    ambientTint: '#240712',
    ambientDarkness: 0.31,
    fogColor: '#590d24',
    fogDensity: 0.28,
    rimHighlight: '#f43f5e',
    wallTop: '#290a17',
    wallTopHi: '#451026',
    wallParapet: '#9f1239',
    wallFacade: '#401125',
    wallBrick: '#5e1735',
    windowGlow: '#f43f5e',
    windowCore: '#ffe4e6',
    minimapFloor: '#361324',
    minimapRoad: '#47283a',
    minimapWall: '#14050c',
    minimapWater: '#1e293b',
    minimapRift: '#f43f5e',
  },
};

export interface GraphicsQualityConfig {
  quality: GraphicsQuality;
  label: string;
  description: string;
  lightmapScaleDivisor: number;
  maxActiveParticles: number;
  ambientMoteRateMultiplier: number;
  enableBloomPass: boolean;
  enableWeatherStreaks: boolean;
  enableFogWisps: boolean;
  enablePortalVortexRings: boolean;
  enableGroundReflections: boolean;
}

export const GRAPHICS_QUALITY_PRESETS: Record<GraphicsQuality, GraphicsQualityConfig> = {
  high: {
    quality: 'high',
    label: 'Alta',
    description: 'Iluminação completa, reflexos neon, chuva, névoa volumétrica e partículas cheias.',
    lightmapScaleDivisor: 4,
    maxActiveParticles: 260,
    ambientMoteRateMultiplier: 1,
    enableBloomPass: true,
    enableWeatherStreaks: true,
    enableFogWisps: true,
    enablePortalVortexRings: true,
    enableGroundReflections: true,
  },
  low: {
    quality: 'low',
    label: 'Reduzida',
    description: 'Modo leve para Android modesto: menos partículas e sem camadas extras de névoa/bloom.',
    lightmapScaleDivisor: 6,
    maxActiveParticles: 90,
    ambientMoteRateMultiplier: 0.35,
    enableBloomPass: false,
    enableWeatherStreaks: false,
    enableFogWisps: false,
    enablePortalVortexRings: false,
    enableGroundReflections: false,
  },
};

export function normalizeGraphicsQuality(raw: unknown): GraphicsQuality {
  return raw === 'low' ? 'low' : 'high';
}

export function loadGraphicsQualityPreference(): GraphicsQuality {
  try {
    if (typeof localStorage === 'undefined') return 'high';
    return normalizeGraphicsQuality(localStorage.getItem(GRAPHICS_QUALITY_STORAGE_KEY));
  } catch {
    return 'high';
  }
}

export function saveGraphicsQualityPreference(quality: GraphicsQuality): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(GRAPHICS_QUALITY_STORAGE_KEY, normalizeGraphicsQuality(quality));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export interface LoopLifecycleState {
  running: boolean;
  documentHidden: boolean;
  titleOnlyMode: boolean;
  paused: boolean;
  needsPausedRender: boolean;
}

/**
 * Determines whether the canvas requestAnimationFrame loop should keep scheduling frames.
 * Stops completely when hidden in background, paused (after one static redraw), or on the
 * opaque Title Screen (eliminating idle 60 FPS CPU/battery drain).
 */
export function shouldKeepGameLoopAlive(state: LoopLifecycleState): boolean {
  if (!state.running || state.documentHidden) return false;
  if (state.titleOnlyMode || state.paused) {
    return state.needsPausedRender;
  }
  return true;
}

export function isWithinCameraViewport(
  x: number,
  y: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  margin = 96
): boolean {
  return (
    x >= camX - margin &&
    x <= camX + viewW + margin &&
    y >= camY - margin &&
    y <= camY + viewH + margin
  );
}

export function computeEffectiveCanvasDimensions(
  cssWidth: number,
  cssHeight: number,
  lightmapScaleDivisor: number
): { viewW: number; viewH: number; lightW: number; lightH: number } {
  const safeW = Number.isFinite(cssWidth) ? cssWidth : 320;
  const safeH = Number.isFinite(cssHeight) ? cssHeight : 240;
  const safeDiv = Number.isFinite(lightmapScaleDivisor) && lightmapScaleDivisor > 0 ? lightmapScaleDivisor : 4;
  const viewW = Math.max(320, Math.floor(safeW));
  const viewH = Math.max(240, Math.floor(safeH));
  return {
    viewW,
    viewH,
    lightW: Math.max(96, Math.floor(viewW / safeDiv)),
    lightH: Math.max(72, Math.floor(viewH / safeDiv)),
  };
}


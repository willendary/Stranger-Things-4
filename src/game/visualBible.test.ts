import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_MAPS } from './maps';
import type { MapId } from './types';
import {
  BIOME_PALETTES,
  computeEffectiveCanvasDimensions,
  GRAPHICS_QUALITY_PRESETS,
  isWithinCameraViewport,
  normalizeGraphicsQuality,
  PIXEL_BIBLE,
  shouldKeepGameLoopAlive,
} from './visualBible';

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

test('pixel visual bible enforces integer scaling and cohesive grid proportions', () => {
  assert.equal(PIXEL_BIBLE.tileSize % PIXEL_BIBLE.pixelUnit, 0);
  assert.equal(PIXEL_BIBLE.portraitOutputSize % PIXEL_BIBLE.portraitLogicalSize, 0);
  assert.equal(PIXEL_BIBLE.portraitOutputSize / PIXEL_BIBLE.portraitLogicalSize, 2);
  assert.match(PIXEL_BIBLE.inkOutline, HEX_COLOR_RE);
  assert.match(PIXEL_BIBLE.moonRimLight, HEX_COLOR_RE);
  assert.match(PIXEL_BIBLE.upsideDownRimLight, HEX_COLOR_RE);
});

test('all 34 campaign maps have a valid, readable biome palette with Normal vs Upside Down contrast', () => {
  const mapIds = Object.keys(GAME_MAPS) as MapId[];
  assert.equal(mapIds.length, 34);

  for (const id of mapIds) {
    const palette = BIOME_PALETTES[id];
    assert.ok(palette, `Missing biome palette for map ${id}`);
    assert.equal(palette.id, id);
    assert.ok(
      palette.ambientDarkness >= 0.15 && palette.ambientDarkness <= 0.38,
      `Ambient darkness out of readable range for ${id}: ${palette.ambientDarkness}`
    );
    assert.ok(
      palette.fogDensity >= 0.08 && palette.fogDensity <= 0.35,
      `Fog density out of expected range for ${id}: ${palette.fogDensity}`
    );

    const colorFields = [
      palette.ambientTint,
      palette.fogColor,
      palette.rimHighlight,
      palette.wallTop,
      palette.wallTopHi,
      palette.wallParapet,
      palette.wallFacade,
      palette.wallBrick,
      palette.windowGlow,
      palette.windowCore,
      palette.minimapFloor,
      palette.minimapRoad,
      palette.minimapWall,
      palette.minimapWater,
      palette.minimapRift,
    ];
    for (const hex of colorFields) {
      assert.match(hex, HEX_COLOR_RE, `Invalid hex color ${hex} in palette ${id}`);
    }
  }

  assert.equal(BIOME_PALETTES.hawkins.worldTone, 'normal');
  assert.equal(BIOME_PALETTES.creel_house.worldTone, 'corrupted');
  assert.equal(BIOME_PALETTES.underground.worldTone, 'upside_down');
  assert.equal(BIOME_PALETTES.upside_down.worldTone, 'upside_down');
  assert.notEqual(BIOME_PALETTES.hawkins.ambientTint, BIOME_PALETTES.upside_down.ambientTint);
  assert.notEqual(BIOME_PALETTES.hawkins.wallParapet, BIOME_PALETTES.upside_down.wallParapet);
});

test('low graphics quality preset strictly reduces rendering workload vs high quality', () => {
  const high = GRAPHICS_QUALITY_PRESETS.high;
  const low = GRAPHICS_QUALITY_PRESETS.low;

  assert.ok(low.lightmapScaleDivisor > high.lightmapScaleDivisor);
  assert.ok(low.maxActiveParticles < high.maxActiveParticles);
  assert.ok(low.ambientMoteRateMultiplier < high.ambientMoteRateMultiplier);
  assert.equal(high.enableBloomPass, true);
  assert.equal(low.enableBloomPass, false);
  assert.equal(low.enableWeatherStreaks, false);
  assert.equal(low.enableFogWisps, false);
  assert.equal(low.enablePortalVortexRings, false);
  assert.equal(low.enableGroundReflections, false);
});

test('normalizeGraphicsQuality falls back safely to high for unknown or missing values', () => {
  assert.equal(normalizeGraphicsQuality('low'), 'low');
  assert.equal(normalizeGraphicsQuality('high'), 'high');
  assert.equal(normalizeGraphicsQuality(null), 'high');
  assert.equal(normalizeGraphicsQuality(undefined), 'high');
  assert.equal(normalizeGraphicsQuality('ultra'), 'high');
});

test('shouldKeepGameLoopAlive halts idle RAF on hidden tab, paused state, and opaque Title Screen', () => {
  // Active gameplay runs continuously
  assert.equal(
    shouldKeepGameLoopAlive({
      running: true,
      documentHidden: false,
      titleOnlyMode: false,
      paused: false,
      needsPausedRender: false,
    }),
    true
  );

  // Backgrounded tab stops RAF immediately even during active gameplay
  assert.equal(
    shouldKeepGameLoopAlive({
      running: true,
      documentHidden: true,
      titleOnlyMode: false,
      paused: false,
      needsPausedRender: true,
    }),
    false
  );

  // Opaque Title Screen stops RAF after initial clear (0 idle frames/sec)
  assert.equal(
    shouldKeepGameLoopAlive({
      running: true,
      documentHidden: false,
      titleOnlyMode: true,
      paused: false,
      needsPausedRender: false,
    }),
    false
  );
  assert.equal(
    shouldKeepGameLoopAlive({
      running: true,
      documentHidden: false,
      titleOnlyMode: true,
      paused: false,
      needsPausedRender: true,
    }),
    true
  );

  // Paused gameplay stops after 1 static redraw
  assert.equal(
    shouldKeepGameLoopAlive({
      running: true,
      documentHidden: false,
      titleOnlyMode: false,
      paused: true,
      needsPausedRender: false,
    }),
    false
  );
});

test('isWithinCameraViewport culls off-screen entities accurately with safety margin', () => {
  assert.equal(isWithinCameraViewport(500, 300, 0, 0, 844, 390, 96), true);
  assert.equal(isWithinCameraViewport(-90, 200, 0, 0, 844, 390, 96), true);
  assert.equal(isWithinCameraViewport(-120, 200, 0, 0, 844, 390, 96), false);
  assert.equal(isWithinCameraViewport(1100, 200, 0, 0, 844, 390, 96), false);
  assert.equal(isWithinCameraViewport(400, 600, 0, 0, 844, 390, 96), false);
});

test('computeEffectiveCanvasDimensions enforces safe viewport floors and low-preset lightmap scaling', () => {
  const highDims = computeEffectiveCanvasDimensions(
    1440,
    900,
    GRAPHICS_QUALITY_PRESETS.high.lightmapScaleDivisor
  );
  const lowDims = computeEffectiveCanvasDimensions(
    1440,
    900,
    GRAPHICS_QUALITY_PRESETS.low.lightmapScaleDivisor
  );

  assert.equal(highDims.viewW, 1440);
  assert.equal(highDims.viewH, 900);
  assert.equal(lowDims.viewW, 1440);
  assert.equal(lowDims.viewH, 900);
  // Low quality renders <= 50% of High quality lightmap pixels
  assert.ok(lowDims.lightW * lowDims.lightH <= (highDims.lightW * highDims.lightH) / 2);

  // Handles tiny or invalid dimensions safely
  const clamped = computeEffectiveCanvasDimensions(Number.NaN, 100, 0);
  assert.equal(clamped.viewW, 320);
  assert.equal(clamped.viewH, 240);
  assert.ok(clamped.lightW >= 96 && clamped.lightH >= 72);
});


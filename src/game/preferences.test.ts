import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampUnitVolume,
  DEFAULT_USER_PREFERENCES,
  describeSoundCue,
  loadUserPreferences,
  normalizeUserPreferences,
  PREFERENCES_STORAGE_KEY,
  resolveReducedMotion,
  saveUserPreferences,
} from './preferences';

test('clampUnitVolume clamps out-of-range numbers and falls back on invalid inputs', () => {
  assert.equal(clampUnitVolume(-0.4, 0.5), 0);
  assert.equal(clampUnitVolume(1.9, 0.5), 1);
  assert.equal(clampUnitVolume(0.333, 0.5), 0.33);
  assert.equal(clampUnitVolume(Number.NaN, 0.75), 0.75);
  assert.equal(clampUnitVolume('loud', 0.8), 0.8);
});

test('normalizeUserPreferences returns safe defaults for null/malformed payloads', () => {
  assert.deepEqual(normalizeUserPreferences(null), DEFAULT_USER_PREFERENCES);
  assert.deepEqual(normalizeUserPreferences('broken'), DEFAULT_USER_PREFERENCES);

  const normalized = normalizeUserPreferences({
    musicVolume: 2.5,
    sfxVolume: -1,
    muted: true,
    reducedMotion: 'on',
    largeText: true,
    visualCues: false,
  });
  assert.deepEqual(normalized, {
    musicVolume: 1,
    sfxVolume: 0,
    muted: true,
    reducedMotion: 'on',
    largeText: true,
    visualCues: false,
  });
});

test('resolveReducedMotion honors explicit overrides and falls back to system preference', () => {
  assert.equal(resolveReducedMotion('system', true), true);
  assert.equal(resolveReducedMotion('system', false), false);
  assert.equal(resolveReducedMotion('on', false), true);
  assert.equal(resolveReducedMotion('off', true), false);
});

test('loadUserPreferences and saveUserPreferences round-trip cleanly and handle corrupt storage', () => {
  const bag = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => bag.get(k) ?? null,
    setItem: (k: string, v: string) => {
      bag.set(k, v);
    },
  };

  assert.deepEqual(loadUserPreferences(mockStorage), DEFAULT_USER_PREFERENCES);

  const saved = saveUserPreferences(
    {
      musicVolume: 0.4,
      sfxVolume: 0.9,
      muted: true,
      reducedMotion: 'on',
      largeText: true,
      visualCues: true,
    },
    mockStorage
  );
  assert.equal(saved, true);
  assert.equal(loadUserPreferences(mockStorage).musicVolume, 0.4);
  assert.equal(loadUserPreferences(mockStorage).sfxVolume, 0.9);
  assert.equal(loadUserPreferences(mockStorage).muted, true);
  assert.equal(loadUserPreferences(mockStorage).reducedMotion, 'on');
  assert.equal(loadUserPreferences(mockStorage).largeText, true);

  // Corrupted JSON falls back cleanly
  bag.set(PREFERENCES_STORAGE_KEY, '{corrupt');
  assert.deepEqual(loadUserPreferences(mockStorage), DEFAULT_USER_PREFERENCES);
});

test('describeSoundCue maps audio events to readable Portuguese captions', () => {
  const chime = describeSoundCue('clock_chime');
  assert.equal(chime.tone, 'danger');
  assert.match(chime.label, /Relógio Creel/i);

  const portal = describeSoundCue('portal');
  assert.equal(portal.tone, 'info');
  assert.ok(portal.label.length > 4);
});

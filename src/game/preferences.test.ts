import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldRunAudioScheduler, shouldThrottleSfx } from './audio';
import {
  clampUnitVolume,
  DEFAULT_USER_PREFERENCES,
  describeSoundCue,
  getDialogueCharsPerSecond,
  getDialogueSpeedLabel,
  loadUserPreferences,
  normalizeDialogueSpeed,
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
    dialogueSpeed: 'fast',
    reduceFlashing: true,
  });
  assert.deepEqual(normalized, {
    musicVolume: 1,
    sfxVolume: 0,
    muted: true,
    reducedMotion: 'on',
    largeText: true,
    visualCues: false,
    dialogueSpeed: 'fast',
    reduceFlashing: true,
  });
  // Missing/invalid reduceFlashing (older stored prefs) defaults to false
  assert.equal(normalizeUserPreferences({}).reduceFlashing, false);
  assert.equal(normalizeUserPreferences({ reduceFlashing: 'yes' }).reduceFlashing, false);
});

test('dialogue speed helpers normalize safely and respect reduced motion', () => {
  assert.equal(normalizeDialogueSpeed('normal'), 'normal');
  assert.equal(normalizeDialogueSpeed('fast'), 'fast');
  assert.equal(normalizeDialogueSpeed('instant'), 'instant');
  assert.equal(normalizeDialogueSpeed('hyper'), 'normal');

  assert.ok(getDialogueCharsPerSecond('fast', false) > getDialogueCharsPerSecond('normal', false));
  assert.equal(getDialogueCharsPerSecond('instant', false), Number.POSITIVE_INFINITY);
  assert.equal(getDialogueCharsPerSecond('normal', true), Number.POSITIVE_INFINITY);
  assert.equal(getDialogueSpeedLabel('normal'), 'Normal');
  assert.equal(getDialogueSpeedLabel('fast'), 'Rápida');
  assert.equal(getDialogueSpeedLabel('instant'), 'Instantânea');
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
      dialogueSpeed: 'instant',
      reduceFlashing: true,
    },
    mockStorage
  );
  assert.equal(saved, true);
  const reloaded = loadUserPreferences(mockStorage);
  assert.equal(reloaded.musicVolume, 0.4);
  assert.equal(reloaded.sfxVolume, 0.9);
  assert.equal(reloaded.muted, true);
  assert.equal(reloaded.reducedMotion, 'on');
  assert.equal(reloaded.largeText, true);
  assert.equal(reloaded.dialogueSpeed, 'instant');
  assert.equal(reloaded.reduceFlashing, true);

  // Corrupted JSON falls back cleanly
  bag.set(PREFERENCES_STORAGE_KEY, '{corrupt');
  assert.deepEqual(loadUserPreferences(mockStorage), DEFAULT_USER_PREFERENCES);
});

test('describeSoundCue maps audio events including heal and pickup to readable Portuguese captions', () => {
  const chime = describeSoundCue('clock_chime');
  assert.equal(chime.tone, 'danger');
  assert.match(chime.label, /Relógio Creel/i);

  const portal = describeSoundCue('portal');
  assert.equal(portal.tone, 'info');
  assert.ok(portal.label.length > 4);

  const heal = describeSoundCue('heal');
  assert.equal(heal.tone, 'success');
  assert.match(heal.label, /Saúde/i);

  const itemPickup = describeSoundCue('item_pickup');
  assert.equal(itemPickup.tone, 'info');
  assert.ok(itemPickup.label.length > 4);
});

test('shouldThrottleSfx prevents same-frame multi-hit clipping while allowing sequential hits', () => {
  assert.equal(shouldThrottleSfx('hit', 1.0, undefined), false);
  assert.equal(shouldThrottleSfx('hit', 1.01, 1.0), true);
  assert.equal(shouldThrottleSfx('hit', 1.06, 1.0), false);
  assert.equal(shouldThrottleSfx('telegraph', 2.1, 2.0), true);
  assert.equal(shouldThrottleSfx('telegraph', 2.25, 2.0), false);
  assert.equal(shouldThrottleSfx('menu_select', 1.001, 1.0), false);
});

test('loadUserPreferences and saveUserPreferences survive SecurityError throwing storage safely', () => {
  const throwingStorage = {
    getItem: () => {
      const err = new Error('The operation is insecure');
      err.name = 'SecurityError';
      throw err;
    },
    setItem: () => {
      const err = new Error('The operation is insecure');
      err.name = 'SecurityError';
      throw err;
    },
  };

  assert.deepEqual(loadUserPreferences(throwingStorage), DEFAULT_USER_PREFERENCES);
  assert.equal(saveUserPreferences(DEFAULT_USER_PREFERENCES, throwingStorage), false);
});

test('shouldRunAudioScheduler stops idle timer wakeups when paused, muted, backgrounded, or silent', () => {
  assert.equal(
    shouldRunAudioScheduler({
      hasContext: true,
      muted: false,
      paused: false,
      backgroundSuspended: false,
      musicVolume: 0.75,
    }),
    true
  );
  assert.equal(
    shouldRunAudioScheduler({
      hasContext: false,
      muted: false,
      paused: false,
      backgroundSuspended: false,
      musicVolume: 0.75,
    }),
    false
  );
  assert.equal(
    shouldRunAudioScheduler({
      hasContext: true,
      muted: false,
      paused: true,
      backgroundSuspended: false,
      musicVolume: 0.75,
    }),
    false
  );
  assert.equal(
    shouldRunAudioScheduler({
      hasContext: true,
      muted: false,
      paused: false,
      backgroundSuspended: true,
      musicVolume: 0.75,
    }),
    false
  );
  assert.equal(
    shouldRunAudioScheduler({
      hasContext: true,
      muted: true,
      paused: false,
      backgroundSuspended: false,
      musicVolume: 0.75,
    }),
    false
  );
  assert.equal(
    shouldRunAudioScheduler({
      hasContext: true,
      muted: false,
      paused: false,
      backgroundSuspended: false,
      musicVolume: 0,
    }),
    false
  );
});



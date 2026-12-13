import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MUSIC_TRACKS, synthAudio } from './audio';

test('trilha sonora original cobre titulo, exploracao, emocional, combate e chefe', () => {
  for (const mood of ['title', 'hawkins', 'emotional', 'horror', 'upside_down', 'combat', 'boss'] as const) {
    assert.ok(MUSIC_TRACKS[mood].title.length > 3, mood);
    assert.ok(MUSIC_TRACKS[mood].context.length > 3, mood);
  }
  const titles = Object.values(MUSIC_TRACKS).map((t) => t.title);
  assert.equal(new Set(titles).size, titles.length);
});

test('setMood sem AudioContext troca direto e stinger nao quebra sem unlock', () => {
  synthAudio.setMood('title');
  assert.equal(synthAudio.getMood(), 'title');
  synthAudio.setMood('boss');
  assert.equal(synthAudio.getMood(), 'boss');
  synthAudio.playStinger('victory');
  synthAudio.playStinger('defeat');
});

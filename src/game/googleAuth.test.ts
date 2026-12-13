import assert from 'node:assert/strict';
import test from 'node:test';
import { googleAuthErrorMessage, shouldUseRedirectSignIn } from './firebase';
import { TOTAL_MAPS } from './maps';
import { TOTAL_CHAPTERS } from './story';

test('iPhone Safari usa redirect, desktop usa popup', () => {
  assert.equal(shouldUseRedirectSignIn('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15', 5, false), true);
  assert.equal(shouldUseRedirectSignIn('Mozilla/5.0 (Linux; Android 14)', 5, false), true);
  assert.equal(shouldUseRedirectSignIn('Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/605.1.15', 5, false), true); // iPadOS
  assert.equal(shouldUseRedirectSignIn('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 0, false), false);
  assert.equal(shouldUseRedirectSignIn('Mozilla/5.0 (Windows NT 10.0)', 0, true), true); // PWA instalado
});

test('erro de domínio não autorizado é específico', () => {
  assert.match(googleAuthErrorMessage('auth/unauthorized-domain'), /Authorized domains/);
  assert.match(googleAuthErrorMessage('auth/unauthorized-domain'), /willendary\.github\.io/);
  assert.match(googleAuthErrorMessage('auth/operation-not-allowed'), /Sign-in method/);
});

test('totais dinâmicos da campanha', () => {
  assert.equal(TOTAL_CHAPTERS, 14);
  assert.equal(TOTAL_MAPS, 34);
});

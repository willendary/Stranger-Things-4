import assert from 'node:assert/strict';
import test from 'node:test';
import {
  googleAuthErrorMessage,
  isMissingInitialStateError,
  primaryGoogleSignInMethod,
  shouldFallbackToRedirect,
  shouldUseRedirectSignIn,
} from './firebase';
import { TOTAL_MAPS } from './maps';
import { TOTAL_CHAPTERS } from './story';

test('popup é o fluxo principal em todas as plataformas, inclusive iPhone/PWA', () => {
  assert.equal(primaryGoogleSignInMethod(), 'popup');
  assert.equal(shouldUseRedirectSignIn(), false);
});

test('redirect só como fallback quando popup não abre', () => {
  assert.equal(shouldFallbackToRedirect('auth/popup-blocked'), true);
  assert.equal(shouldFallbackToRedirect('auth/operation-not-supported-in-this-environment'), true);
  assert.equal(shouldFallbackToRedirect('auth/popup-closed-by-user'), false);
  assert.equal(shouldFallbackToRedirect('auth/unauthorized-domain'), false);
});

test('missing initial state do Safari vira retry com popup', () => {
  const err = new Error('Unable to process request due to missing initial state. This may happen if browser sessionStorage is inaccessible or accidentally cleared.');
  assert.equal(isMissingInitialStateError(err), true);
  assert.match(googleAuthErrorMessage('auth/missing-initial-state'), /Recarregue a página/);
  assert.match(googleAuthErrorMessage('auth/missing-initial-state'), /janela/);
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

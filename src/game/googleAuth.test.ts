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

test('popup abre sincronamente no gesto: sem await de persistência antes', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const src = fs.readFileSync(path.join(process.cwd(), 'src/game/firebase.ts'), 'utf8');
  assert.match(src, /initializeAuth\(app/);
  assert.match(src, /browserPopupRedirectResolver/);
  assert.doesNotMatch(src, /^\s*await setPersistence/m);
  const signIn = src.slice(src.indexOf('export async function signInWithGoogle'));
  assert.ok(signIn.indexOf('signInWithPopup') < signIn.indexOf('catch'));
});

test('service worker network-first e modal de APK só no Android nativo', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const sw = fs.readFileSync(path.join(process.cwd(), 'public/sw.js'), 'utf8');
  assert.match(sw, /Network-first/);
  assert.match(sw, /skipWaiting/);
  assert.match(sw, /clients\.claim/);
  const main = fs.readFileSync(path.join(process.cwd(), 'src/main.tsx'), 'utf8');
  assert.match(main, /register\('\.\/sw\.js'/);
  assert.match(main, /st4-google-auth-in-progress/);
  const app = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.match(app, /isNativeAndroidApk\(\)/);
});

import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

// Service worker: auto-update without interrupting a Google sign-in.
// A new worker activates immediately (skipWaiting + clients.claim in sw.js);
// we reload once on controllerchange so the fresh bundle runs, but never
// while an auth popup/redirect is in progress.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    let authInProgress = false;
    try {
      authInProgress = Boolean(sessionStorage.getItem('st4-google-auth-in-progress'));
    } catch { authInProgress = false; }
    if (authInProgress) return; // next launch picks up the new bundle
    reloading = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((registration) => registration.update())
      .catch(() => undefined);
  });
}

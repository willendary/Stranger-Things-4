import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// PWA: register the offline service worker in production builds only
// (relative to the deploy base so GitHub Pages subpaths keep working).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  try {
    if (window.location.protocol.startsWith('http')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register(`${import.meta.env.BASE_URL}sw.js`)
          .catch(() => undefined);
      });
    }
  } catch {
    // Service worker is a progressive enhancement; ignore failures.
  }
}

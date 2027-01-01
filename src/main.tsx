import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// When a newly deployed PWA service worker takes over from an older cached one,
// reload once automatically so tablet/mobile browsers don't stay stuck on stale CSS/JS.
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });
}

createRoot(document.getElementById('root')!).render(<App />);

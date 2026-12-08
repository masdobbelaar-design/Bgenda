import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { isNative } from './native.js';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Offline-ondersteuning: alleen in de online versie, niet tijdens ontwikkelen en niet in de iPhone-app
if (import.meta.env.PROD && !isNative && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(reg => {
        const urls = [location.origin + '/', ...performance.getEntriesByType('resource')
          .map(e => e.name).filter(u => u.startsWith(location.origin))];
        if (reg.active) reg.active.postMessage({ type: 'warm', urls });
      })
      .catch(() => {});
  });
}

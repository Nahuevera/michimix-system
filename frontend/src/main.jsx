import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// ─── Zona horaria global: America/Argentina/Buenos_Aires ──────────────────────
// Parcha los métodos de Date para que cualquier toLocaleString / toLocaleDateString
// / toLocaleTimeString llamado SIN timeZone explícito use AR por defecto.
// Esto cubre todos los componentes sin necesidad de modificarlos individualmente.
(function patchDateLocale() {
  const TZ     = 'America/Argentina/Buenos_Aires';
  const LOCALE = 'es-AR';

  const _toLocaleString     = Date.prototype.toLocaleString;
  const _toLocaleDateString = Date.prototype.toLocaleDateString;
  const _toLocaleTimeString = Date.prototype.toLocaleTimeString;

  Date.prototype.toLocaleString = function(locale, options) {
    const loc  = locale  ?? LOCALE;
    const opts = { timeZone: TZ, hour12: false, ...options };
    return _toLocaleString.call(this, loc, opts);
  };

  Date.prototype.toLocaleDateString = function(locale, options) {
    const loc  = locale  ?? LOCALE;
    const opts = { timeZone: TZ, ...options };
    return _toLocaleDateString.call(this, loc, opts);
  };

  Date.prototype.toLocaleTimeString = function(locale, options) {
    const loc  = locale  ?? LOCALE;
    const opts = { timeZone: TZ, hour12: false, ...options };
    return _toLocaleTimeString.call(this, loc, opts);
  };
})();
// ─────────────────────────────────────────────────────────────────────────────

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
// src/utils/logger.js
// Logger con timestamps en America/Argentina/Buenos_Aires (UTC-3, sin DST)

const TZ     = 'America/Argentina/Buenos_Aires';
const isDev  = process.env.NODE_ENV !== 'production';

/**
 * Retorna timestamp ISO-like en hora argentina:
 *   "2026-03-06T17:17:19-03:00"
 */
function arIso() {
  return new Date().toLocaleString('sv-SE', {
    timeZone: TZ,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).replace(' ', 'T') + '-03:00';
}

/**
 * Retorna timestamp legible:
 *   "06/03/2026 17:17:19"
 */
function arReadable() {
  return new Date().toLocaleString('es-AR', {
    timeZone: TZ,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  }).replace(',', '');
}

function log(level, message, meta = {}) {
  const ts    = arIso();
  const label = arReadable();
  const hasMeta = Object.keys(meta).length > 0;

  if (isDev) {
    // Formato legible para desarrollo
    const line = `[GATEWAY] [${ts}] ${level.toUpperCase()}: ${message}`;
    const out  = hasMeta ? `${line} ${JSON.stringify(meta)}` : line;
    if      (level === 'error') console.error(out);
    else if (level === 'warn')  console.warn(out);
    else                        console.log(out);
  } else {
    // JSON estructurado para producción (compatible con log aggregators)
    const entry = JSON.stringify({ timestamp: ts, level, message, ...meta });
    if      (level === 'error') console.error(entry);
    else if (level === 'warn')  console.warn(entry);
    else                        console.log(entry);
  }
}

const logger = {
  info:  (msg, meta) => log('info',  msg, meta),
  warn:  (msg, meta) => log('warn',  msg, meta),
  error: (msg, meta) => log('error', msg, meta),
  debug: (msg, meta) => log('debug', msg, meta),
  http:  (msg, meta) => log('http',  msg, meta),
};

module.exports = logger;
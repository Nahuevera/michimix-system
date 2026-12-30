/**
 * dateUtils.js — Utilitario central de fechas para MichiMix
 * Zona horaria: America/Argentina/Buenos_Aires (UTC-3, sin DST)
 * Formato horario: 24 hs siempre (nunca "p. m." / "a. m.")
 *
 * USO:
 *   import { formatDate, formatDateTime, formatTimeAgo, formatOrderDate } from '@/utils/dateUtils';
 */

const TZ     = 'America/Argentina/Buenos_Aires';
const LOCALE = 'es-AR';

// ─── Interna: convierte cualquier valor a Date válido ─────────────────────────
function toArDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return null;
  return d;
}

// ─── Fecha larga: "lunes, 22 de febrero de 2026" ─────────────────────────────
export function formatDateLong(value) {
  const d = toArDate(value);
  if (!d) return '—';
  return d.toLocaleDateString(LOCALE, {
    timeZone: TZ,
    weekday:  'long',
    day:      'numeric',
    month:    'long',
    year:     'numeric',
  });
}

// ─── Fecha corta: "22/02/2026" ────────────────────────────────────────────────
export function formatDate(value) {
  const d = toArDate(value);
  if (!d) return '—';
  return d.toLocaleDateString(LOCALE, {
    timeZone: TZ,
    day:   '2-digit',
    month: '2-digit',
    year:  'numeric',
  });
}

// ─── Fecha y hora 24 hs: "22/02/2026, 14:35" ─────────────────────────────────
export function formatDateTime(value) {
  const d = toArDate(value);
  if (!d) return '—';
  return d.toLocaleString(LOCALE, {
    timeZone: TZ,
    day:      '2-digit',
    month:    '2-digit',
    year:     'numeric',
    hour:     '2-digit',
    minute:   '2-digit',
    hour12:   false,         // ← siempre 24 hs
  });
}

// ─── Solo hora 24 hs: "14:35" ────────────────────────────────────────────────
export function formatTime(value) {
  const d = toArDate(value);
  if (!d) return '—';
  return d.toLocaleTimeString(LOCALE, {
    timeZone: TZ,
    hour:     '2-digit',
    minute:   '2-digit',
    hour12:   false,
  });
}

// ─── Para remitos: "22 de febrero de 2026" ───────────────────────────────────
export function formatRemitoDate(value) {
  const d = toArDate(value);
  if (!d) return '—';
  return d.toLocaleDateString(LOCALE, {
    timeZone: TZ,
    day:   'numeric',
    month: 'long',
    year:  'numeric',
  });
}

// ─── Para cabecera de orden: "22-feb, 14:35" (24 hs, sin AM/PM) ──────────────
export function formatOrderDate(value) {
  const d = toArDate(value);
  if (!d) return '—';
  const fecha = d.toLocaleDateString(LOCALE, {
    timeZone: TZ,
    day:   '2-digit',
    month: 'short',
  });
  const hora = d.toLocaleTimeString(LOCALE, {
    timeZone: TZ,
    hour:   '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${fecha}, ${hora}`;
}

// ─── Para tablas/tarjetas: "06-mar, 21:43" ───────────────────────────────────
export function formatShortDateTime(value) {
  const d = toArDate(value);
  if (!d) return '—';
  const fecha = d.toLocaleDateString(LOCALE, {
    timeZone: TZ,
    day:   '2-digit',
    month: 'short',
  });
  const hora = d.toLocaleTimeString(LOCALE, {
    timeZone: TZ,
    hour:   '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${fecha}, ${hora}`;
}

// ─── Para modal detalle largo: "06 de marzo de 2026, 21:43" ──────────────────
export function formatLongDateTime(value) {
  const d = toArDate(value);
  if (!d) return '—';
  return d.toLocaleString(LOCALE, {
    timeZone: TZ,
    day:    'numeric',
    month:  'long',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

// ─── Tiempo relativo: "hace 5 min", "hace 2 horas", "ayer", "22/02/2026" ─────
export function formatTimeAgo(value) {
  const d = toArDate(value);
  if (!d) return '—';

  const now     = new Date();
  const diffMs  = now - d;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMs / 3600000);
  const diffDays= Math.floor(diffMs / 86400000);

  if (diffMin  < 1)  return 'ahora';
  if (diffMin  < 60) return `hace ${diffMin} min`;
  if (diffHrs  < 24) return `hace ${diffHrs} ${diffHrs === 1 ? 'hora' : 'horas'}`;
  if (diffDays === 1) return 'ayer';
  if (diffDays < 7)  return `hace ${diffDays} días`;
  return formatDate(d);
}

// ─── Para nombre de archivo Excel/PDF: "2026-02-22" ──────────────────────────
export function formatFileDate(value) {
  const d = toArDate(value || new Date());
  if (!d) return new Date().toISOString().split('T')[0];
  // en-CA da YYYY-MM-DD directamente
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year:  'numeric',
    month: '2-digit',
    day:   '2-digit',
  }).format(d);
}

// ─── Fecha actual en AR ───────────────────────────────────────────────────────
export function nowInAR() {
  return new Date();
}

export function todayStringAR() {
  return formatDate(new Date());
}
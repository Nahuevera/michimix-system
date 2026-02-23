/**
 * dateUtils.js — Utilitario central de fechas para MichiMix
 * Zona horaria: America/Argentina/Buenos_Aires (UTC-3, sin DST)
 *
 * USO en cualquier componente:
 *   import { formatDate, formatDateTime, formatTimeAgo, formatOrderDate } from '@/utils/dateUtils';
 */

const TZ = 'America/Argentina/Buenos_Aires';
const LOCALE = 'es-AR';

// ─── Convertir string/Date a Date en zona AR ──────────────────────────────────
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
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// ─── Fecha corta: "22/02/2026" ────────────────────────────────────────────────
export function formatDate(value) {
  const d = toArDate(value);
  if (!d) return '—';
  return d.toLocaleDateString(LOCALE, {
    timeZone: TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// ─── Fecha y hora: "22/02/2026, 14:35" ───────────────────────────────────────
export function formatDateTime(value) {
  const d = toArDate(value);
  if (!d) return '—';
  return d.toLocaleString(LOCALE, {
    timeZone: TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ─── Solo hora: "14:35 hs" ────────────────────────────────────────────────────
export function formatTime(value) {
  const d = toArDate(value);
  if (!d) return '—';
  return d.toLocaleTimeString(LOCALE, {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
  }) + ' hs';
}

// ─── Para remitos: "22 de febrero de 2026" ───────────────────────────────────
export function formatRemitoDate(value) {
  const d = toArDate(value);
  if (!d) return '—';
  return d.toLocaleDateString(LOCALE, {
    timeZone: TZ,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// ─── Para cabecera de orden: "22-feb, 05:17 p. m." ───────────────────────────
export function formatOrderDate(value) {
  const d = toArDate(value);
  if (!d) return '—';
  const fecha = d.toLocaleDateString(LOCALE, {
    timeZone: TZ,
    day: '2-digit',
    month: 'short',
  });
  const hora = d.toLocaleTimeString(LOCALE, {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${fecha}, ${hora}`;
}

// ─── Tiempo relativo: "hace 5 min", "hace 2 horas", "ayer", "22/02/2026" ─────
export function formatTimeAgo(value) {
  const d = toArDate(value);
  if (!d) return '—';

  const now = new Date();
  const diffMs = now - d;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMin < 1)   return 'ahora';
  if (diffMin < 60)  return `hace ${diffMin} min`;
  if (diffHrs < 24)  return `hace ${diffHrs} ${diffHrs === 1 ? 'hora' : 'horas'}`;
  if (diffDays === 1) return 'ayer';
  if (diffDays < 7)  return `hace ${diffDays} días`;
  return formatDate(d);
}

// ─── Para nombre de archivo Excel/PDF: "2026-02-22" ──────────────────────────
export function formatFileDate(value) {
  const d = toArDate(value || new Date());
  if (!d) return new Date().toISOString().split('T')[0];
  // Construir YYYY-MM-DD en zona AR
  const opts = { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' };
  const parts = new Intl.DateTimeFormat('en-CA', opts).format(d); // en-CA da YYYY-MM-DD
  return parts;
}

// ─── Fecha actual en AR (para formularios y remitos) ─────────────────────────
export function nowInAR() {
  return new Date();
}

export function todayStringAR() {
  return formatDate(new Date());
}
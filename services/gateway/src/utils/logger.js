// src/utils/logger.js
// Logger simple y estructurado. En producción reemplazar por winston o pino.

const isDev = process.env.NODE_ENV !== 'production';

const formatMessage = (level, message, meta = {}) => {
  const timestamp = new Date().toISOString();
  const base = { timestamp, level, message };
  const entry = Object.keys(meta).length ? { ...base, ...meta } : base;
  return isDev
    ? `[${timestamp}] ${level.toUpperCase()}: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`
    : JSON.stringify(entry);
};

const logger = {
  info:  (msg, meta) => console.log(formatMessage('info', msg, meta)),
  warn:  (msg, meta) => console.warn(formatMessage('warn', msg, meta)),
  error: (msg, meta) => console.error(formatMessage('error', msg, meta)),
};

module.exports = logger;
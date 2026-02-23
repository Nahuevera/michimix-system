/**
 * logger.js — utilidad centralizada de logging
 * En producción silencia todos los logs.
 * En desarrollo los muestra normalmente.
 */
const isDev = import.meta.env.DEV;

export const logger = {
  log:   (...args) => { if (isDev) console.log(...args);   },
  warn:  (...args) => { if (isDev) console.warn(...args);  },
  error: (...args) => { if (isDev) console.error(...args); },
  info:  (...args) => { if (isDev) console.info(...args);  },
};
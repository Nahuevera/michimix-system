// src/middlewares/rateLimiter.js

const rateLimit = require('express-rate-limit');

// Limiter global para todas las rutas del gateway
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Demasiadas peticiones. Intentá de nuevo en unos minutos.'
    }
  },
  // Sin keyGenerator custom: express-rate-limit maneja IPv4/IPv6 automáticamente
});

// Limiter estricto para endpoints de autenticación (anti fuerza bruta)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: 'Demasiados intentos de autenticación. Esperá 15 minutos.'
    }
  },
  skipSuccessfulRequests: false, // Contar TODOS los intentos, incluso exitosos
});

// Limiter para generación de PDFs (operación costosa)
const pdfLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 10,
  message: {
    success: false,
    error: {
      code: 'PDF_RATE_LIMIT_EXCEEDED',
      message: 'Límite de generación de remitos alcanzado. Esperá un momento.'
    }
  },
});

module.exports = { globalLimiter, authLimiter, pdfLimiter };
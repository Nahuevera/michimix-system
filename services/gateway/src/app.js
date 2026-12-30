// src/app.js
// API Gateway - MichiMix

require('dotenv').config();

const express = require('express');
const http    = require('http');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');

const { globalLimiter, authLimiter } = require('./middlewares/rateLimiter');
const { authenticate }               = require('./middlewares/auth');
const requestLogger                  = require('./middlewares/requestLogger');
const { registerProxyRoutes }        = require('./routes/proxy');
const logger                         = require('./utils/logger');

// ─── Validación de variables de entorno críticas ──────────────────────────────
const REQUIRED_ENV = ['JWT_SECRET', 'AUTH_SERVICE_URL'];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`[GATEWAY] ❌ Variables de entorno faltantes: ${missing.join(', ')}`);
  console.error('[GATEWAY] Copiá .env.example como .env y completá las variables requeridas');
  process.exit(1);
}

// ─── Timestamp en hora Argentina para morgan ──────────────────────────────────
const TZ = 'America/Argentina/Buenos_Aires';
morgan.token('ar-date', () =>
  new Date().toLocaleString('es-AR', {
    timeZone: TZ,
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  }).replace(',', '')
);

// ─── App ──────────────────────────────────────────────────────────────────────
const app    = express();
const server = http.createServer(app);   // ← http.Server explícito para WebSocket
const PORT   = process.env.PORT || 3000;

// ─── Seguridad básica ─────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));

const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`Origen no permitido por CORS: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
}));

// ─── Logging y trazabilidad ───────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(':remote-addr - - [:ar-date] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent"'));
}
app.use(requestLogger);

// ─── Rate limiting ────────────────────────────────────────────────────────────
app.use(globalLimiter);
app.use('/api/auth/login',    authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/refresh',  authLimiter);

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  const arTimestamp = new Date().toLocaleString('sv-SE', {
    timeZone: TZ,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).replace(' ', 'T') + '-03:00';

  res.json({
    status:    'ok',
    service:   'gateway',
    version:   '1.0.0',
    timestamp: arTimestamp,
    timezone:  TZ,
    services: {
      auth:          process.env.AUTH_SERVICE_URL,
      orders:        process.env.ORDER_SERVICE_URL,
      stock:         process.env.STOCK_SERVICE_URL,
      inventory:     process.env.INVENTORY_SERVICE_URL,
      factory:       process.env.FACTORY_SERVICE_URL,
      production:    process.env.PRODUCTION_SERVICE_URL,
      logistics:     process.env.LOGISTICS_SERVICE_URL,
      notifications: process.env.NOTIFICATION_SERVICE_URL,
      remitos:       process.env.REMITO_SERVICE_URL,
    },
  });
});

// ─── Autenticación JWT global ─────────────────────────────────────────────────
app.use(authenticate);

// ─── Proxy hacia microservicios (HTTP + WebSocket) ───────────────────────────
registerProxyRoutes(app, server);   // ← server pasado para habilitar WS upgrade

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code:    'NOT_FOUND',
      message: `Ruta ${req.method} ${req.path} no encontrada`,
    },
  });
});

// ─── Error handler global ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  logger.error('Error no manejado en gateway', {
    error:     err.message,
    path:      req.path,
    requestId: req.headers['x-request-id'],
  });

  if (err.message?.includes('CORS')) {
    return res.status(403).json({
      success: false,
      error: { code: 'CORS_ERROR', message: err.message },
    });
  }

  res.status(err.statusCode || 500).json({
    success: false,
    error: {
      code:    err.code || 'INTERNAL_ERROR',
      message: 'Error interno del gateway',
      ...(process.env.NODE_ENV === 'development' && { detail: err.message }),
    },
  });
});

// ─── Inicio del servidor ──────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, '0.0.0.0', () => {   // ← server.listen en lugar de app.listen
    const startTime = new Date().toLocaleString('es-AR', {
      timeZone: TZ,
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: false,
    }).replace(',', '');

    console.log('');
    console.log('╔══════════════════════════════════════╗');
    console.log('║        🚪 MichiMix Gateway           ║');
    console.log(`║  Puerto : ${PORT}                       ║`);
    console.log(`║  Entorno: ${(process.env.NODE_ENV || 'development').padEnd(26)}║`);
    console.log(`║  Zona   : UTC-3 (Argentina)          ║`);
    console.log('╚══════════════════════════════════════╝');
    console.log('');
    console.log(`  Inicio  : ${startTime}`);
    console.log('');
    console.log('Servicios registrados:');
    console.log(`  /api/auth          → ${process.env.AUTH_SERVICE_URL          || 'http://localhost:3001'}`);
    console.log(`  /api/users         → ${process.env.AUTH_SERVICE_URL          || 'http://localhost:3001'}`);
    console.log(`  /api/orders        → ${process.env.ORDER_SERVICE_URL         || 'http://localhost:3002'}`);
    console.log(`  /api/stock         → ${process.env.STOCK_SERVICE_URL         || 'http://localhost:3008'}`);
    console.log(`  /api/inventory     → ${process.env.INVENTORY_SERVICE_URL     || 'http://localhost:3003'}`);
    console.log(`  /api/factory       → ${process.env.FACTORY_SERVICE_URL       || 'http://localhost:3009'}`);
    console.log(`  /api/production    → ${process.env.PRODUCTION_SERVICE_URL    || 'http://localhost:3004'}`);
    console.log(`  /api/logistics     → ${process.env.LOGISTICS_SERVICE_URL     || 'http://localhost:3005'}`);
    console.log(`  /api/remitos       → ${process.env.REMITO_SERVICE_URL        || 'http://localhost:3011'}`);
    console.log(`  /api/notifications → ${process.env.NOTIFICATION_SERVICE_URL  || 'http://localhost:3010'}`);
    console.log(`  ws://             → ${process.env.NOTIFICATION_SERVICE_URL   || 'http://localhost:3010'} (WebSocket /notifications)`);
    console.log('');
  });
}

module.exports = app;
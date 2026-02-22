 // src/app.js
// API Gateway - MichiMix

require('dotenv').config();

const http    = require('http');
const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');

const { globalLimiter, authLimiter } = require('./middlewares/rateLimiter');
const { authenticate }               = require('./middlewares/auth');
const requestLogger                  = require('./middlewares/requestLogger');
const { registerProxyRoutes }        = require('./routes/proxy');
const logger                         = require('./utils/logger');

const REQUIRED_ENV = ['JWT_SECRET', 'AUTH_SERVICE_URL'];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`[GATEWAY] ❌ Variables de entorno faltantes: ${missing.join(', ')}`);
  process.exit(1);
}

const app    = express();
const PORT   = process.env.PORT || 3000;
// ✅ http.Server necesario para proxear WebSocket upgrades (Socket.IO)
const server = http.createServer(app);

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

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}
app.use(requestLogger);

app.use(globalLimiter);
app.use('/api/auth/login',    authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/refresh',  authLimiter);

app.get('/health', (req, res) => {
  res.json({
    status:    'ok',
    service:   'gateway',
    version:   '1.0.0',
    timestamp: new Date().toISOString(),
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

app.use(authenticate);

// ✅ Pasar server para que registerProxyRoutes pueda manejar WS upgrades
registerProxyRoutes(app, server);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code:    'NOT_FOUND',
      message: `Ruta ${req.method} ${req.path} no encontrada`,
    },
  });
});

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

if (process.env.NODE_ENV !== 'test') {
  // ✅ server.listen en lugar de app.listen — necesario para WebSocket
  server.listen(PORT, '0.0.0.0', () => {
    console.log('');
    console.log('╔══════════════════════════════════════╗');
    console.log('║        🚪 MichiMix Gateway           ║');
    console.log(`║  Puerto : ${PORT}                       ║`);
    console.log(`║  Entorno: ${(process.env.NODE_ENV || 'development').padEnd(26)}║`);
    console.log('╚══════════════════════════════════════╝');
    console.log('');
    console.log('Servicios registrados:');
    console.log(`  /api/auth        → ${process.env.AUTH_SERVICE_URL}`);
    console.log(`  /api/users       → ${process.env.AUTH_SERVICE_URL}`);
    console.log(`  /api/orders      → ${process.env.ORDER_SERVICE_URL}`);
    console.log(`  /api/stock       → ${process.env.STOCK_SERVICE_URL}`);
    console.log(`  /api/inventory   → ${process.env.INVENTORY_SERVICE_URL}`);
    console.log(`  /api/factory     → ${process.env.FACTORY_SERVICE_URL}`);
    console.log(`  /api/production  → ${process.env.PRODUCTION_SERVICE_URL}`);
    console.log(`  /api/logistics   → ${process.env.LOGISTICS_SERVICE_URL}`);
    console.log(`  /api/remitos     → ${process.env.REMITO_SERVICE_URL}`);
    console.log(`  /api/notifications → ${process.env.NOTIFICATION_SERVICE_URL}`);
    console.log(`  /notifications   → ${process.env.NOTIFICATION_SERVICE_URL} (WebSocket)`);
    console.log('');
  });
}

module.exports = app;
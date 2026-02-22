// src/routes/proxy.js — con soporte para pathRewrite + WebSocket notifications
const http = require('http');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { SERVICES }              = require('../config/services');
const { authorizeRoles }        = require('../middlewares/auth');
const { pdfLimiter }            = require('../middlewares/rateLimiter');

process.setMaxListeners(25);

const createServiceProxy = (serviceName, serviceConfig) => {
  return createProxyMiddleware({
    target:       serviceConfig.url,
    changeOrigin: true,
    proxyTimeout: 30000,
    timeout:      30000,
    ...(serviceConfig.pathRewrite && { pathRewrite: serviceConfig.pathRewrite }),

    on: {
      proxyReq: (proxyReq, req) => {
        proxyReq.removeHeader('x-user-id');
        proxyReq.removeHeader('x-user-email');
        proxyReq.removeHeader('x-user-role');

        if (req.headers['x-user-id']) {
          proxyReq.setHeader('x-user-id',    req.headers['x-user-id']);
          proxyReq.setHeader('x-user-email', req.headers['x-user-email']);
          proxyReq.setHeader('x-user-role',  req.headers['x-user-role']);
        }
        if (req.headers['x-request-id']) {
          proxyReq.setHeader('x-request-id', req.headers['x-request-id']);
        }
      },

      proxyRes: (proxyRes, req) => {
        if (proxyRes.statusCode >= 500) {
          console.error(`[PROXY] Error en ${serviceName} - status ${proxyRes.statusCode} - ${req.path}`);
        }
      },

      error: (err, req, res) => {
        console.error(`[PROXY] ${serviceName} no disponible - ${err.message}`);
        if (res.headersSent) return;
        res.status(503).json({
          success: false,
          error: {
            code:    'SERVICE_UNAVAILABLE',
            message: `El servicio ${serviceName} no está disponible.`,
          },
        });
      },
    },
  });
};

// ─── WebSocket proxy para Socket.IO de notification-service ─────────────────
// Frontend: io('http://localhost:3000', { path: '/notifications/socket.io' })
// Gateway:  /notifications/* → http://localhost:3010 (sin el /notifications prefix)
const createWsProxy = () => {
  return createProxyMiddleware({
    target:       SERVICES.notifications.url,
    changeOrigin: true,
    ws:           true,
    pathRewrite:  { '^/notifications': '' },
    on: {
      error: (err) => {
        console.error('[PROXY] WebSocket notification-service no disponible:', err.message);
      }
    }
  });
};

const registerProxyRoutes = (app, server) => {
  // ─── WebSocket primero ────────────────────────────────────────────────────
  const wsProxy = createWsProxy();
  app.use('/notifications', wsProxy);

  // El upgrade de HTTP→WS necesita acceso al http.Server subyacente
  if (server) {
    server.on('upgrade', (req, socket, head) => {
      if (req.url?.startsWith('/notifications')) {
        wsProxy.upgrade(req, socket, head);
      }
    });
    console.log(`[GATEWAY] WebSocket proxy registrado: /notifications → ${SERVICES.notifications.url}`);
  } else {
    console.warn('[GATEWAY] ⚠️  server no provisto — WebSocket upgrade no funcionará');
  }

  // ─── HTTP proxies ─────────────────────────────────────────────────────────
  Object.entries(SERVICES).forEach(([name, config]) => {
    const middlewares = [];
    if (!config.public && config.allowedRoles) {
      middlewares.push(authorizeRoles(config.allowedRoles));
    }
    if (name === 'remito') {
      middlewares.push(pdfLimiter);
    }
    app.use(config.prefix, ...middlewares, createServiceProxy(name, config));
    console.log(`[GATEWAY] Proxy registrado: ${config.prefix} → ${config.url}${config.pathRewrite ? ' (con pathRewrite)' : ''}`);
  });
};

module.exports = { registerProxyRoutes };
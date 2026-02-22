// src/middlewares/requestLogger.js
// Agrega un ID único a cada request para rastrear el flujo entre microservicios

const { randomUUID } = require('crypto'); // Nativo Node 18+, no necesita instalación
const logger = require('../utils/logger');

const requestLogger = (req, res, next) => {
  // ID único por request - se propaga a todos los microservicios
  const requestId = req.headers['x-request-id'] || randomUUID();
  req.headers['x-request-id'] = requestId;
  res.setHeader('x-request-id', requestId);

  const start = Date.now();

  // Log al completar el request
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      requestId,
      method:   req.method,
      path:     req.path,
      status:   res.statusCode,
      duration: `${duration}ms`,
      ip:       req.ip,
      userRole: req.headers['x-user-role'] || 'anonymous',
    };

    if (res.statusCode >= 500) {
      logger.error('Request completado con error de servidor', logData);
    } else if (res.statusCode >= 400) {
      logger.warn('Request completado con error de cliente', logData);
    } else {
      logger.info('Request completado', logData);
    }
  });

  next();
};

module.exports = requestLogger;
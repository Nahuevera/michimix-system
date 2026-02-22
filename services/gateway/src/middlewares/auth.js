// src/middlewares/auth.js
// El gateway verifica el JWT ANTES de hacer proxy al servicio
// Los servicios internos confían en los headers x-user-* que el gateway agrega

const jwt = require('jsonwebtoken');
const { PUBLIC_PATHS } = require('../config/services');
const logger = require('../utils/logger');

/**
 * Verifica el token JWT en cada request.
 * Si es válido, agrega los datos del usuario como headers internos
 * para que los microservicios puedan leerlos sin re-verificar el token.
 */
const authenticate = (req, res, next) => {
  // Rutas públicas pasan directo
  if (PUBLIC_PATHS.includes(req.path)) {
    return next();
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Token de autenticación requerido'
      }
    });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Pasar datos del usuario como headers internos
    // Los microservicios leen estos headers en lugar de re-verificar el JWT
    req.headers['x-user-id']    = decoded.id;
    req.headers['x-user-email'] = decoded.email;
    req.headers['x-user-role']  = decoded.role;

    // Limpiar el JWT original para que no viaje innecesariamente
    // Los servicios internos usan los headers x-user-*
    // Comentar esta línea si algún servicio necesita verificar el JWT por su cuenta
    // delete req.headers.authorization;

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'La sesión ha expirado, iniciá sesión nuevamente'
        }
      });
    }

    logger.warn(`Token inválido desde IP ${req.ip}: ${error.message}`);

    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Token inválido'
      }
    });
  }
};

/**
 * Verifica que el usuario tenga uno de los roles permitidos.
 * Se usa por servicio en el registro de rutas del proxy.
 */
const authorizeRoles = (allowedRoles) => {
  return (req, res, next) => {
    // Rutas públicas no necesitan verificación de rol
    if (PUBLIC_PATHS.includes(req.path)) return next();

    const userRole = req.headers['x-user-role'];

    if (!userRole) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'No autenticado' }
      });
    }

    if (!allowedRoles.includes(userRole)) {
      logger.warn(
        `Acceso denegado: rol "${userRole}" intentó acceder a ruta restringida para [${allowedRoles.join(', ')}] - IP: ${req.ip}`
      );

      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Acceso denegado. Roles permitidos: ${allowedRoles.join(', ')}`
        }
      });
    }

    next();
  };
};

module.exports = { authenticate, authorizeRoles };
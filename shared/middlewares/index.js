// shared/middlewares/index.js
//
// Lee los headers x-user-* que el Gateway inyecta después de verificar el JWT.
// Los servicios internos NO verifican JWT directamente, confían en el gateway.

const { USER_ROLES } = require('@michimix/types');

const isDev = process.env.NODE_ENV === 'development';

// ─── AUTHENTICATE ─────────────────────────────────────────────────────────────
const authenticate = (req, res, next) => {
  const userId    = req.headers['x-user-id'];
  const userEmail = req.headers['x-user-email'];
  const userRole  = req.headers['x-user-role'];

  if (!userId || !userRole) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Acceso no autorizado' }
    });
  }

  const validRoles = Object.values(USER_ROLES);
  if (!validRoles.includes(userRole)) {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_ROLE', message: 'Rol de usuario inválido' }
    });
  }

  req.user = { id: userId, email: userEmail || '', role: userRole };
  next();
};

// ─── AUTHORIZE ────────────────────────────────────────────────────────────────
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'No autenticado' }
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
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

// ─── VALIDATE ─────────────────────────────────────────────────────────────────
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const data = property === 'query' ? req.query : req.body;
    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true
    });
    if (error) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Errores de validación',
          details: error.details.map(d => ({
            field:   d.path.join('.'),
            message: d.message
          }))
        }
      });
    }
    if (property === 'query') req.query = value;
    else req.body = value;
    next();
  };
};

// ─── SAFE ERRORS ──────────────────────────────────────────────────────────────
// Mensajes de negocio que SÍ se pueden mostrar al cliente.
// Todo lo que no esté acá devuelve "Error interno del servidor".
const SAFE_ERRORS = new Set([
  // Stock
  'Stock insuficiente',
  'Producto no encontrado',
  'Producto inactivo',
  // Órdenes
  'La orden no existe',
  'Orden no encontrada',
  'Ya existe una orden de producción para esta orden',
  'Solo se pueden crear órdenes de producción para órdenes APROBADAS',
  'Solo se pueden iniciar órdenes PENDIENTES',
  'Solo se pueden completar órdenes EN PROGRESO',
  'Hay items pendientes de completar',
  // Producción
  'Orden de producción no encontrada',
  'La orden ya fue iniciada o completada',
  'La orden no está en producción',
]);

// ─── HANDLE ERROR ─────────────────────────────────────────────────────────────
// Usar en los catch de cada controller:
//
//   const { handleError } = require('@michimix/middlewares');
//   } catch (error) {
//     return handleError(res, error, 'OrderController.create');
//   }
const handleError = (res, error, context = '') => {
  console.error(`[ERROR]${context ? ' ' + context + ':' : ''}`, error.message);
  if (isDev) console.error(error.stack);

  // Errores de negocio conocidos — seguro mostrar al cliente
  if (SAFE_ERRORS.has(error.message)) {
    return res.status(400).json({
      success: false,
      error: { code: 'BUSINESS_ERROR', message: error.message }
    });
  }

  // Errores de MySQL u otros internos — nunca exponer al cliente
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Error interno del servidor',
      ...(isDev && { detail: error.message })
    }
  });
};

// ─── ERROR HANDLER MIDDLEWARE ─────────────────────────────────────────────────
// Registrar en app.js DESPUÉS de todas las rutas:
//   app.use(notFound);
//   app.use(errorHandler);
const errorHandler = (err, req, res, next) => {
  handleError(res, err, `${req.method} ${req.path}`);
};

// ─── 404 HANDLER ─────────────────────────────────────────────────────────────
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Ruta ${req.method} ${req.path} no encontrada`
    }
  });
};

module.exports = { authenticate, authorize, validate, handleError, errorHandler, notFound };
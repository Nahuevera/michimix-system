// Configuración de servicios
const SERVICES = {
  GATEWAY: { PORT: 3000, NAME: 'gateway' },
  AUTH: { PORT: 3001, NAME: 'auth-service' },
  ORDER: { PORT: 3002, NAME: 'order-service' },
  INVENTORY: { PORT: 3003, NAME: 'inventory-service' },
  PRODUCTION: { PORT: 3004, NAME: 'production-service' },
  LOGISTICS: { PORT: 3005, NAME: 'logistics-service' },
  NOTIFICATION: { PORT: 3006, NAME: 'notification-service' },
  USER: { PORT: 3007, NAME: 'user-service' }
};

// Límites y configuraciones
const LIMITS = {
  MAX_UPLOAD_SIZE: 5 * 1024 * 1024, // 5MB
  MAX_ITEMS_PER_ORDER: 50,
  MIN_ORDER_AMOUNT: 100,
  PAGINATION_DEFAULT_LIMIT: 10,
  PAGINATION_MAX_LIMIT: 100,
  JWT_EXPIRY_HOURS: 24,
  REFRESH_TOKEN_EXPIRY_DAYS: 7
};

// Mensajes de error
const ERROR_MESSAGES = {
  UNAUTHORIZED: 'No autorizado',
  FORBIDDEN: 'Acceso denegado',
  NOT_FOUND: 'Recurso no encontrado',
  VALIDATION_ERROR: 'Error de validación',
  INTERNAL_ERROR: 'Error interno del servidor',
  INVALID_CREDENTIALS: 'Credenciales inválidas',
  USER_ALREADY_EXISTS: 'El usuario ya existe',
  ORDER_NOT_FOUND: 'Orden no encontrada',
  INSUFFICIENT_STOCK: 'Stock insuficiente',
  INVALID_STATUS_TRANSITION: 'Transición de estado inválida'
};

// Códigos de error
const ERROR_CODES = {
  VALIDATION: 'VALIDATION_ERROR',
  AUTH: 'AUTHENTICATION_ERROR',
  PERMISSION: 'PERMISSION_DENIED',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INTERNAL: 'INTERNAL_ERROR'
};

// Redis keys prefixes
const REDIS_KEYS = {
  SESSION: 'session:',
  USER: 'user:',
  ORDER: 'order:',
  NOTIFICATION: 'notification:',
  CACHE: 'cache:'
};

// Channels de Redis Pub/Sub
const REDIS_CHANNELS = {
  NOTIFICATIONS: 'notifications',
  ORDER_EVENTS: 'order_events',
  PRODUCTION_EVENTS: 'production_events',
  LOGISTICS_EVENTS: 'logistics_events'
};

// Configuración de Traslap
const TRASLAP_CONFIG = {
  STATUS_MAPPING: {
    'GENERADO': 'ENVIADO',
    'DEPOSITO': 'RECIBIDO',
    'REPARTO': 'EN_REPARTO',
    'REPROGRAMADO': 'REPROGRAMADO',
    'AUSENTE': 'AUSENTE',
    'CANCELADO': 'CANCELADO',
    'FUERA_DE_ZONA': 'FUERA_ZONA',
    'ENTREGADO': 'ENTREGADO'
  }
};

module.exports = {
  SERVICES,
  LIMITS,
  ERROR_MESSAGES,
  ERROR_CODES,
  REDIS_KEYS,
  REDIS_CHANNELS,
  TRASLAP_CONFIG
};

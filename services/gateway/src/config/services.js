// src/config/services.js
// pathRewrite solo donde el prefix del gateway NO coincide con las rutas del servicio

const SERVICES = {
  auth: {
    url:    process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
    prefix: '/api/auth',
    public: true,
  },
  users: {
    url:          process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
    prefix:       '/api/users',
    public:       false,
    allowedRoles: ['ADMIN'],
  },
  orders: {
    url:          process.env.ORDER_SERVICE_URL || 'http://localhost:3002',
    prefix:       '/api/orders',
    public:       false,
    allowedRoles: ['ADMIN', 'SELLER'],
    // Sin pathRewrite — order-service tiene /api/orders/* igual que el prefix ✅
  },
  customers: {
    // Los clientes viven en order-service pero el frontend los llama por /api/customers
    url:          process.env.ORDER_SERVICE_URL || 'http://localhost:3002',
    prefix:       '/api/customers',
    public:       false,
    allowedRoles: ['ADMIN', 'SELLER'],
  },
  inventory: {
    url:          process.env.INVENTORY_SERVICE_URL || 'http://localhost:3003',
    prefix:       '/api/inventory',
    public:       false,
    allowedRoles: ['ADMIN', 'FACTORY', 'SELLER'],
    // inventory-service tiene /api/products/* y /api/inventory-movements/*
    // /api/inventory/products/* → rewrite → /api/products/* ✅
    pathRewrite: { '^/api/inventory': '/api' },
  },
  production: {
    url:          process.env.PRODUCTION_SERVICE_URL || 'http://localhost:3004',
    prefix:       '/api/production',
    public:       false,
    allowedRoles: ['ADMIN', 'FACTORY'],
  },
  logistics: {
    url:          process.env.LOGISTICS_SERVICE_URL || 'http://localhost:3005',
    prefix:       '/api/logistics',
    public:       false,
    allowedRoles: ['ADMIN', 'LOGISTICS'],
  },
  stock: {
    url:          process.env.STOCK_SERVICE_URL || 'http://localhost:3009',
    prefix:       '/api/stock',
    public:       false,
    allowedRoles: ['ADMIN', 'FACTORY', 'SELLER'],
    // stock-service tiene /api/stock/* igual que el prefix ✅
  },
  factory: {
    url:          process.env.FACTORY_SERVICE_URL || 'http://localhost:3004',
    prefix:       '/api/factory',
    public:       false,
    allowedRoles: ['ADMIN', 'FACTORY'],
    // factory-service tiene /api/production-orders/*
    // /api/factory/production-orders/* → rewrite → /api/production-orders/* ✅
    pathRewrite: { '^/api/factory': '/api' },
  },
  notifications: {
    url:          process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3010',
    prefix:       '/api/notifications',
    public:       false,
    allowedRoles: ['ADMIN', 'SELLER', 'FACTORY', 'LOGISTICS'],
    // notification-service tiene /api/notifications/* igual que el prefix ✅
  },
  remito: {
  url:          process.env.REMITO_SERVICE_URL || 'http://localhost:3008',
  prefix:       '/api/remito',
  public:       false,
  allowedRoles: ['ADMIN', 'SELLER', 'LOGISTICS'],
  },
  rawMaterials: {
  url:          process.env.FACTORY_SERVICE_URL || 'http://localhost:3004',
  prefix:       '/api/raw-materials',
  public:       false,
  allowedRoles: ['ADMIN', 'FACTORY'],
  pathRewrite:  { '^/api/raw-materials': '/api/raw-materials' },
},
};

const PUBLIC_PATHS = [
  '/health',
  '/api/auth/login',
  '/api/auth/refresh',
];

module.exports = { SERVICES, PUBLIC_PATHS };
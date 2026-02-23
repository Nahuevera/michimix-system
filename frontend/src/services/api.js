// src/api/api.js
// Una sola instancia axios → gateway en :3000
// El gateway hace pathRewrite solo para inventory, factory y remitos.
// Orders, auth, stock, notifications NO necesitan rewrite — sus paths coinciden.

import axios from 'axios';

const GATEWAY_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: GATEWAY_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ============================================================
// AUTH — /api/auth/* → auth-service /api/auth/*
//        /api/users/* → auth-service /api/users/*
// ============================================================
export const authService = {
  login: (email, password) =>
    api.post('/api/auth/login', { email, password }).then(r => r.data),

  register: (email, password, role) =>
    api.post('/api/auth/register', { email, password, role }).then(r => r.data),

  logout: () =>
    api.post('/api/auth/logout').then(r => r.data),

  getCurrentUser: () =>
    api.get('/api/auth/me').then(r => r.data),

  getUsers: (params) =>
    api.get('/api/users', { params }).then(r => r.data),

  getUser: (id) =>
    api.get(`/api/users/${id}`).then(r => r.data),

  createUser: (userData) =>
    api.post('/api/users', userData).then(r => r.data),

  updateUser: (id, userData) =>
    api.put(`/api/users/${id}`, userData).then(r => r.data),

  deleteUser: (id) =>
    api.delete(`/api/users/${id}`).then(r => r.data),
};

// ============================================================
// ORDERS — /api/orders/* → order-service /api/orders/*
// Sin pathRewrite — el servicio tiene /api/orders/* igual
// ============================================================
export const orderService = {
  getCustomers: (params) =>
    api.get('/api/customers', { params }).then(r => r.data),

  createCustomer: (customer) =>
    api.post('/api/customers', customer).then(r => r.data),

  searchCustomers: (query) =>
    api.get('/api/customers/search', { params: { q: query } }).then(r => r.data),

  updateCustomer: (id, data) =>
    api.put(`/api/customers/${id}`, data).then(r => r.data),

  getOrders: (params) =>
    api.get('/api/orders', { params }).then(r => r.data),

  getOrder: (id) =>
    api.get(`/api/orders/${id}`).then(r => r.data),

  createOrder: (order) =>
    api.post('/api/orders', order).then(r => r.data),

  updateOrderStatus: (id, status, notes) =>
    api.patch(`/api/orders/${id}/status`, { status, notes }).then(r => r.data),

  getOrderStats: () =>
    api.get('/api/orders/stats').then(r => r.data),
};

// ============================================================
// INVENTORY — /api/inventory/* → con pathRewrite → /api/*
// inventory-service tiene /api/products/* y /api/inventory-movements/*
// ============================================================
export const inventoryService = {
  getProducts: (params) =>
    api.get('/api/inventory/products', { params }).then(r => r.data),

  getProduct: (id) =>
    api.get(`/api/inventory/products/${id}`).then(r => r.data),

  createProduct: (product) =>
    api.post('/api/inventory/products', product).then(r => r.data),

  updateProduct: (id, product) =>
    api.put(`/api/inventory/products/${id}`, product).then(r => r.data),

  updateStock: (id, quantity, type) =>
    api.patch(`/api/inventory/products/${id}/stock`, { quantity, type }).then(r => r.data),

  searchProducts: (query) =>
    api.get('/api/inventory/products/search', { params: { q: query } }).then(r => r.data),

  getCategories: () =>
    api.get('/api/inventory/products/categories').then(r => r.data),

  getLowStockProducts: () =>
    api.get('/api/inventory/products/low-stock').then(r => r.data),

  getInventoryStats: () =>
    api.get('/api/inventory/products/stats').then(r => r.data),

  getInventoryMovements: (params) =>
    api.get('/api/inventory/inventory-movements', { params }).then(r => r.data),

  createStockReport: (reportData) =>
    api.post('/api/inventory/products/stock-reports', reportData).then(r => r.data),

  getStockReports: (params) =>
    api.get('/api/inventory/products/stock-reports', { params }).then(r => r.data),

  getStockReport: (id) =>
    api.get(`/api/inventory/products/stock-reports/${id}`).then(r => r.data),

  updateStockReportStatus: (id, status, admin_notes) =>
    api.patch(`/api/inventory/products/stock-reports/${id}/status`, { status, admin_notes }).then(r => r.data),

  getStockReportsStats: () =>
    api.get('/api/inventory/products/stock-reports/stats').then(r => r.data),
};

// ============================================================
// STOCK — /api/stock/* → stock-service /api/stock/*
// Sin pathRewrite — paths coinciden exacto
// ============================================================
export const stockService = {
  getAllStockLevels: (filters) =>
    api.get('/api/stock', { params: filters }).then(r => r.data),

  getProductStock: (productId) =>
    api.get(`/api/stock/${productId}`).then(r => r.data),

  checkAvailability: (items) =>
    api.post('/api/stock/check-availability', { items }).then(r => r.data),

  addStock: (productId, quantity, reason) =>
    api.post(`/api/stock/${productId}/add`, { quantity, ...(reason?.trim() && { reason }) }).then(r => r.data),

  subtractStock: (productId, quantity, reason) =>
    api.post(`/api/stock/${productId}/subtract`, { quantity, ...(reason?.trim() && { reason }) }).then(r => r.data),

  setStock: (productId, quantity, reason) =>
    api.post(`/api/stock/${productId}/set`, { quantity, ...(reason?.trim() && { reason }) }).then(r => r.data),

  reserveStock: (items, orderId) =>
    api.post('/api/stock/reserve', { items, order_id: orderId }).then(r => r.data),

  releaseStock: (items, orderId, reason) =>
    api.post('/api/stock/release', { items, order_id: orderId, reason }).then(r => r.data),

  getMovementHistory: (productId, filters) =>
    api.get(`/api/stock/${productId}/history`, { params: filters }).then(r => r.data),

  getStats: () =>
    api.get('/api/stock/stats').then(r => r.data),

  getLowStock: () =>
    api.get('/api/stock/low-stock').then(r => r.data),

  getAlerts: () =>
    api.get('/api/stock/alerts').then(r => r.data),
};

// ============================================================
// FACTORY — /api/factory/* → con pathRewrite → /api/*
// factory-service tiene /api/production-orders/*
// ============================================================
export const factoryService = {
  getProductionOrders: (params) =>
    api.get('/api/factory/production-orders', { params }).then(r => r.data),

  getProductionOrder: (id) =>
    api.get(`/api/factory/production-orders/${id}`).then(r => r.data),

  createProductionOrder: (order) =>
    api.post('/api/factory/production-orders', order).then(r => r.data),

  startProduction: (id) =>
    api.patch(`/api/factory/production-orders/${id}/start`).then(r => r.data),

  completeProduction: (id) =>
    api.patch(`/api/factory/production-orders/${id}/complete`).then(r => r.data),

  updateProductionItem: (itemId, itemData) =>
    api.patch(`/api/factory/production-orders/items/${itemId}`, itemData).then(r => r.data),

  getProductionLogs: (id) =>
    api.get(`/api/factory/production-orders/${id}/logs`).then(r => r.data),

  cancelProductionOrder: (id) =>
    api.delete(`/api/factory/production-orders/${id}`).then(r => r.data),

  getProductionStats: () =>
    api.get('/api/factory/production-orders/stats').then(r => r.data),
};

// ============================================================
// REMITOS — /api/remitos/* → con pathRewrite → /api/*
// remito-service tiene /api/remito/*
// ============================================================
// Reemplaza el bloque remitoService en src/services/api.js
// El controller no se toca — el nombre se construye en el cliente

export const remitoService = {
  generatePDF: async (orderId, remitoData = {}, orderNumber = '') => {
    const response = await api.post(
      '/api/remito/generate-pdf',
      { order_id: orderId, remito_data: remitoData },
      { responseType: 'blob' }
    );

    // Fecha Argentina para el nombre del archivo
    const fechaHoy = new Date().toLocaleDateString('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      day: '2-digit', month: '2-digit', year: 'numeric'
    }).replace(/\//g, '-');

    // Intentar leer del header, si no → construir con datos de la orden
    const disposition = response.headers['content-disposition'] || '';
    const match = disposition.match(/filename[^;=\n]*=\s*["']?([^"';\n]+)["']?/i);
    const filename = match?.[1]?.trim()
      || (orderNumber ? `Remito_${orderNumber}_${fechaHoy}.pdf` : `Remito_${fechaHoy}.pdf`);

    const url  = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href  = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);

    return { success: true, filename };
  },

  getPreview: (orderId) =>
    api.get(`/api/remito/preview/${orderId}`).then(r => r.data),
};

// ============================================================
// NOTIFICATIONS — /api/notifications/* → notif-service /api/notifications/*
// Sin pathRewrite — paths coinciden exacto
// ============================================================
export const notificationService = {
  getMyNotifications: (params) =>
    api.get('/api/notifications', { params }).then(r => r.data),

  getByRole: (role, params) =>
    api.get(`/api/notifications/role/${role}`, { params }).then(r => r.data),

  getUnreadCount: () =>
    api.get('/api/notifications/unread/count').then(r => r.data),

  markAsRead: (id) =>
    api.patch(`/api/notifications/${id}/read`).then(r => r.data),

  markAllAsRead: () =>
    api.patch('/api/notifications/all/read').then(r => r.data),

  markRoleAsRead: (role) =>
    api.patch(`/api/notifications/role/${role}/read-all`).then(r => r.data),
};
export const rawMaterialService = {
  getAll: (params) =>
    api.get('/api/factory/raw-materials', { params }).then(r => r.data),

  getById: (id) =>
    api.get(`/api/factory/raw-materials/${id}`).then(r => r.data),

  create: (data) =>
    api.post('/api/factory/raw-materials', data).then(r => r.data),

  update: (id, data) =>
    api.put(`/api/factory/raw-materials/${id}`, data).then(r => r.data),

  addStock: (id, quantity, reason) =>
    api.post(`/api/factory/raw-materials/${id}/add-stock`, { quantity, reason }).then(r => r.data),

  getLowStock: () =>
    api.get('/api/factory/raw-materials/low-stock').then(r => r.data),

  getStats: () =>
    api.get('/api/factory/raw-materials/stats').then(r => r.data),

  getRecipe: (productId) =>
    api.get(`/api/factory/raw-materials/recipe/${productId}`).then(r => r.data),
};

export default {
  auth:          authService,
  orders:        orderService,
  inventory:     inventoryService,
  stock:         stockService,
  factory:       factoryService,
  remito:        remitoService,
  notifications: notificationService,
  rawMaterials: rawMaterialService,
};
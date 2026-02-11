

// import axios from 'axios';

// const API_BASE_URL = 'http://localhost';

// // Instancias de Axios para cada servicio
// const authAPI = axios.create({
//   baseURL: `${API_BASE_URL}:3001/api`,
//   headers: { 'Content-Type': 'application/json' }
// });

// const orderAPI = axios.create({
//   baseURL: `${API_BASE_URL}:3002/api`,
//   headers: { 'Content-Type': 'application/json' }
// });

// const inventoryAPI = axios.create({
//   baseURL: `${API_BASE_URL}:3003/api`,
//   headers: { 'Content-Type': 'application/json' }
// });

// const stockAPI = axios.create({
//   baseURL: `${API_BASE_URL}:3009/api`,
//   headers: { 'Content-Type': 'application/json' }
// });

// const factoryAPI = axios.create({
//   baseURL: `${API_BASE_URL}:3004/api`,
//   headers: { 'Content-Type': 'application/json' }
// });

// // Interceptor para agregar token a todas las peticiones
// const addAuthInterceptor = (api) => {
//   api.interceptors.request.use(
//     (config) => {
//       const token = localStorage.getItem('token');
//       if (token) {
//         config.headers.Authorization = `Bearer ${token}`;
//       }
//       return config;
//     },
//     (error) => Promise.reject(error)
//   );

//   api.interceptors.response.use(
//     (response) => response,
//     (error) => {
//       if (error.response?.status === 401) {
//         localStorage.removeItem('token');
//         localStorage.removeItem('user');
//         window.location.href = '/login';
//       }
//       return Promise.reject(error);
//     }
//   );
// };

// // Agregar interceptores a todas las instancias
// [authAPI, orderAPI, inventoryAPI, stockAPI, factoryAPI].forEach(addAuthInterceptor);

// // ============================================
// // AUTH SERVICE
// // ============================================
// export const authService = {
//   // Autenticación
//   login: async (email, password) => {
//     const { data } = await authAPI.post('/auth/login', { email, password });
//     return data;
//   },

//   register: async (email, password, role) => {
//     const { data } = await authAPI.post('/auth/register', { email, password, role });
//     return data;
//   },

//   logout: async () => {
//     const { data } = await authAPI.post('/auth/logout');
//     return data;
//   },

//   getCurrentUser: async () => {
//     const { data } = await authAPI.get('/auth/me');
//     return data;
//   },

//   // Gestión de usuarios (solo ADMIN)
//   getUsers: async () => {
//     const { data } = await authAPI.get('/users');
//     return data;
//   },

//   getUser: async (id) => {
//     const { data } = await authAPI.get(`/users/${id}`);
//     return data;
//   },

//   createUser: async (userData) => {
//     const { data } = await authAPI.post('/users', userData);
//     return data;
//   },

//   updateUser: async (id, userData) => {
//     const { data } = await authAPI.put(`/users/${id}`, userData);
//     return data;
//   },

//   deleteUser: async (id) => {
//     const { data } = await authAPI.delete(`/users/${id}`);
//     return data;
//   }
// };

// // ============================================
// // ORDER SERVICE
// // ============================================
// export const orderService = {
//   // Clientes
//   getCustomers: async (params) => {
//     const { data } = await orderAPI.get('/customers', { params });
//     return data;
//   },

//   createCustomer: async (customer) => {
//     const { data } = await orderAPI.post('/customers', customer);
//     return data;
//   },

//   searchCustomers: async (query) => {
//     const { data } = await orderAPI.get(`/customers/search?q=${query}`);
//     return data;
//   },

//   updateCustomer: async (id, customerData) => {
//     const { data } = await orderAPI.put(`/customers/${id}`, customerData);
//     return data;
//   },

//   // Órdenes
//   getOrders: async (params) => {
//     const { data } = await orderAPI.get('/orders', { params });
//     return data;
//   },

//   getOrder: async (id) => {
//     const { data } = await orderAPI.get(`/orders/${id}`);
//     return data;
//   },

//   createOrder: async (order) => {
//     const { data } = await orderAPI.post('/orders', order);
//     return data;
//   },

//   updateOrderStatus: async (id, status, notes) => {
//     const { data } = await orderAPI.patch(`/orders/${id}/status`, { status, notes });
//     return data;
//   },

//   getOrderStats: async () => {
//     const { data } = await orderAPI.get('/orders/stats');
//     return data;
//   }
// };

// // ============================================
// // INVENTORY SERVICE (Catálogo de productos)
// // ============================================
// export const inventoryService = {
//   getProducts: async (params) => {
//     const { data } = await inventoryAPI.get('/products', { params });
//     return data;
//   },

//   getProduct: async (id) => {
//     const { data } = await inventoryAPI.get(`/products/${id}`);
//     return data;
//   },

//   createProduct: async (product) => {
//     const { data } = await inventoryAPI.post('/products', product);
//     return data;
//   },

//   updateProduct: async (id, product) => {
//     const { data } = await inventoryAPI.put(`/products/${id}`, product);
//     return data;
//   },

//   updateStock: async (id, quantity, type) => {
//     const { data } = await inventoryAPI.patch(`/products/${id}/stock`, { quantity, type });
//     return data;
//   },

//   searchProducts: async (query) => {
//     const { data } = await inventoryAPI.get(`/products/search?q=${query}`);
//     return data;
//   },

//   getCategories: async () => {
//     const { data } = await inventoryAPI.get('/products/categories');
//     return data;
//   },

//   getLowStockProducts: async () => {
//     const { data } = await inventoryAPI.get('/products/low-stock');
//     return data;
//   },

//   getInventoryStats: async () => {
//     const { data } = await inventoryAPI.get('/products/stats');
//     return data;
//   },

//   getInventoryMovements: async (params) => {
//     const { data } = await inventoryAPI.get('/inventory-movements', { params });
//     return data;
//   }
// };

// // ============================================
// // STOCK SERVICE (Gestión de inventario)
// // ============================================
// export const stockService = {
//   // Consultas de stock
//   getAllStockLevels: async (filters) => {
//     const { data } = await stockAPI.get('/stock', { params: filters });
//     return data;
//   },

//   getProductStock: async (productId) => {
//     const { data } = await stockAPI.get(`/stock/${productId}`);
//     return data;
//   },

//   checkAvailability: async (items) => {
//     const { data } = await stockAPI.post('/stock/check-availability', { items });
//     return data;
//   },

//   // Movimientos manuales de stock
// addStock: async (productId, quantity, reason) => {
//   const token = localStorage.getItem('token');
  
//   // ✅ Solo enviar reason si tiene contenido
//   const payload = { quantity };
//   if (reason && reason.trim()) {
//     payload.reason = reason;
//   }
  
//   const { data } = await stockAPI.post(
//     `/stock/${productId}/add`, 
//     payload,
//     {
//       headers: {
//         'Authorization': `Bearer ${token}`
//       }
//     }
//   );
//   return data;
// },

// subtractStock: async (productId, quantity, reason) => {
//   const token = localStorage.getItem('token');
  
//   // ✅ Solo enviar reason si tiene contenido
//   const payload = { quantity };
//   if (reason && reason.trim()) {
//     payload.reason = reason;
//   }
  
//   const { data } = await stockAPI.post(
//     `/stock/${productId}/subtract`, 
//     payload,
//     {
//       headers: {
//         'Authorization': `Bearer ${token}`
//       }
//     }
//   );
//   return data;
// },

// setStock: async (productId, quantity, reason) => {
//   const token = localStorage.getItem('token');
  
//   // ✅ Solo enviar reason si tiene contenido
//   const payload = { quantity };
//   if (reason && reason.trim()) {
//     payload.reason = reason;
//   }
  
//   const { data } = await stockAPI.post(
//     `/stock/${productId}/set`, 
//     payload,
//     {
//       headers: {
//         'Authorization': `Bearer ${token}`
//       }
//     }
//   );
//   return data;
// },

//   // Reservas de stock (para órdenes)
//   reserveStock: async (items, orderId) => {
//     const { data } = await stockAPI.post('/stock/reserve', { items, order_id: orderId });
//     return data;
//   },

//   releaseStock: async (items, orderId, reason) => {
//     const { data } = await stockAPI.post('/stock/release', { items, order_id: orderId, reason });
//     return data;
//   },

//   // Historial y reportes
//   getMovementHistory: async (productId, filters) => {
//     const { data } = await stockAPI.get(`/stock/${productId}/history`, { params: filters });
//     return data;
//   },

//   getStats: async () => {
//     const { data } = await stockAPI.get('/stock/stats');
//     return data;
//   },

//   getLowStock: async () => {
//     const { data } = await stockAPI.get('/stock/low-stock');
//     return data;
//   },

//   getAlerts: async () => {
//     const { data } = await stockAPI.get('/stock/alerts');
//     return data;
//   }
// };


// // ============================================
// // FACTORY SERVICE
// // ============================================
// export const factoryService = {
//   // Órdenes de Producción
//   getProductionOrders: async (params) => {
//     const { data } = await factoryAPI.get('/production-orders', { params });
//     return data;
//   },

//   getProductionOrder: async (id) => {
//     const { data } = await factoryAPI.get(`/production-orders/${id}`);
//     return data;
//   },

//   createProductionOrder: async (order) => {
//     const { data } = await factoryAPI.post('/production-orders', order);
//     return data;
//   },

//   startProduction: async (id) => {
//     const { data } = await factoryAPI.patch(`/production-orders/${id}/start`);
//     return data;
//   },

//   completeProduction: async (id) => {
//     const { data } = await factoryAPI.patch(`/production-orders/${id}/complete`);
//     return data;
//   },

//   updateProductionItem: async (itemId, data) => {
//     const { data: response } = await factoryAPI.patch(`/production-orders/items/${itemId}`, data);
//     return response;
//   },

//   getProductionLogs: async (id) => {
//     const { data } = await factoryAPI.get(`/production-orders/${id}/logs`);
//     return data;
//   },

//   getProductionStats: async () => {
//     const { data } = await factoryAPI.get('/production-orders/stats');
//     return data;
//   },

//   cancelProductionOrder: async (id) => {
//     const { data } = await factoryAPI.delete(`/production-orders/${id}`);
//     return data;
//   }
// };

// export default {
//   auth: authService,
//   orders: orderService,
//   inventory: inventoryService,
//   stock: stockService,
//   factory: factoryService,
// };
import axios from 'axios';

const API_BASE_URL = 'http://localhost';

// Instancias de Axios para cada servicio
const authAPI = axios.create({
  baseURL: `${API_BASE_URL}:3001/api`,
  headers: { 'Content-Type': 'application/json' }
});

const orderAPI = axios.create({
  baseURL: `${API_BASE_URL}:3002/api`,
  headers: { 'Content-Type': 'application/json' }
});

const inventoryAPI = axios.create({
  baseURL: `${API_BASE_URL}:3003/api`,
  headers: { 'Content-Type': 'application/json' }
});

const stockAPI = axios.create({
  baseURL: `${API_BASE_URL}:3009/api`,
  headers: { 'Content-Type': 'application/json' }
});

const factoryAPI = axios.create({
  baseURL: `${API_BASE_URL}:3004/api`,
  headers: { 'Content-Type': 'application/json' }
});

// ============================================
// NUEVO: REMITO API
// ============================================
const remitoAPI = axios.create({
  baseURL: `${API_BASE_URL}:3008/api`,
  headers: { 'Content-Type': 'application/json' }
});

// Interceptor para agregar token a todas las peticiones
const addAuthInterceptor = (api) => {
  api.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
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
};

// Agregar interceptores a todas las instancias
[authAPI, orderAPI, inventoryAPI, stockAPI, factoryAPI, remitoAPI].forEach(addAuthInterceptor);

// ============================================
// AUTH SERVICE
// ============================================
export const authService = {
  // Autenticación
  login: async (email, password) => {
    const { data } = await authAPI.post('/auth/login', { email, password });
    return data;
  },

  register: async (email, password, role) => {
    const { data } = await authAPI.post('/auth/register', { email, password, role });
    return data;
  },

  logout: async () => {
    const { data } = await authAPI.post('/auth/logout');
    return data;
  },

  getCurrentUser: async () => {
    const { data } = await authAPI.get('/auth/me');
    return data;
  },

  // Gestión de usuarios (solo ADMIN)
  getUsers: async () => {
    const { data } = await authAPI.get('/users');
    return data;
  },

  getUser: async (id) => {
    const { data } = await authAPI.get(`/users/${id}`);
    return data;
  },

  createUser: async (userData) => {
    const { data } = await authAPI.post('/users', userData);
    return data;
  },

  updateUser: async (id, userData) => {
    const { data } = await authAPI.put(`/users/${id}`, userData);
    return data;
  },

  deleteUser: async (id) => {
    const { data } = await authAPI.delete(`/users/${id}`);
    return data;
  }
};

// ============================================
// ORDER SERVICE
// ============================================
export const orderService = {
  // Clientes
  getCustomers: async (params) => {
    const { data } = await orderAPI.get('/customers', { params });
    return data;
  },

  createCustomer: async (customer) => {
    const { data } = await orderAPI.post('/customers', customer);
    return data;
  },

  searchCustomers: async (query) => {
    const { data } = await orderAPI.get(`/customers/search?q=${query}`);
    return data;
  },

  updateCustomer: async (id, customerData) => {
    const { data } = await orderAPI.put(`/customers/${id}`, customerData);
    return data;
  },

  // Órdenes
  getOrders: async (params) => {
    const { data } = await orderAPI.get('/orders', { params });
    return data;
  },

  getOrder: async (id) => {
    const { data } = await orderAPI.get(`/orders/${id}`);
    return data;
  },

  createOrder: async (order) => {
    const { data } = await orderAPI.post('/orders', order);
    return data;
  },

  updateOrderStatus: async (id, status, notes) => {
    const { data } = await orderAPI.patch(`/orders/${id}/status`, { status, notes });
    return data;
  },

  getOrderStats: async () => {
    const { data } = await orderAPI.get('/orders/stats');
    return data;
  }
};

// ============================================
// INVENTORY SERVICE (Catálogo de productos)
// ============================================
export const inventoryService = {
  getProducts: async (params) => {
    const { data } = await inventoryAPI.get('/products', { params });
    return data;
  },

  getProduct: async (id) => {
    const { data } = await inventoryAPI.get(`/products/${id}`);
    return data;
  },

  createProduct: async (product) => {
    const { data } = await inventoryAPI.post('/products', product);
    return data;
  },

  updateProduct: async (id, product) => {
    const { data } = await inventoryAPI.put(`/products/${id}`, product);
    return data;
  },

  updateStock: async (id, quantity, type) => {
    const { data } = await inventoryAPI.patch(`/products/${id}/stock`, { quantity, type });
    return data;
  },

  searchProducts: async (query) => {
    const { data } = await inventoryAPI.get(`/products/search?q=${query}`);
    return data;
  },

  getCategories: async () => {
    const { data } = await inventoryAPI.get('/products/categories');
    return data;
  },

  getLowStockProducts: async () => {
    const { data } = await inventoryAPI.get('/products/low-stock');
    return data;
  },

  getInventoryStats: async () => {
    const { data } = await inventoryAPI.get('/products/stats');
    return data;
  },

  getInventoryMovements: async (params) => {
    const { data } = await inventoryAPI.get('/inventory-movements', { params });
    return data;
  }
};

// ============================================
// STOCK SERVICE (Gestión de inventario)
// ============================================
export const stockService = {
  // Consultas de stock
  getAllStockLevels: async (filters) => {
    const { data } = await stockAPI.get('/stock', { params: filters });
    return data;
  },

  getProductStock: async (productId) => {
    const { data } = await stockAPI.get(`/stock/${productId}`);
    return data;
  },

  checkAvailability: async (items) => {
    const { data } = await stockAPI.post('/stock/check-availability', { items });
    return data;
  },

  // Movimientos manuales de stock
  addStock: async (productId, quantity, reason) => {
    const token = localStorage.getItem('token');
    
    const payload = { quantity };
    if (reason && reason.trim()) {
      payload.reason = reason;
    }
    
    const { data } = await stockAPI.post(
      `/stock/${productId}/add`, 
      payload,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );
    return data;
  },

  subtractStock: async (productId, quantity, reason) => {
    const token = localStorage.getItem('token');
    
    const payload = { quantity };
    if (reason && reason.trim()) {
      payload.reason = reason;
    }
    
    const { data } = await stockAPI.post(
      `/stock/${productId}/subtract`, 
      payload,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );
    return data;
  },

  setStock: async (productId, quantity, reason) => {
    const token = localStorage.getItem('token');
    
    const payload = { quantity };
    if (reason && reason.trim()) {
      payload.reason = reason;
    }
    
    const { data } = await stockAPI.post(
      `/stock/${productId}/set`, 
      payload,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );
    return data;
  },

  // Reservas de stock (para órdenes)
  reserveStock: async (items, orderId) => {
    const { data } = await stockAPI.post('/stock/reserve', { items, order_id: orderId });
    return data;
  },

  releaseStock: async (items, orderId, reason) => {
    const { data } = await stockAPI.post('/stock/release', { items, order_id: orderId, reason });
    return data;
  },

  // Historial y reportes
  getMovementHistory: async (productId, filters) => {
    const { data } = await stockAPI.get(`/stock/${productId}/history`, { params: filters });
    return data;
  },

  getStats: async () => {
    const { data } = await stockAPI.get('/stock/stats');
    return data;
  },

  getLowStock: async () => {
    const { data } = await stockAPI.get('/stock/low-stock');
    return data;
  },

  getAlerts: async () => {
    const { data } = await stockAPI.get('/stock/alerts');
    return data;
  }
};

// ============================================
// FACTORY SERVICE
// ============================================
export const factoryService = {
  // Órdenes de Producción
  getProductionOrders: async (params) => {
    const { data } = await factoryAPI.get('/production-orders', { params });
    return data;
  },

  getProductionOrder: async (id) => {
    const { data } = await factoryAPI.get(`/production-orders/${id}`);
    return data;
  },

  createProductionOrder: async (order) => {
    const { data } = await factoryAPI.post('/production-orders', order);
    return data;
  },

  startProduction: async (id) => {
    const { data } = await factoryAPI.patch(`/production-orders/${id}/start`);
    return data;
  },

  completeProduction: async (id) => {
    const { data } = await factoryAPI.patch(`/production-orders/${id}/complete`);
    return data;
  },

  updateProductionItem: async (itemId, data) => {
    const { data: response } = await factoryAPI.patch(`/production-orders/items/${itemId}`, data);
    return response;
  },

  getProductionLogs: async (id) => {
    const { data } = await factoryAPI.get(`/production-orders/${id}/logs`);
    return data;
  },

  getProductionStats: async () => {
    const { data } = await factoryAPI.get('/production-orders/stats');
    return data;
  },

  cancelProductionOrder: async (id) => {
    const { data } = await factoryAPI.delete(`/production-orders/${id}`);
    return data;
  }
};

// ============================================
// REMITO SERVICE - NUEVO
// ============================================
export const remitoService = {
  /**
   * Genera y descarga un PDF de remito
   * @param {string} orderId - ID de la orden
   * @param {object} remitoData - Datos opcionales del remito (numeroRemito, fecha, observaciones, bultos, totalKilos)
   */
  generatePDF: async (orderId, remitoData = {}) => {
    try {
      const response = await remitoAPI.post(
        '/remito/generate-pdf',
        {
          order_id: orderId,
          remito_data: remitoData
        },
        {
          responseType: 'blob' // Importante para recibir el PDF como blob
        }
      );

      // Crear URL del blob para descargar
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Extraer nombre del archivo del header si está disponible
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'remito.pdf';
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1];
        }
      }
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      
      // Limpiar
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      return { success: true, filename };
    } catch (error) {
      console.error('Error generando PDF de remito:', error);
      throw error;
    }
  },

  /**
   * Obtiene una vista previa de los datos del remito
   * @param {string} orderId - ID de la orden
   */
  getPreview: async (orderId) => {
    const { data } = await remitoAPI.get(`/remito/preview/${orderId}`);
    return data;
  }
};

export default {
  auth: authService,
  orders: orderService,
  inventory: inventoryService,
  stock: stockService,
  factory: factoryService,
  remito: remitoService  // NUEVO
};
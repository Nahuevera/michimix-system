const axios = require('axios');

/**
 * Genera un número de orden único
 * Formato: MX-YYYYMMDD-XXXX
 */
function generateOrderNumber() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  
  return `MX-${year}${month}${day}-${random}`;
}

/**
 * Valida formato de email
 */
function isValidEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

/**
 * Valida número de teléfono argentino
 */
function isValidPhone(phone) {
  const regex = /^(\+54)?[\s-]?(\d{2,4})[\s-]?(\d{6,8})$/;
  return regex.test(phone);
}

/**
 * Formatea precio para mostrar
 */
function formatPrice(amount) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS'
  }).format(amount);
}

/**
 * Calcula el total de items
 */
function calculateTotal(items) {
  return items.reduce((sum, item) => {
    return sum + (item.quantity * item.unit_price);
  }, 0);
}

/**
 * Genera tracking number para envío
 */
function generateTrackingNumber() {
  const prefix = 'TRACK';
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  
  return `${prefix}-${timestamp}-${random}`;
}

/**
 * Hace request HTTP con retry
 */
async function fetchWithRetry(url, options = {}, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await axios({ url, ...options });
      return response.data;
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}

/**
 * Sanitiza input de usuario
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  return input.trim().replace(/[<>]/g, '');
}

/**
 * Parsea query params de paginación
 */
function parsePaginationParams(query) {
  const page = parseInt(query.page) || 1;
  const limit = Math.min(parseInt(query.limit) || 10, 100);
  const offset = (page - 1) * limit;
  
  return { page, limit, offset };
}

/**
 * Respuesta estándar de API
 */
function apiResponse(success, data, message = null) {
  return {
    success,
    data,
    message,
    timestamp: new Date().toISOString()
  };
}

/**
 * Manejo de errores estándar
 */
function handleError(error, res) {
  console.error('Error:', error);
  
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal Server Error';
  
  res.status(statusCode).json({
    success: false,
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    },
    timestamp: new Date().toISOString()
  });
}

module.exports = {
  generateOrderNumber,
  isValidEmail,
  isValidPhone,
  formatPrice,
  calculateTotal,
  generateTrackingNumber,
  fetchWithRetry,
  sanitizeInput,
  parsePaginationParams,
  apiResponse,
  handleError
};

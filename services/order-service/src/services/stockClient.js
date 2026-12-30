const axios = require('axios');

class StockClient {
  constructor() {
    this.baseURL = process.env.STOCK_SERVICE_URL || 'http://localhost:3009';
  }

  // ✅ Headers internos — bypasea el JWT del stock-service
  // El order-service llama directo a stock sin pasar por gateway, entonces
  // no hay JWT válido. x-internal-service hace que el middleware del stock-service
  // inyecte un usuario sistema en vez de exigir authenticate().
  _buildHeaders(authToken) {
    return {
      'Content-Type':       'application/json',
      'x-internal-service': 'order-service',
      'x-internal-service-token': process.env.INTERNAL_SERVICE_TOKEN,
      ...(authToken ? { 'Authorization': authToken } : {})
    };
  }

  async checkAvailability(items, authToken) {
    try {
      console.log(`[STOCK-CLIENT] Checking stock for ${items.length} items...`);
      const response = await axios.post(
        `${this.baseURL}/api/stock/check-availability`,
        { items },
        { headers: this._buildHeaders(authToken), timeout: 5000 }
      );
      console.log(`[STOCK-CLIENT] ✅ all_available: ${response.data?.data?.all_available}`);
      return response.data;
    } catch (error) {
      console.error('[STOCK-CLIENT] ❌ checkAvailability:', error.message, error.response?.status);
      if (error.code === 'ECONNREFUSED') {
        console.warn('[STOCK-CLIENT] Stock service unavailable, skipping check');
        return { success: true, data: { all_available: true, items: items.map(i => ({ ...i, available: true })) } };
      }
      throw error;
    }
  }

  async reserveStock(orderId, items, authToken) {
    try {
      console.log(`[STOCK-CLIENT] Reserving stock for order ${orderId}...`);
      const response = await axios.post(
        `${this.baseURL}/api/stock/reserve`,
        { items, order_id: orderId },
        { headers: this._buildHeaders(authToken), timeout: 10000 }
      );
      console.log(`[STOCK-CLIENT] ✅ Stock reserved for order ${orderId}`);
      return response.data;
    } catch (error) {
      console.error('[STOCK-CLIENT] ❌ reserveStock:', error.message, error.response?.status);
      if (error.code === 'ECONNREFUSED') {
        return { success: false, skipped: true };
      }
      throw error;
    }
  }

  async releaseStock(orderId, items, reason, authToken) {
    try {
      console.log(`[STOCK-CLIENT] Releasing stock for order ${orderId}...`);
      const response = await axios.post(
        `${this.baseURL}/api/stock/release`,
        { items, order_id: orderId, reason },
        { headers: this._buildHeaders(authToken), timeout: 10000 }
      );
      console.log(`[STOCK-CLIENT] ✅ Stock released for order ${orderId}`);
      return response.data;
    } catch (error) {
      console.error('[STOCK-CLIENT] ❌ releaseStock:', error.message, error.response?.status);
      if (error.code === 'ECONNREFUSED') {
        return { success: false, skipped: true };
      }
      // No lanzar — el release no debe bloquear la cancelación
      console.error('[STOCK-CLIENT] ⚠️ Failed to release stock, manual intervention needed');
      return { success: false, error: error.message };
    }
  }
}

module.exports = new StockClient();
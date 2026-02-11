const axios = require('axios');

class InventoryClient {
  constructor() {
    this.baseURL = process.env.INVENTORY_SERVICE_URL || 'http://localhost:3003';
  }

  async checkStock(items) {
    try {
      const response = await axios.post(`${this.baseURL}/api/inventory/check-stock`, {
        items
      }, {
        timeout: 5000
      });

      return response.data;
    } catch (error) {
      console.error('Error checking stock:', error.message);
      
      if (error.code === 'ECONNREFUSED') {
        console.warn('Inventory service not available, skipping stock check');
        return { 
          available: true, 
          warning: 'Stock check skipped - Inventory service unavailable' 
        };
      }

      throw error;
    }
  }

  async reserveStock(orderId, items) {
    try {
      const response = await axios.post(`${this.baseURL}/api/inventory/reserve`, {
        order_id: orderId,
        items
      }, {
        timeout: 5000
      });

      return response.data;
    } catch (error) {
      console.error('Error reserving stock:', error.message);
      
      if (error.code === 'ECONNREFUSED') {
        console.warn('Inventory service not available, skipping stock reservation');
        return { success: false, skipped: true };
      }

      throw error;
    }
  }

  async getProduct(productId) {
    try {
      const response = await axios.get(`${this.baseURL}/api/inventory/products/${productId}`, {
        timeout: 5000
      });

      return response.data;
    } catch (error) {
      if (error.response && error.response.status === 404) {
        return null;
      }

      if (error.code === 'ECONNREFUSED') {
        console.warn('Inventory service not available');
        return null;
      }

      throw error;
    }
  }
}

module.exports = new InventoryClient();

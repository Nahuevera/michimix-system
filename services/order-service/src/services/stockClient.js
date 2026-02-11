const axios = require('axios');

class StockClient {
  constructor() {
    this.baseURL = process.env.STOCK_SERVICE_URL || 'http://localhost:3009';
  }

  /**
   * Verificar disponibilidad de stock para m√∫ltiples productos
   */
  async checkAvailability(items, authToken) {
    try {
      console.log(`Ì¥ç Checking stock availability for ${items.length} items...`);
      
      const response = await axios.post(
        `${this.baseURL}/api/stock/check-availability`,
        { items },
        {
          headers: {
            'Authorization': authToken,
            'Content-Type': 'application/json'
          },
          timeout: 5000
        }
      );

      console.log('‚úÖ Stock check response:', response.data);
      return response.data;
      
    } catch (error) {
      console.error('‚ùå Error checking stock:', error.message);
      
      if (error.code === 'ECONNREFUSED') {
        console.warn('‚ö†Ô∏è Stock Service not available, skipping stock check');
        return {
          success: true,
          data: {
            all_available: true,
            items: items.map(item => ({
              ...item,
              available: true,
              warning: 'Stock check skipped - Service unavailable'
            }))
          }
        };
      }

      throw error;
    }
  }

  /**
   * Reservar stock para una orden
   */
  async reserveStock(orderId, items, authToken) {
    try {
      console.log(`Ì¥í Reserving stock for order ${orderId}...`);
      
      const response = await axios.post(
        `${this.baseURL}/api/stock/reserve`,
        {
          items,
          order_id: orderId
        },
        {
          headers: {
            'Authorization': authToken,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      console.log('‚úÖ Stock reserved successfully');
      return response.data;
      
    } catch (error) {
      console.error('‚ùå Error reserving stock:', error.message);
      
      if (error.code === 'ECONNREFUSED') {
        console.warn('‚ö†Ô∏è Stock Service not available, skipping stock reservation');
        return { success: false, skipped: true };
      }

      throw error;
    }
  }

  /**
   * Liberar stock de una orden cancelada/rechazada
   */
  async releaseStock(orderId, items, reason, authToken) {
    try {
      console.log(`Ì¥ì Releasing stock for order ${orderId}...`);
      
      const response = await axios.post(
        `${this.baseURL}/api/stock/release`,
        {
          items,
          order_id: orderId,
          reason
        },
        {
          headers: {
            'Authorization': authToken,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      console.log('‚úÖ Stock released successfully');
      return response.data;
      
    } catch (error) {
      console.error('‚ùå Error releasing stock:', error.message);
      
      if (error.code === 'ECONNREFUSED') {
        console.warn('‚ö†Ô∏è Stock Service not available, skipping stock release');
        return { success: false, skipped: true };
      }

      // No lanzar error, solo logear
      console.error('‚ö†Ô∏è Failed to release stock, manual intervention may be needed');
      return { success: false, error: error.message };
    }
  }
}

module.exports = new StockClient();

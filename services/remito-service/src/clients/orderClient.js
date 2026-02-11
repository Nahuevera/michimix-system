const axios = require('axios');

class OrderClient {
  constructor() {
    this.baseURL = process.env.ORDER_SERVICE_URL || 'http://localhost:3002';
    this.timeout = 10000; // 10 segundos
  }

  async getOrder(orderId, authToken) {
    try {
      console.log(`🔍 Obteniendo orden ${orderId} desde Order Service...`);

      const response = await axios.get(
        `${this.baseURL}/api/orders/${orderId}`,
        {
          headers: {
            'Authorization': authToken,
            'Content-Type': 'application/json'
          },
          timeout: this.timeout
        }
      );

      console.log(`✅ Orden obtenida exitosamente: ${response.data.order_number}`);
      
      return response.data;
    } catch (error) {
      console.error('❌ Error obteniendo orden:', error.message);
      
      if (error.response) {
        console.error('Status:', error.response.status);
        console.error('Data:', error.response.data);
      }

      throw error;
    }
  }

  async getOrderByNumber(orderNumber, authToken) {
    try {
      console.log(`🔍 Obteniendo orden por número: ${orderNumber}`);

      const response = await axios.get(
        `${this.baseURL}/api/orders/number/${orderNumber}`,
        {
          headers: {
            'Authorization': authToken,
            'Content-Type': 'application/json'
          },
          timeout: this.timeout
        }
      );

      console.log(`✅ Orden obtenida: ${response.data.id}`);
      
      return response.data;
    } catch (error) {
      console.error('❌ Error obteniendo orden por número:', error.message);
      throw error;
    }
  }
}

module.exports = new OrderClient();
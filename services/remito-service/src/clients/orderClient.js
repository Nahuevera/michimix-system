const axios = require('axios');

class OrderClient {
  constructor() {
    this.baseURL = process.env.ORDER_SERVICE_URL || 'http://localhost:3002';
    this.timeout = 10000;
  }

  /**
   * Construye los headers para llamadas service-to-service.
   * El gateway ya verificó el JWT y propagó los headers x-user-*.
   * El order-service confía en estos headers internos (no re-verifica el JWT).
   * authToken se pasa como fallback por si el servicio lo necesita.
   */
  _buildHeaders(req) {
    const headers = { 'Content-Type': 'application/json' };

    // Headers internos que el gateway inyecta tras verificar el JWT
    if (req?.headers?.['x-user-id'])    headers['x-user-id']    = req.headers['x-user-id'];
    if (req?.headers?.['x-user-email']) headers['x-user-email'] = req.headers['x-user-email'];
    if (req?.headers?.['x-user-role'])  headers['x-user-role']  = req.headers['x-user-role'];

    // Propagar el token original también, por si el order-service lo verifica
    if (req?.headers?.authorization)    headers['Authorization'] = req.headers.authorization;

    // Request ID para trazabilidad
    if (req?.headers?.['x-request-id']) headers['x-request-id'] = req.headers['x-request-id'];

    return headers;
  }

  async getOrder(orderId, authToken, req = null) {
    try {
      console.log(`🔍 Obteniendo orden ${orderId} desde Order Service...`);

      // Soporte para llamada legacy (authToken string) y nueva (req object)
      const headers = req
        ? this._buildHeaders(req)
        : { 'Content-Type': 'application/json', 'Authorization': authToken };

      const response = await axios.get(
        `${this.baseURL}/api/orders/${orderId}`,
        { headers, timeout: this.timeout }
      );

      console.log(`✅ Orden obtenida exitosamente: ${response.data.order_number || response.data.data?.order_number}`);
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

  async getOrderByNumber(orderNumber, authToken, req = null) {
    try {
      console.log(`🔍 Obteniendo orden por número: ${orderNumber}`);

      const headers = req
        ? this._buildHeaders(req)
        : { 'Content-Type': 'application/json', 'Authorization': authToken };

      const response = await axios.get(
        `${this.baseURL}/api/orders/number/${orderNumber}`,
        { headers, timeout: this.timeout }
      );

      console.log(`✅ Orden obtenida: ${response.data.id || response.data.data?.id}`);
      return response.data;
    } catch (error) {
      console.error('❌ Error obteniendo orden por número:', error.message);
      throw error;
    }
  }
}

module.exports = new OrderClient();
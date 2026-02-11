const axios = require('axios');

const NOTIFICATION_SERVICE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3010';

console.log('🔔 Notification Service URL:', NOTIFICATION_SERVICE_URL); // LOG DE DEBUG

class NotificationClient {
  async sendToRole(role, type, title, message, data = {}, link = null) {
    try {
      // ✅ Validar que la URL existe
      if (!NOTIFICATION_SERVICE_URL) {
        throw new Error('NOTIFICATION_SERVICE_URL is not defined');
      }

      await axios.post(`${NOTIFICATION_SERVICE_URL}/api/notifications`, {
        role,
        type,
        title,
        message,
        data,
        link
      }, {
        timeout: 3000
      });
      
      console.log(`📨 Notification sent to role ${role}`);
    } catch (error) {
      console.error('⚠️ Error sending notification:', error.message);
    }
  }

  /**
   * Enviar notificación a todos los usuarios de un rol
   */
 async sendToRole(role, type, title, message, data = {}, link = null) {
    try {
      // ✅ No enviar Authorization header (comunicación interna)
      await axios.post(`${NOTIFICATION_SERVICE_URL}/api/notifications`, {
        role,
        type,
        title,
        message,
        data,
        link
      }, {
        timeout: 3000
      });
      
      console.log(`📨 Notification sent to role ${role}`);
    } catch (error) {
      console.error('⚠️ Error sending notification:', error.message);
    }
  }

  /**
   * Notificación de orden aprobada → Factory
   */
  async notifyOrderApproved(order, authToken) {
    return this.sendToRole('FACTORY', {
      type: 'ORDER_APPROVED',
      title: '✅ Nueva Orden Aprobada',
      message: `Orden ${order.order_number} de ${order.customer_name} fue aprobada. Total: $${parseFloat(order.total).toLocaleString('es-AR')}`,
      data: {
        order_id: order.id,
        order_number: order.order_number,
        customer_name: order.customer_name,
        total: order.total
      },
      link: `/factory/production`
    }, authToken);
  }

  /**
   * Notificación de orden rechazada → Vendedor
   */
  async notifyOrderRejected(order, reason, authToken) {
    return this.sendToUser(order.seller_id, {
      type: 'ORDER_REJECTED',
      title: '❌ Orden Rechazada',
      message: `Tu orden ${order.order_number} fue rechazada. Motivo: ${reason}`,
      data: {
        order_id: order.id,
        order_number: order.order_number,
        reason
      },
      link: `/seller/orders/${order.id}`
    }, authToken);
  }

  /**
   * Notificación de producción completada → Admin
   */
  async notifyProductionCompleted(production, authToken) {
    return this.sendToRole('ADMIN', {
      type: 'PRODUCTION_COMPLETED',
      title: '✅ Producción Completada',
      message: `Orden ${production.order_number} completada y lista para envío`,
      data: {
        production_id: production.id,
        order_number: production.order_number
      },
      link: `/admin/production/${production.id}`
    }, authToken);
  }

  /**
   * Notificación de stock bajo → Admin
   */
  async notifyLowStock(product, authToken) {
    return this.sendToRole('ADMIN', {
      type: 'LOW_STOCK',
      title: '⚠️ Stock Bajo',
      message: `${product.name} tiene stock bajo (${product.stock} unidades). Mínimo: ${product.min_stock}`,
      data: {
        product_id: product.id,
        product_name: product.name,
        current_stock: product.stock,
        min_stock: product.min_stock
      },
      link: `/admin/products`
    }, authToken);
  }
}

module.exports = new NotificationClient();
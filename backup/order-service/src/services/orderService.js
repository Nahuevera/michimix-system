const Order = require('../models/Order');
const Customer = require('../models/Customer');
const { generateOrderNumber } = require('../utils/orderNumber');
const inventoryClient = require('./inventoryClient');
const eventPublisher = require('./eventPublisher');

class OrderService {
  async createOrder({ customerId, sellerId, items, notes }) {
    const customer = await Customer.findById(customerId);
    if (!customer) {
      throw new Error('CUSTOMER_NOT_FOUND');
    }

    if (!items || items.length === 0) {
      throw new Error('NO_ITEMS');
    }

    const stockCheck = await inventoryClient.checkStock(
      items.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity
      }))
    );

    if (stockCheck && !stockCheck.available && !stockCheck.warning) {
      throw new Error('INSUFFICIENT_STOCK');
    }

    const subtotal = items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price);
    }, 0);

    const tax = subtotal * 0.00;
    const shipping = 0;
    const total = subtotal + tax + shipping;

    const orderNumber = generateOrderNumber();

    const order = await Order.create({
      orderNumber,
      customerId,
      sellerId,
      items: items.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        subtotal: item.quantity * item.unit_price
      })),
      subtotal,
      tax,
      shipping,
      total
    });

    await inventoryClient.reserveStock(order.id, items);
    await eventPublisher.orderCreated(order);

    return order;
  }

  async getOrderById(id, userId, userRole) {
    const order = await Order.findById(id);

    if (!order) {
      throw new Error('ORDER_NOT_FOUND');
    }

    if (userRole !== 'ADMIN' && order.seller_id !== userId) {
      throw new Error('FORBIDDEN');
    }

    return order;
  }

  async listOrders(filters, userId, userRole) {
    if (userRole !== 'ADMIN' && userRole !== 'FACTORY') {
      filters.sellerId = userId;
    }

    return Order.list(filters);
  }

  async approveOrder(orderId, userId, notes) {
    const order = await Order.findById(orderId);

    if (!order) {
      throw new Error('ORDER_NOT_FOUND');
    }

    if (order.status !== 'PENDIENTE') {
      throw new Error('INVALID_STATUS_TRANSITION');
    }

    const updatedOrder = await Order.updateStatus(orderId, 'APROBADO', userId, notes);
    await eventPublisher.orderApproved(updatedOrder, userId);

    return updatedOrder;
  }

  async rejectOrder(orderId, userId, reason) {
    const order = await Order.findById(orderId);

    if (!order) {
      throw new Error('ORDER_NOT_FOUND');
    }

    if (order.status !== 'PENDIENTE') {
      throw new Error('INVALID_STATUS_TRANSITION');
    }

    if (!reason) {
      throw new Error('REJECTION_REASON_REQUIRED');
    }

    const updatedOrder = await Order.updateStatus(orderId, 'RECHAZADO', userId, reason);
    await eventPublisher.orderRejected(updatedOrder, reason);

    return updatedOrder;
  }

  async updateOrderStatus(orderId, newStatus, userId, notes) {
    const order = await Order.findById(orderId);

    if (!order) {
      throw new Error('ORDER_NOT_FOUND');
    }

    const validTransitions = {
      'PENDIENTE': ['APROBADO', 'RECHAZADO', 'CANCELADO'],
      'APROBADO': ['PRODUCCION', 'CANCELADO'],
      'RECHAZADO': ['PENDIENTE'],
      'PRODUCCION': ['LISTA'],
      'LISTA': ['ENVIADO'],
      'ENVIADO': ['ENTREGADO']
    };

    if (!validTransitions[order.status] || !validTransitions[order.status].includes(newStatus)) {
      throw new Error('INVALID_STATUS_TRANSITION');
    }

    const oldStatus = order.status;
    const updatedOrder = await Order.updateStatus(orderId, newStatus, userId, notes);
    await eventPublisher.orderStatusChanged(updatedOrder, oldStatus, newStatus);

    return updatedOrder;
  }

  async updateOrder(orderId, data, userId, userRole) {
    const order = await Order.findById(orderId);

    if (!order) {
      throw new Error('ORDER_NOT_FOUND');
    }

    if (userRole !== 'ADMIN' && order.seller_id !== userId) {
      throw new Error('FORBIDDEN');
    }

    const subtotal = data.items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price);
    }, 0);

    const tax = subtotal * 0.00;
    const shipping = 0;
    const total = subtotal + tax + shipping;

    return Order.update(orderId, {
      customerId: data.customer_id,
      items: data.items,
      subtotal,
      tax,
      shipping,
      total
    });
  }

  async cancelOrder(orderId, userId, userRole, reason) {
    const order = await Order.findById(orderId);

    if (!order) {
      throw new Error('ORDER_NOT_FOUND');
    }

    if (userRole !== 'ADMIN' && order.seller_id !== userId) {
      throw new Error('FORBIDDEN');
    }

    if (['PRODUCCION', 'LISTA', 'ENVIADO', 'ENTREGADO'].includes(order.status)) {
      throw new Error('CANNOT_CANCEL_ORDER');
    }

    return Order.cancel(orderId, userId, reason);
  }

  async getStats(userId, userRole) {
    if (userRole === 'ADMIN' || userRole === 'FACTORY') {
      return Order.getStats();
    }

    return Order.getStats(userId);
  }
}

module.exports = new OrderService();

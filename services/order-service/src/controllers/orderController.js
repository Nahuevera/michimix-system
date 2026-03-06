const Order = require('../models/Order');
const Customer = require('../models/Customer');
const stockClient = require('../services/stockClient');
const notificationClient = require('../services/notificationClient');
const { handleError } = require('@michimix/middlewares');

function buildInternalHeaders(req) {
  const headers = { 'Content-Type': 'application/json' };
  if (req.headers['authorization'])  headers['Authorization']  = req.headers['authorization'];
  if (req.headers['x-user-id'])      headers['x-user-id']      = req.headers['x-user-id'];
  if (req.headers['x-user-email'])   headers['x-user-email']   = req.headers['x-user-email'];
  if (req.headers['x-user-role'])    headers['x-user-role']    = req.headers['x-user-role'];
  if (req.headers['x-request-id'])   headers['x-request-id']   = req.headers['x-request-id'];
  return headers;
}

class OrderController {
  async create(req, res) {
    try {
      const {
        customer_id, items, subtotal, tax, shipping, total,
        customer, notes, shipping_address, discount,
        include_tax, discount_type, discount_value,
        payment_method,
      } = req.body;

      const seller_id = req.user.id;
      const authToken = req.headers.authorization;

      if (!items || items.length === 0) {
        return res.status(400).json({ error: 'La orden debe tener al menos un item' });
      }
      if (!subtotal || !total) {
        return res.status(400).json({ error: 'Subtotal y total son requeridos' });
      }
      if (!payment_method || !Order.VALID_PAYMENT_METHODS.includes(payment_method)) {
        return res.status(400).json({
          error: `payment_method debe ser uno de: ${Order.VALID_PAYMENT_METHODS.join(', ')}`
        });
      }

      let finalCustomerId = customer_id;

      if (!customer_id && customer) {
        const existingCustomer = await Customer.findByEmailOrPhone(customer.email, customer.phone);
        finalCustomerId = existingCustomer
          ? existingCustomer.id
          : (await Customer.create(customer)).id;
      }

      if (!finalCustomerId) {
        return res.status(400).json({ error: 'Se requiere customer_id o datos del cliente' });
      }

      // ── Enriquecer items con bolsa_caramelo ──────────────────
      const enrichedItems = items.map(item => ({
        ...item,
        bolsa_caramelo: item.bolsa_caramelo !== undefined ? item.bolsa_caramelo : null,
      }));

      const stockItems = enrichedItems.map(item => ({ product_id: item.product_id, quantity: item.quantity }));

      try {
        const stockCheck = await stockClient.checkAvailability(stockItems, authToken);
        if (stockCheck.success && !stockCheck.data.all_available) {
          const unavailableItems = stockCheck.data.items
            .filter(item => !item.available)
            .map(item => ({
              product_id:   item.product_id,
              product_name: item.product_name,
              requested:    item.requested,
              available:    item.available_stock,
              error:        item.error,
            }));
          return res.status(400).json({ error: 'Stock insuficiente', details: unavailableItems });
        }
      } catch (stockError) {
        console.warn('[WARN] OrderController.create: stock-service no disponible:', stockError.message);
      }

      const order = await Order.create({
        customer_id:    finalCustomerId,
        seller_id,
        items:          enrichedItems,          // ← con bolsa_caramelo por ítem
        subtotal:       parseFloat(subtotal),
        tax:            tax      ? parseFloat(tax)      : 0,
        shipping:       shipping ? parseFloat(shipping) : 0,
        discount:       discount ? parseFloat(discount) : 0,
        total:          parseFloat(total),
        notes:          notes            || null,
        shipping_address: shipping_address || null,
        include_tax:    include_tax !== undefined ? include_tax : true,
        discount_type:  discount_type  || null,
        discount_value: discount_value ? parseFloat(discount_value) : 0,
        payment_method,
      });

      try {
        await stockClient.reserveStock(order.id, stockItems, authToken);
      } catch (reserveError) {
        console.warn('[WARN] OrderController.create: error reservando stock:', reserveError.message);
      }

      res.status(201).json({ message: 'Orden creada exitosamente', order });
    } catch (error) {
      return handleError(res, error, 'OrderController.create');
    }
  }

  async list(req, res) {
    try {
      const { page = 1, limit = 10, status, customer_id } = req.query;
      const user = req.user;

      const filters = {};
      if (user.role === 'SELLER') filters.seller_id = user.id;
      if (status)      filters.status      = status;
      if (customer_id) filters.customer_id = customer_id;

      const result = await Order.list({ page: parseInt(page), limit: parseInt(limit), ...filters });

      res.json(result);
    } catch (error) {
      return handleError(res, error, 'OrderController.list');
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;
      const user = req.user;

      const order = await Order.findById(id);

      if (!order) return res.status(404).json({ error: 'Orden no encontrada' });
      if (user.role === 'SELLER' && order.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para ver esta orden' });
      }

      res.json(order);
    } catch (error) {
      return handleError(res, error, 'OrderController.getById');
    }
  }

  async getByOrderNumber(req, res) {
    try {
      const { orderNumber } = req.params;
      const user = req.user;

      const order = await Order.findByOrderNumber(orderNumber);

      if (!order) return res.status(404).json({ error: 'Orden no encontrada' });
      if (user.role === 'SELLER' && order.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para ver esta orden' });
      }

      res.json(order);
    } catch (error) {
      return handleError(res, error, 'OrderController.getByOrderNumber');
    }
  }

  async updateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      const user = req.user;
      const authToken = req.headers.authorization;

      if (user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Solo administradores pueden cambiar el estado' });
      }

      const validStatuses = ['PENDIENTE', 'APROBADO', 'RECHAZADO', 'PRODUCCION', 'LISTA', 'ENVIADO', 'ENTREGADO', 'CANCELADO'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Estado inválido' });
      }

      const order = await Order.findById(id);
      if (!order) return res.status(404).json({ error: 'Orden no encontrada' });

      if (status === 'RECHAZADO' && order.status !== 'RECHAZADO') {
        try {
          const stockItems = order.items.map(item => ({ product_id: item.product_id, quantity: item.quantity }));
          await stockClient.releaseStock(order.id, stockItems, `Orden rechazada: ${notes || 'Sin motivo'}`, authToken);
        } catch (releaseError) {
          console.warn('[WARN] OrderController.updateStatus: error liberando stock:', releaseError.message);
        }
      }

      const updatedOrder = await Order.updateStatus(id, status, user.id, notes);

      if (status === 'APROBADO' && order.status !== 'APROBADO') {
        try {
          const axios = require('axios');
          const factoryServiceURL = process.env.FACTORY_SERVICE_URL || 'http://localhost:3004';
          const internalHeaders = buildInternalHeaders(req);

          console.log(`[INFO] Creando orden de producción para orden ${order.id}...`);

          const createResponse = await axios.post(
            `${factoryServiceURL}/api/production-orders`,
            { order_id: order.id, priority: 'NORMAL', notes: notes || null },
            { headers: internalHeaders, timeout: 10000 }
          );

          const productionId = createResponse.data?.id;
          if (!productionId) throw new Error('No se recibió el ID de producción');

          console.log(`[INFO] Orden de producción creada: ${productionId}`);

          try {
            await notificationClient.sendToRole(
              'FACTORY', 'ORDER_APPROVED',
              '✅ Nueva Orden Lista para Producción',
              `Orden ${order.order_number} de ${order.customer_name} fue aprobada. Total: $${parseFloat(order.total).toLocaleString('es-AR')}`,
              { order_id: order.id, production_id: productionId, order_number: order.order_number, customer_name: order.customer_name, total: order.total },
              '/factory'
            );
          } catch (notifError) {
            console.warn('[WARN] OrderController.updateStatus: error enviando notificación:', notifError.message);
          }
        } catch (factoryError) {
          console.warn('[WARN] OrderController.updateStatus: error creando producción:', factoryError.message);
          if (factoryError.response) {
            console.warn('  Status:', factoryError.response.status);
            console.warn('  Data:', JSON.stringify(factoryError.response.data));
          }
        }
      }

      res.json({ message: 'Estado actualizado exitosamente', order: updatedOrder });
    } catch (error) {
      return handleError(res, error, 'OrderController.updateStatus');
    }
  }

  async cancel(req, res) {
    try {
      const { id } = req.params;
      const user = req.user;
      const authToken = req.headers.authorization;

      const order = await Order.findById(id);

      if (!order) return res.status(404).json({ error: 'Orden no encontrada' });
      if (user.role === 'SELLER' && order.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para cancelar esta orden' });
      }

      const nonCancellableStatuses = ['PRODUCCION', 'LISTA', 'ENVIADO', 'ENTREGADO'];
      if (nonCancellableStatuses.includes(order.status)) {
        return res.status(400).json({ error: `No se puede cancelar una orden en estado ${order.status}` });
      }

      try {
        const stockItems = order.items.map(item => ({ product_id: item.product_id, quantity: item.quantity }));
        await stockClient.releaseStock(order.id, stockItems, `Orden cancelada por ${user.role}`, authToken);
      } catch (releaseError) {
        console.warn('[WARN] OrderController.cancel: error liberando stock:', releaseError.message);
      }

      const cancelledOrder = await Order.delete(id);

      res.json({ message: 'Orden cancelada exitosamente', order: cancelledOrder });
    } catch (error) {
      return handleError(res, error, 'OrderController.cancel');
    }
  }

  async getStats(req, res) {
    try {
      const { start_date, end_date } = req.query;
      const user = req.user;

      const filters = {};
      if (user.role === 'SELLER') filters.seller_id = user.id;
      if (start_date) filters.start_date = start_date;
      if (end_date)   filters.end_date   = end_date;

      const stats = await Order.getStats(filters);

      res.json(stats);
    } catch (error) {
      return handleError(res, error, 'OrderController.getStats');
    }
  }
}

module.exports = new OrderController();
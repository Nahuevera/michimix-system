const Order = require('../models/Order');
const Customer = require('../models/Customer');

class OrderController {
  // Crear nueva orden
  async create(req, res) {
    try {
      const { customer_id, items, subtotal, tax, shipping, total, customer } = req.body;
      const seller_id = req.user.id;

      // Validaciones
      if (!items || items.length === 0) {
        return res.status(400).json({ error: 'La orden debe tener al menos un item' });
      }

      let finalCustomerId = customer_id;

      // Si no existe customer_id, crear cliente nuevo
      if (!customer_id && customer) {
        const existingCustomer = await Customer.findByEmailOrPhone(
          customer.email, 
          customer.phone
        );

        if (existingCustomer) {
          finalCustomerId = existingCustomer.id;
        } else {
          const newCustomer = await Customer.create(customer);
          finalCustomerId = newCustomer.id;
        }
      }

      if (!finalCustomerId) {
        return res.status(400).json({ error: 'Se requiere customer_id o datos del cliente' });
      }

      // Crear orden
      const order = await Order.create({
        customer_id: finalCustomerId,
        seller_id,
        items,
        subtotal,
        tax: tax || 0,
        shipping: shipping || 0,
        total
      });

      res.status(201).json({
        message: 'Orden creada exitosamente',
        order
      });
    } catch (error) {
      console.error('Error creating order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Listar órdenes
  async list(req, res) {
    try {
      const { page = 1, limit = 10, status, customer_id } = req.query;
      const user = req.user;

      const filters = {};
      
      // Los vendedores solo ven sus propias órdenes
      if (user.role === 'SELLER') {
        filters.seller_id = user.id;
      }

      if (status) filters.status = status;
      if (customer_id) filters.customer_id = customer_id;

      const result = await Order.list({
        page: parseInt(page),
        limit: parseInt(limit),
        ...filters
      });

      res.json(result);
    } catch (error) {
      console.error('Error listing orders:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Obtener orden por ID
  async getById(req, res) {
    try {
      const { id } = req.params;
      const user = req.user;

      const order = await Order.findById(id);

      if (!order) {
        return res.status(404).json({ error: 'Orden no encontrada' });
      }

      // Verificar permisos
      if (user.role === 'SELLER' && order.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para ver esta orden' });
      }

      res.json(order);
    } catch (error) {
      console.error('Error getting order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Obtener orden por número
  async getByOrderNumber(req, res) {
    try {
      const { orderNumber } = req.params;
      const user = req.user;

      const order = await Order.findByOrderNumber(orderNumber);

      if (!order) {
        return res.status(404).json({ error: 'Orden no encontrada' });
      }

      // Verificar permisos
      if (user.role === 'SELLER' && order.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para ver esta orden' });
      }

      res.json(order);
    } catch (error) {
      console.error('Error getting order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Actualizar estado de orden (solo ADMIN)
  async updateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      const user = req.user;

      if (user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Solo administradores pueden cambiar el estado' });
      }

      const validStatuses = [
        'PENDIENTE', 'APROBADO', 'RECHAZADO', 'PRODUCCION', 
        'LISTA', 'ENVIADO', 'ENTREGADO', 'CANCELADO'
      ];

      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Estado inválido' });
      }

      const order = await Order.updateStatus(id, status, user.id, notes);

      res.json({
        message: 'Estado actualizado exitosamente',
        order
      });
    } catch (error) {
      console.error('Error updating status:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Cancelar orden
  async cancel(req, res) {
    try {
      const { id } = req.params;
      const user = req.user;

      const order = await Order.findById(id);

      if (!order) {
        return res.status(404).json({ error: 'Orden no encontrada' });
      }

      // Solo el vendedor o admin pueden cancelar
      if (user.role === 'SELLER' && order.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para cancelar esta orden' });
      }

      // No se puede cancelar si ya está en producción o posterior
      const nonCancellableStatuses = ['PRODUCCION', 'LISTA', 'ENVIADO', 'ENTREGADO'];
      if (nonCancellableStatuses.includes(order.status)) {
        return res.status(400).json({ 
          error: 'No se puede cancelar una orden en estado ' + order.status 
        });
      }

      const cancelledOrder = await Order.delete(id);

      res.json({
        message: 'Orden cancelada exitosamente',
        order: cancelledOrder
      });
    } catch (error) {
      console.error('Error cancelling order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Estadísticas de órdenes
  async getStats(req, res) {
    try {
      const { start_date, end_date } = req.query;
      const user = req.user;

      const filters = {};

      // Los vendedores solo ven sus propias estadísticas
      if (user.role === 'SELLER') {
        filters.seller_id = user.id;
      }

      if (start_date) filters.start_date = start_date;
      if (end_date) filters.end_date = end_date;

      const stats = await Order.getStats(filters);

      res.json(stats);
    } catch (error) {
      console.error('Error getting stats:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new OrderController();

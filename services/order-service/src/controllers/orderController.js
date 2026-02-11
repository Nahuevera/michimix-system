const Order = require('../models/Order');
const Customer = require('../models/Customer');
const stockClient = require('../services/stockClient');
const notificationClient = require('../services/notificationClient');

class OrderController {
  async create(req, res) {
    try {
      const { 
        customer_id, 
        items, 
        subtotal, 
        tax, 
        shipping, 
        total, 
        customer,
        notes,
        shipping_address,
        discount,
        include_tax,
        discount_type,
        discount_value
      } = req.body;
      
      const seller_id = req.user.id;
      const authToken = req.headers.authorization;

      // Validaciones
      if (!items || items.length === 0) {
        return res.status(400).json({ error: 'La orden debe tener al menos un item' });
      }

      if (!subtotal || !total) {
        return res.status(400).json({ error: 'Subtotal y total son requeridos' });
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

      // Verificar disponibilidad de stock
      console.log('🔍 Verificando disponibilidad de stock...');
      
      const stockItems = items.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity
      }));

      try {
        const stockCheck = await stockClient.checkAvailability(stockItems, authToken);

        if (stockCheck.success && !stockCheck.data.all_available) {
          const unavailableItems = stockCheck.data.items
            .filter(item => !item.available)
            .map(item => ({
              product_id: item.product_id,
              product_name: item.product_name,
              requested: item.requested,
              available: item.available_stock,
              error: item.error
            }));

          return res.status(400).json({
            error: 'Stock insuficiente',
            details: unavailableItems
          });
        }

        console.log('✅ Stock disponible para todos los productos');
        
      } catch (stockError) {
        console.warn('⚠️ Error verificando stock:', stockError.message);
      }

      // Crear orden
      const order = await Order.create({
        customer_id: finalCustomerId,
        seller_id,
        items,
        subtotal: parseFloat(subtotal),
        tax: tax ? parseFloat(tax) : 0,
        shipping: shipping ? parseFloat(shipping) : 0,
        discount: discount ? parseFloat(discount) : 0,
        total: parseFloat(total),
        notes: notes || null,
        shipping_address: shipping_address || null,
        include_tax: include_tax !== undefined ? include_tax : true,
        discount_type: discount_type || null,
        discount_value: discount_value ? parseFloat(discount_value) : 0
      });

      // Reservar stock
      try {
        console.log(`🔒 Reservando stock para orden ${order.order_number}...`);
        await stockClient.reserveStock(order.id, stockItems, authToken);
        console.log(`✅ Stock reservado para orden ${order.order_number}`);
      } catch (reserveError) {
        console.error(`⚠️ Error reservando stock:`, reserveError.message);
      }

      res.status(201).json({
        message: 'Orden creada exitosamente',
        order
      });
    } catch (error) {
      console.error('Error creating order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async list(req, res) {
    try {
      const { page = 1, limit = 10, status, customer_id } = req.query;
      const user = req.user;

      const filters = {};
      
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

  async getById(req, res) {
    try {
      const { id } = req.params;
      const user = req.user;

      const order = await Order.findById(id);

      if (!order) {
        return res.status(404).json({ error: 'Orden no encontrada' });
      }

      if (user.role === 'SELLER' && order.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para ver esta orden' });
      }

      res.json(order);
    } catch (error) {
      console.error('Error getting order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async getByOrderNumber(req, res) {
    try {
      const { orderNumber } = req.params;
      const user = req.user;

      const order = await Order.findByOrderNumber(orderNumber);

      if (!order) {
        return res.status(404).json({ error: 'Orden no encontrada' });
      }

      if (user.role === 'SELLER' && order.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para ver esta orden' });
      }

      res.json(order);
    } catch (error) {
      console.error('Error getting order:', error);
      res.status(500).json({ error: error.message });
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

      const validStatuses = [
        'PENDIENTE', 'APROBADO', 'RECHAZADO', 'PRODUCCION', 
        'LISTA', 'ENVIADO', 'ENTREGADO', 'CANCELADO'
      ];

      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Estado inválido' });
      }

      const order = await Order.findById(id);
      if (!order) {
        return res.status(404).json({ error: 'Orden no encontrada' });
      }

      // 🔥 Liberar stock si se rechaza (ANTES de actualizar)
      if (status === 'RECHAZADO' && order.status !== 'RECHAZADO') {
        try {
          console.log(`🔓 Liberando stock de orden rechazada ${order.order_number}...`);
          const stockItems = order.items.map(item => ({
            product_id: item.product_id,
            quantity: item.quantity
          }));
          await stockClient.releaseStock(
            order.id,
            stockItems,
            `Orden rechazada: ${notes || 'Sin motivo especificado'}`,
            authToken
          );
        } catch (releaseError) {
          console.error('⚠️ Error liberando stock:', releaseError.message);
        }
      }

      // ✅ PRIMERO: Actualizar el estado de la orden
      const updatedOrder = await Order.updateStatus(id, status, user.id, notes);

      // 🔥 DESPUÉS: Crear orden de producción Y AUTO-INICIARLA
// 🔥 DESPUÉS: Crear orden de producción SIN auto-iniciar
if (status === 'APROBADO' && order.status !== 'APROBADO') {
  try {
    console.log(`📦 Creando orden de producción para ${order.order_number}...`);
    
    const axios = require('axios');
    const factoryServiceURL = process.env.FACTORY_SERVICE_URL || 'http://localhost:3004';
    
    // ✅ SOLO crear producción (NO iniciar)
    const createResponse = await axios.post(
      `${factoryServiceURL}/api/production-orders`,
      {
        order_id: order.id,
        priority: 'NORMAL',
        notes: notes || null
      },
      {
        headers: {
          'Authorization': authToken,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );
    
    const production = createResponse.data;
    const productionId = production?.id;
    
    if (!productionId) {
      console.error('❌ Production ID not returned:', production);
      throw new Error('No se recibió el ID de producción');
    }
    
    console.log(`✅ Orden de producción creada: ${productionId} (estado: PENDING)`);
    
    // ❌ ELIMINAR ESTA PARTE - NO AUTO-INICIAR
    // await axios.patch(`${factoryServiceURL}/api/production-orders/${productionId}/start`, ...);
    
    // ✅ Notificar a Factory que hay nueva orden PENDIENTE
    try {
      await notificationClient.sendToRole(
        'FACTORY',
        'ORDER_APPROVED',
        '✅ Nueva Orden Lista para Producción',
        `Orden ${order.order_number} de ${order.customer_name} fue aprobada. Total: $${parseFloat(order.total).toLocaleString('es-AR')}`,
        {
          order_id: order.id,
          production_id: productionId,
          order_number: order.order_number,
          customer_name: order.customer_name,
          total: order.total
        },
        '/factory'
      );
      console.log(`📨 Notificación enviada a FACTORY`);
    } catch (notifError) {
      console.error('⚠️ Error enviando notificación:', notifError.message);
    }
    
  } catch (factoryError) {
    console.error('⚠️ Error creando producción:', factoryError.message);
    if (factoryError.response) {
      console.error('⚠️ Response status:', factoryError.response.status);
      console.error('⚠️ Response data:', factoryError.response.data);
    }
  }
}

      res.json({
        message: 'Estado actualizado exitosamente',
        order: updatedOrder
      });
    } catch (error) {
      console.error('Error updating status:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async cancel(req, res) {
    try {
      const { id } = req.params;
      const user = req.user;
      const authToken = req.headers.authorization;

      const order = await Order.findById(id);

      if (!order) {
        return res.status(404).json({ error: 'Orden no encontrada' });
      }

      if (user.role === 'SELLER' && order.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para cancelar esta orden' });
      }

      const nonCancellableStatuses = ['PRODUCCION', 'LISTA', 'ENVIADO', 'ENTREGADO'];
      if (nonCancellableStatuses.includes(order.status)) {
        return res.status(400).json({ 
          error: 'No se puede cancelar una orden en estado ' + order.status 
        });
      }

      // Liberar stock al cancelar
      try {
        console.log(`🔓 Liberando stock de orden cancelada ${order.order_number}...`);
        
        const stockItems = order.items.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity
        }));

        await stockClient.releaseStock(
          order.id,
          stockItems,
          `Orden cancelada por ${user.role}`,
          authToken
        );
        
      } catch (releaseError) {
        console.error('⚠️ Error liberando stock:', releaseError.message);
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

  async getStats(req, res) {
    try {
      const { start_date, end_date } = req.query;
      const user = req.user;

      const filters = {};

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
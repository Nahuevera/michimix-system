const ProductionOrder = require('../models/ProductionOrder');

class ProductionOrderController {
  // Crear orden de producción
  async create(req, res) {
    try {
      const { order_id, priority, notes } = req.body;

      if (!order_id) {
        return res.status(400).json({ error: 'order_id es requerido' });
      }

      console.log('📦 Creating production order:', { order_id, priority });

      // ✅ CORREGIDO: Usar ProductionOrder en lugar de Production
      const production = await ProductionOrder.create({
        order_id,
        priority: priority || 'NORMAL',
        notes
      });

      console.log('✅ Production order created:', production.id);
      
      // ✅ Respuesta normalizada - enviar directamente el objeto
      res.status(201).json(production);
    } catch (error) {
      console.error('❌ Error creating production order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Listar órdenes de producción
  async list(req, res) {
    try {
      const { page = 1, limit = 10, status, priority, assigned_to } = req.query;
      const user = req.user;

      const filters = {};

      // Si es FACTORY, puede ver todas
      // Si no, solo las asignadas
      if (user.role !== 'FACTORY' && user.role !== 'ADMIN') {
        filters.assigned_to = user.id;
      }

      if (status) filters.status = status;
      if (priority) filters.priority = priority;
      if (assigned_to) filters.assigned_to = assigned_to;

      const result = await ProductionOrder.list({
        page: parseInt(page),
        limit: parseInt(limit),
        ...filters
      });

      res.json(result);
    } catch (error) {
      console.error('Error listing production orders:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Obtener orden de producción por ID
  async getById(req, res) {
    try {
      const { id } = req.params;

      const productionOrder = await ProductionOrder.findById(id);

      if (!productionOrder) {
        return res.status(404).json({ error: 'Orden de producción no encontrada' });
      }

      res.json(productionOrder);
    } catch (error) {
      console.error('Error getting production order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Iniciar producción
  async start(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      console.log('▶️ Starting production:', { id, userId });

      const productionOrder = await ProductionOrder.start(id, userId);

      console.log('✅ Production started:', productionOrder.id);

      res.json(productionOrder);
    } catch (error) {
      console.error('❌ Error starting production:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Completar producción
  async complete(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      console.log('✔️ Completing production:', { id, userId });

      const productionOrder = await ProductionOrder.complete(id, userId);

      console.log('✅ Production completed:', productionOrder.id);

      res.json(productionOrder);
    } catch (error) {
      console.error('❌ Error completing production:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Actualizar progreso de item
  async updateItem(req, res) {
    try {
      const { itemId } = req.params;
      const { produced_quantity } = req.body;
      const userId = req.user.id;

      if (produced_quantity === undefined) {
        return res.status(400).json({ error: 'produced_quantity es requerido' });
      }

      const item = await ProductionOrder.updateItem(itemId, produced_quantity, userId);

      res.json({
        message: 'Item actualizado exitosamente',
        item
      });
    } catch (error) {
      console.error('Error updating item:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Cancelar orden de producción
  async cancel(req, res) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const userId = req.user.id;

      if (!reason) {
        return res.status(400).json({ error: 'reason es requerido' });
      }

      const productionOrder = await ProductionOrder.cancel(id, userId, reason);

      res.json({
        message: 'Orden de producción cancelada',
        productionOrder
      });
    } catch (error) {
      console.error('Error cancelling production order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Obtener logs de producción
  async getLogs(req, res) {
    try {
      const { id } = req.params;

      const logs = await ProductionOrder.getLogs(id);

      res.json(logs);
    } catch (error) {
      console.error('Error getting logs:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Estadísticas de producción
  async getStats(req, res) {
    try {
      const { assigned_to, start_date, end_date } = req.query;
      const user = req.user;

      const filters = {};

      // Si no es FACTORY o ADMIN, solo ve sus propias estadísticas
      if (user.role !== 'FACTORY' && user.role !== 'ADMIN') {
        filters.assigned_to = user.id;
      } else if (assigned_to) {
        filters.assigned_to = assigned_to;
      }

      if (start_date) filters.start_date = start_date;
      if (end_date) filters.end_date = end_date;

      const stats = await ProductionOrder.getStats(filters);

      res.json(stats);
    } catch (error) {
      console.error('Error getting stats:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new ProductionOrderController();
const ProductionOrder = require('../models/ProductionOrder');
const { handleError } = require('@michimix/middlewares');

class ProductionOrderController {
  async create(req, res) {
    try {
      const { order_id, priority, notes } = req.body;

      if (!order_id) {
        return res.status(400).json({ error: 'order_id es requerido' });
      }

      const production = await ProductionOrder.create({ order_id, priority: priority || 'NORMAL', notes });

      res.status(201).json(production);
    } catch (error) {
      return handleError(res, error, 'ProductionOrderController.create');
    }
  }

  async list(req, res) {
    try {
      const { page = 1, limit = 10, status, priority, assigned_to } = req.query;
      const user = req.user;

      const filters = {};
      if (user.role !== 'FACTORY' && user.role !== 'ADMIN') filters.assigned_to = user.id;
      if (status)      filters.status      = status;
      if (priority)    filters.priority    = priority;
      if (assigned_to) filters.assigned_to = assigned_to;

      const result = await ProductionOrder.list({ page: parseInt(page), limit: parseInt(limit), ...filters });

      res.json(result);
    } catch (error) {
      return handleError(res, error, 'ProductionOrderController.list');
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;

      const productionOrder = await ProductionOrder.findById(id);

      if (!productionOrder) {
        return res.status(404).json({ error: 'Orden de producción no encontrada' });
      }

      res.json(productionOrder);
    } catch (error) {
      return handleError(res, error, 'ProductionOrderController.getById');
    }
  }

  async start(req, res) {
    try {
      const { id } = req.params;
      const productionOrder = await ProductionOrder.start(id, req.user.id);
      res.json(productionOrder);
    } catch (error) {
      return handleError(res, error, 'ProductionOrderController.start');
    }
  }

  async complete(req, res) {
    try {
      const { id } = req.params;
      const productionOrder = await ProductionOrder.complete(id, req.user.id);
      res.json(productionOrder);
    } catch (error) {
      return handleError(res, error, 'ProductionOrderController.complete');
    }
  }

  async updateItem(req, res) {
    try {
      const { itemId } = req.params;
      const { produced_quantity } = req.body;

      if (produced_quantity === undefined) {
        return res.status(400).json({ error: 'produced_quantity es requerido' });
      }

      const item = await ProductionOrder.updateItem(itemId, produced_quantity, req.user.id);

      res.json({ message: 'Item actualizado exitosamente', item });
    } catch (error) {
      return handleError(res, error, 'ProductionOrderController.updateItem');
    }
  }

  async cancel(req, res) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      if (!reason) {
        return res.status(400).json({ error: 'reason es requerido' });
      }

      const productionOrder = await ProductionOrder.cancel(id, req.user.id, reason);

      res.json({ message: 'Orden de producción cancelada', productionOrder });
    } catch (error) {
      return handleError(res, error, 'ProductionOrderController.cancel');
    }
  }

  async getLogs(req, res) {
    try {
      const { id } = req.params;
      const logs = await ProductionOrder.getLogs(id);
      res.json(logs);
    } catch (error) {
      return handleError(res, error, 'ProductionOrderController.getLogs');
    }
  }

  async getStats(req, res) {
    try {
      const { assigned_to, start_date, end_date } = req.query;
      const user = req.user;

      const filters = {};
      if (user.role !== 'FACTORY' && user.role !== 'ADMIN') {
        filters.assigned_to = user.id;
      } else if (assigned_to) {
        filters.assigned_to = assigned_to;
      }
      if (start_date) filters.start_date = start_date;
      if (end_date)   filters.end_date   = end_date;

      const stats = await ProductionOrder.getStats(filters);

      res.json(stats);
    } catch (error) {
      return handleError(res, error, 'ProductionOrderController.getStats');
    }
  }
}

module.exports = new ProductionOrderController();
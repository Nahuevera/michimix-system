const Production = require('../models/Production');
const { handleError } = require('@michimix/middlewares');

class ProductionController {
  async create(req, res) {
    try {
      const { order_id, priority, notes } = req.body;

      if (!order_id) {
        return res.status(400).json({ error: 'order_id es requerido' });
      }

      const production = await Production.create({ order_id, priority: priority || 'NORMAL', notes });

      res.status(201).json(production);
    } catch (error) {
      return handleError(res, error, 'ProductionController.create');
    }
  }

  async list(req, res) {
    try {
      const { page = 1, limit = 10, status } = req.query;

      const result = await Production.list({ page: parseInt(page), limit: parseInt(limit), status });

      res.json(result);
    } catch (error) {
      return handleError(res, error, 'ProductionController.list');
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;

      const production = await Production.findById(id);

      if (!production) {
        return res.status(404).json({ error: 'Orden de producción no encontrada' });
      }

      res.json(production);
    } catch (error) {
      return handleError(res, error, 'ProductionController.getById');
    }
  }

  async start(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const production = await Production.startProduction(id, userId);

      res.json(production);
    } catch (error) {
      return handleError(res, error, 'ProductionController.start');
    }
  }

  async complete(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const production = await Production.completeProduction(id, userId);

      res.json(production);
    } catch (error) {
      return handleError(res, error, 'ProductionController.complete');
    }
  }

  async getLogs(req, res) {
    try {
      const { id } = req.params;

      const logs = await Production.getLogs(id);

      res.json(logs);
    } catch (error) {
      return handleError(res, error, 'ProductionController.getLogs');
    }
  }

  // ✅ CORREGIDO: getStats duplicado eliminado — el segundo pisaba al primero silenciosamente
  async getStats(req, res) {
    try {
      const stats = await Production.getStats();
      res.json(stats);
    } catch (error) {
      return handleError(res, error, 'ProductionController.getStats');
    }
  }
}

module.exports = new ProductionController();
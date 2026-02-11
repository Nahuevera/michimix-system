const Production = require('../models/Production');

class ProductionController {
  async create(req, res) {
    try {
      const { order_id, priority, notes } = req.body;

      if (!order_id) {
        return res.status(400).json({ error: 'order_id es requerido' });
      }

      console.log('📦 Creating production order:', { order_id, priority });

      const production = await Production.create({
        order_id,
        priority: priority || 'NORMAL',
        notes
      });

      console.log('✅ Production order created:', production.id);

      res.status(201).json(production);
    } catch (error) {
      console.error('❌ Error creating production order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async list(req, res) {
    try {
      const { page = 1, limit = 10, status } = req.query;

      const result = await Production.list({
        page: parseInt(page),
        limit: parseInt(limit),
        status
      });

      res.json(result);
    } catch (error) {
      console.error('❌ Error listing production orders:', error);
      res.status(500).json({ error: error.message });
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
      console.error('❌ Error getting production order:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async start(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      console.log('▶️ Starting production:', { id, userId });

      const production = await Production.startProduction(id, userId);

      console.log('✅ Production started:', production.id);

      res.json(production);
    } catch (error) {
      console.error('❌ Error starting production:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async complete(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      console.log('✔️ Completing production:', { id, userId });

      const production = await Production.completeProduction(id, userId);

      console.log('✅ Production completed:', production.id);

      res.json(production);
    } catch (error) {
      console.error('❌ Error completing production:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async getLogs(req, res) {
    try {
      const { id } = req.params;

      const logs = await Production.getLogs(id);

      res.json(logs);
    } catch (error) {
      console.error('❌ Error getting logs:', error);
      res.status(500).json({ error: error.message });
    }
  }
  async getStats(req, res) {
    try {
      const stats = await Production.getStats();
      res.json(stats);
    } catch (error) {
      console.error('❌ Error getting stats:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async getStats(req, res) {
    try {
      const stats = await Production.getStats();
      res.json(stats);
    } catch (error) {
      console.error('❌ Error getting stats:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new ProductionController();
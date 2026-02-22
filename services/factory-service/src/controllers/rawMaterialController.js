const RawMaterial = require('../models/RawMaterial');
const { handleError } = require('@michimix/middlewares');
const axios = require('axios');

const CATEGORIAS_OPERATIVAS = ['PIEDRA', 'BOLSA'];

class RawMaterialController {
  async list(req, res) {
    try {
      const { category, active, low_stock } = req.query;
      const filters = {};
      if (category)  filters.category  = category;
      if (active !== undefined) filters.active = active === 'true';
      if (low_stock === 'true') filters.low_stock = true;
      const items = await RawMaterial.list(filters);
      res.json({ success: true, data: items });
    } catch (err) {
      return handleError(res, err, 'RawMaterialController.list');
    }
  }

  async getById(req, res) {
    try {
      const item = await RawMaterial.findById(req.params.id);
      if (!item) return res.status(404).json({ success: false, error: { message: 'Insumo no encontrado' } });
      res.json({ success: true, data: item });
    } catch (err) {
      return handleError(res, err, 'RawMaterialController.getById');
    }
  }

  async create(req, res) {
    try {
      const item = await RawMaterial.create(req.body);
      res.status(201).json({ success: true, data: item });
    } catch (err) {
      return handleError(res, err, 'RawMaterialController.create');
    }
  }

  async update(req, res) {
    try {
      const item = await RawMaterial.update(req.params.id, req.body);
      res.json({ success: true, data: item });
    } catch (err) {
      return handleError(res, err, 'RawMaterialController.update');
    }
  }

  async addStock(req, res) {
    try {
      const { quantity, reason } = req.body;
      if (!quantity || quantity <= 0) {
        return res.status(400).json({ success: false, error: { message: 'Cantidad debe ser positiva' } });
      }
      const result = await RawMaterial.addStock(req.params.id, parseFloat(quantity), reason, req.user.id);
      res.json({ success: true, data: result });
    } catch (err) {
      return handleError(res, err, 'RawMaterialController.addStock');
    }
  }

  async getLowStock(req, res) {
    try {
      const items = await RawMaterial.getLowStock();
      res.json({ success: true, data: items });
    } catch (err) {
      return handleError(res, err, 'RawMaterialController.getLowStock');
    }
  }

  async getStats(req, res) {
    try {
      const stats = await RawMaterial.getStats();
      res.json({ success: true, data: stats });
    } catch (err) {
      return handleError(res, err, 'RawMaterialController.getStats');
    }
  }

  async getRecipe(req, res) {
    try {
      const recipe = await RawMaterial.getRecipeForProduct(req.params.productId);
      res.json({ success: true, data: recipe });
    } catch (err) {
      return handleError(res, err, 'RawMaterialController.getRecipe');
    }
  }

  // ✅ Endpoint interno: llamado por stock-service al cargar producto terminado
  async consume(req, res) {
    try {
      const { items, reason, user_id } = req.body;
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, error: { message: 'items requerido' } });
      }

      const effectiveUserId = user_id || req.user.id;
      const { consumed, alerts } = await RawMaterial.consumeForProduction(
        items, `stock-load-${Date.now()}`, effectiveUserId
      );

      // Notificar solo alertas operativas (piedra y bolsas)
      const alertasFiltradas = alerts.filter(a => CATEGORIAS_OPERATIVAS.includes(a.category));
      if (alertasFiltradas.length > 0) {
        const notifUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3010';
        for (const rm of alertasFiltradas) {
          axios.post(`${notifUrl}/api/notifications`, {
            role:    'ADMIN',
            type:    'LOW_RAW_MATERIAL',
            title:   `⚠️ Insumo bajo: ${rm.name}`,
            message: `${rm.name} tiene ${rm.stock} ${rm.unit === 'KG' ? 'kg' : 'unidades'} (mínimo: ${rm.min_stock})`,
            data:    rm,
            link:    '/admin/raw-materials'
          }).catch(e => console.warn('[RAW] alerta no enviada:', e.message));
        }
      }

      res.json({ success: true, data: { consumed, alerts: alertasFiltradas } });
    } catch (err) {
      return handleError(res, err, 'RawMaterialController.consume');
    }
  }
}

module.exports = new RawMaterialController();
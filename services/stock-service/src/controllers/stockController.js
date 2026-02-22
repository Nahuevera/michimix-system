const Stock = require('../models/stock');
const { handleError } = require('@michimix/middlewares');

class StockController {
  async addStock(req, res) {
    try {
      const { productId } = req.params;
      const { quantity, reason } = req.body;

      const qty = parseInt(quantity);
      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_QUANTITY', message: 'La cantidad debe ser un número positivo' }
        });
      }

      const result = await Stock.addStock(productId, qty, reason || 'Entrada de stock', req.user.id);

      return res.status(200).json({ success: true, message: 'Stock agregado exitosamente', data: result });
    } catch (error) {
      return handleError(res, error, 'StockController.addStock');
    }
  }

  async subtractStock(req, res) {
    try {
      const { productId } = req.params;
      const { quantity, reason } = req.body;

      const qty = parseInt(quantity);
      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_QUANTITY', message: 'La cantidad debe ser un número positivo' }
        });
      }

      const result = await Stock.subtractStock(productId, qty, reason || 'Salida de stock', req.user.id);

      return res.status(200).json({ success: true, message: 'Stock restado exitosamente', data: result });
    } catch (error) {
      return handleError(res, error, 'StockController.subtractStock');
    }
  }

  async setStock(req, res) {
    try {
      const { productId } = req.params;
      const { quantity, reason } = req.body;

      const qty = parseInt(quantity);
      if (isNaN(qty) || qty < 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_QUANTITY', message: 'La cantidad debe ser un número mayor o igual a cero' }
        });
      }

      const result = await Stock.setStock(productId, qty, reason || 'Ajuste de stock', req.user.id);

      return res.status(200).json({ success: true, message: 'Stock establecido exitosamente', data: result });
    } catch (error) {
      return handleError(res, error, 'StockController.setStock');
    }
  }

  async checkAvailability(req, res) {
    try {
      const { items } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_ITEMS', message: 'Se requiere un array de items con product_id y quantity' }
        });
      }

      const results      = await Stock.checkAvailability(items);
      const allAvailable = results.every(item => item.available);

      return res.status(200).json({ success: true, data: { all_available: allAvailable, items: results } });
    } catch (error) {
      return handleError(res, error, 'StockController.checkAvailability');
    }
  }

  async getAllStockLevels(req, res) {
    try {
      const filters = {
        status:       req.query.status,
        active:       req.query.active === 'true',
        category:     req.query.category,
        product_line: req.query.product_line
      };

      const stocks = await Stock.getAllStockLevels(filters);

      return res.status(200).json({ success: true, data: { stocks, total: stocks.length } });
    } catch (error) {
      return handleError(res, error, 'StockController.getAllStockLevels');
    }
  }

  async getProductStock(req, res) {
    try {
      const { productId } = req.params;

      const stock = await Stock.getProductStock(productId);

      if (!stock) {
        return res.status(404).json({
          success: false,
          error: { code: 'PRODUCT_NOT_FOUND', message: 'Producto no encontrado' }
        });
      }

      return res.status(200).json({ success: true, data: stock });
    } catch (error) {
      return handleError(res, error, 'StockController.getProductStock');
    }
  }

  async reserveStock(req, res) {
    try {
      const { items, order_id } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_ITEMS', message: 'Se requiere un array de items' }
        });
      }
      if (!order_id) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_ORDER_ID', message: 'Se requiere order_id' }
        });
      }

      const result = await Stock.reserveStock(items, order_id, req.user.id);

      return res.status(200).json({ success: true, message: 'Stock reservado exitosamente', data: result });
    } catch (error) {
      return handleError(res, error, 'StockController.reserveStock');
    }
  }

  async releaseStock(req, res) {
    try {
      const { items, order_id, reason } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_ITEMS', message: 'Se requiere un array de items' }
        });
      }
      if (!order_id) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_ORDER_ID', message: 'Se requiere order_id' }
        });
      }

      const result = await Stock.releaseStock(items, order_id, req.user.id, reason || 'Liberación de stock - Orden cancelada');

      return res.status(200).json({ success: true, message: 'Stock liberado exitosamente', data: result });
    } catch (error) {
      return handleError(res, error, 'StockController.releaseStock');
    }
  }

  async getMovementHistory(req, res) {
    try {
      const { productId } = req.params;
      const filters = {
        type:       req.query.type,
        start_date: req.query.start_date,
        end_date:   req.query.end_date,
        limit:      req.query.limit  || 50,
        offset:     req.query.offset || 0
      };

      const history = await Stock.getMovementHistory(productId, filters);

      return res.status(200).json({ success: true, data: history });
    } catch (error) {
      return handleError(res, error, 'StockController.getMovementHistory');
    }
  }

  async getStats(req, res) {
    try {
      const stats = await Stock.getStockStats();
      return res.status(200).json({ success: true, data: stats });
    } catch (error) {
      return handleError(res, error, 'StockController.getStats');
    }
  }

  async getLowStock(req, res) {
    try {
      const products = await Stock.getLowStockProducts();
      return res.status(200).json({ success: true, data: { products, total: products.length } });
    } catch (error) {
      return handleError(res, error, 'StockController.getLowStock');
    }
  }

  async getAlerts(req, res) {
    try {
      const alerts   = await Stock.getStockAlerts();
      const critical = alerts.filter(a => a.severity === 'CRITICAL').length;
      const warnings = alerts.filter(a => a.severity === 'WARNING').length;

      return res.status(200).json({ success: true, data: { alerts, total: alerts.length, critical, warnings } });
    } catch (error) {
      return handleError(res, error, 'StockController.getAlerts');
    }
  }

  async createStockAlert(req, res) {
    try {
      const { product_id, priority, notes } = req.body;

      if (!product_id) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_PRODUCT_ID', message: 'product_id es requerido' }
        });
      }

      const product = await Stock.getProductStock(product_id);
      if (!product) {
        return res.status(404).json({
          success: false,
          error: { code: 'PRODUCT_NOT_FOUND', message: 'Producto no encontrado' }
        });
      }

      const result = await Stock.createStockAlert(
        product,
        { name: req.user.name || req.user.email, email: req.user.email, role: req.user.role },
        priority || 'MEDIA',
        notes
      );

      return res.status(201).json({ success: true, message: 'Alerta enviada exitosamente', data: result });
    } catch (error) {
      return handleError(res, error, 'StockController.createStockAlert');
    }
  }

  async checkAutoAlerts(req, res) {
    try {
      const result = await Stock.checkAndCreateAutoAlerts();
      return res.status(200).json({ success: true, message: `${result.total_alerts} alertas enviadas`, data: result });
    } catch (error) {
      return handleError(res, error, 'StockController.checkAutoAlerts');
    }
  }
}

module.exports = new StockController();
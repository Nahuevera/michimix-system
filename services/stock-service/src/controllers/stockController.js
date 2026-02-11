const Stock = require('../models/stock');

class StockController {
  /**
   * Agregar stock (entrada)
   */
  async addStock(req, res) {
    try {
      const { productId } = req.params;
      const { quantity, reason } = req.body;
      
      const qty = parseInt(quantity);
      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_QUANTITY',
            message: 'La cantidad debe ser un número positivo'
          }
        });
      }

      // ✅ Reason opcional con valor por defecto
      const stockReason = reason || 'Entrada de stock';
      
      const result = await Stock.addStock(
        productId,
        qty,
        stockReason,
        req.user.id
      );

      console.log(`✅ Stock agregado: ${result.product_name} (+${qty})`);

      return res.status(200).json({
        success: true,
        message: 'Stock agregado exitosamente',
        data: result
      });
    } catch (error) {
      console.error('❌ Error en addStock:', error);
      return res.status(400).json({
        success: false,
        error: {
          code: 'ADD_STOCK_ERROR',
          message: error.message || 'Error al agregar stock'
        }
      });
    }
  }

  /**
   * Restar stock (salida)
   */
  async subtractStock(req, res) {
    try {
      const { productId } = req.params;
      const { quantity, reason } = req.body;
      
      const qty = parseInt(quantity);
      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_QUANTITY',
            message: 'La cantidad debe ser un número positivo'
          }
        });
      }

      // ✅ Reason opcional con valor por defecto
      const stockReason = reason || 'Salida de stock';
      
      const result = await Stock.subtractStock(
        productId,
        qty,
        stockReason,
        req.user.id
      );

      console.log(`✅ Stock restado: ${result.product_name} (-${qty})`);

      return res.status(200).json({
        success: true,
        message: 'Stock restado exitosamente',
        data: result
      });
    } catch (error) {
      console.error('❌ Error en subtractStock:', error);
      return res.status(400).json({
        success: false,
        error: {
          code: 'SUBTRACT_STOCK_ERROR',
          message: error.message || 'Error al restar stock'
        }
      });
    }
  }

  /**
   * Establecer stock (ajuste directo)
   */
  async setStock(req, res) {
    try {
      const { productId } = req.params;
      const { quantity, reason } = req.body;
      
      const qty = parseInt(quantity);
      if (isNaN(qty) || qty < 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_QUANTITY',
            message: 'La cantidad debe ser un número mayor o igual a cero'
          }
        });
      }

      // ✅ Reason opcional con valor por defecto
      const stockReason = reason || 'Ajuste de stock';
      
      const result = await Stock.setStock(
        productId,
        qty,
        stockReason,
        req.user.id
      );

      console.log(`✅ Stock establecido: ${result.product_name} (→${qty})`);

      return res.status(200).json({
        success: true,
        message: 'Stock establecido exitosamente',
        data: result
      });
    } catch (error) {
      console.error('❌ Error en setStock:', error);
      return res.status(400).json({
        success: false,
        error: {
          code: 'SET_STOCK_ERROR',
          message: error.message || 'Error al establecer stock'
        }
      });
    }
  }

  /**
   * Verificar disponibilidad de stock
   */
  async checkAvailability(req, res) {
    try {
      const { items } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ITEMS',
            message: 'Se requiere un array de items con product_id y quantity'
          }
        });
      }

      const results = await Stock.checkAvailability(items);
      const allAvailable = results.every(item => item.available);

      return res.status(200).json({
        success: true,
        data: {
          all_available: allAvailable,
          items: results
        }
      });
    } catch (error) {
      console.error('❌ Error en checkAvailability:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'CHECK_AVAILABILITY_ERROR',
          message: error.message || 'Error al verificar disponibilidad'
        }
      });
    }
  }

  /**
   * Obtener todos los niveles de stock
   */
  async getAllStockLevels(req, res) {
    try {
      const filters = {
        status: req.query.status,
        active: req.query.active === 'true',
        category: req.query.category,
        product_line: req.query.product_line
      };

      const stocks = await Stock.getAllStockLevels(filters);

      return res.status(200).json({
        success: true,
        data: {
          stocks,
          total: stocks.length
        }
      });
    } catch (error) {
      console.error('❌ Error en getAllStockLevels:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'GET_STOCK_LEVELS_ERROR',
          message: error.message || 'Error al obtener niveles de stock'
        }
      });
    }
  }

  /**
   * Obtener stock de un producto específico
   */
  async getProductStock(req, res) {
    try {
      const { productId } = req.params;
      
      const stock = await Stock.getProductStock(productId);

      if (!stock) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'PRODUCT_NOT_FOUND',
            message: 'Producto no encontrado'
          }
        });
      }

      return res.status(200).json({
        success: true,
        data: stock
      });
    } catch (error) {
      console.error('❌ Error en getProductStock:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'GET_PRODUCT_STOCK_ERROR',
          message: error.message || 'Error al obtener stock del producto'
        }
      });
    }
  }

  /**
   * Reservar stock para una orden
   */
  async reserveStock(req, res) {
    try {
      const { items, order_id } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ITEMS',
            message: 'Se requiere un array de items'
          }
        });
      }

      if (!order_id) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_ORDER_ID',
            message: 'Se requiere order_id'
          }
        });
      }

      const result = await Stock.reserveStock(items, order_id, req.user.id);

      return res.status(200).json({
        success: true,
        message: 'Stock reservado exitosamente',
        data: result
      });
    } catch (error) {
      console.error('❌ Error en reserveStock:', error);
      return res.status(400).json({
        success: false,
        error: {
          code: 'RESERVE_STOCK_ERROR',
          message: error.message || 'Error al reservar stock'
        }
      });
    }
  }

  /**
   * Liberar stock de una orden
   */
  async releaseStock(req, res) {
    try {
      const { items, order_id, reason } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ITEMS',
            message: 'Se requiere un array de items'
          }
        });
      }

      if (!order_id) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_ORDER_ID',
            message: 'Se requiere order_id'
          }
        });
      }

      // ✅ Reason opcional para liberación
      const releaseReason = reason || 'Liberación de stock - Orden cancelada';

      const result = await Stock.releaseStock(items, order_id, req.user.id, releaseReason);

      return res.status(200).json({
        success: true,
        message: 'Stock liberado exitosamente',
        data: result
      });
    } catch (error) {
      console.error('❌ Error en releaseStock:', error);
      return res.status(400).json({
        success: false,
        error: {
          code: 'RELEASE_STOCK_ERROR',
          message: error.message || 'Error al liberar stock'
        }
      });
    }
  }

  /**
   * Obtener historial de movimientos
   */
  async getMovementHistory(req, res) {
    try {
      const { productId } = req.params;
      const filters = {
        type: req.query.type,
        start_date: req.query.start_date,
        end_date: req.query.end_date,
        limit: req.query.limit || 50,
        offset: req.query.offset || 0
      };

      const history = await Stock.getMovementHistory(productId, filters);

      return res.status(200).json({
        success: true,
        data: history
      });
    } catch (error) {
      console.error('❌ Error en getMovementHistory:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'GET_HISTORY_ERROR',
          message: error.message || 'Error al obtener historial'
        }
      });
    }
  }

  /**
   * Obtener estadísticas de stock
   */
  async getStats(req, res) {
    try {
      const stats = await Stock.getStockStats();

      return res.status(200).json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('❌ Error en getStats:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'GET_STATS_ERROR',
          message: error.message || 'Error al obtener estadísticas'
        }
      });
    }
  }

  /**
   * Obtener productos con stock bajo
   */
  async getLowStock(req, res) {
    try {
      const products = await Stock.getLowStockProducts();

      return res.status(200).json({
        success: true,
        data: {
          products,
          total: products.length
        }
      });
    } catch (error) {
      console.error('❌ Error en getLowStock:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'GET_LOW_STOCK_ERROR',
          message: error.message || 'Error al obtener productos con stock bajo'
        }
      });
    }
  }

  /**
   * Obtener alertas de stock
   */
  async getAlerts(req, res) {
    try {
      const alerts = await Stock.getStockAlerts();

      const critical = alerts.filter(a => a.severity === 'CRITICAL').length;
      const warnings = alerts.filter(a => a.severity === 'WARNING').length;

      return res.status(200).json({
        success: true,
        data: {
          alerts,
          total: alerts.length,
          critical,
          warnings
        }
      });
    } catch (error) {
      console.error('❌ Error en getAlerts:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'GET_ALERTS_ERROR',
          message: error.message || 'Error al obtener alertas'
        }
      });
    }
  }
}

module.exports = new StockController();
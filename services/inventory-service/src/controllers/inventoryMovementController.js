const InventoryMovement = require('../models/InventoryMovement');
const Product = require('../models/Product');
const { handleError } = require('@michimix/middlewares');

class InventoryMovementController {
  async list(req, res) {
    try {
      const { page = 1, limit = 10, type, product_id } = req.query;

      const result = await InventoryMovement.list({
        page: parseInt(page),
        limit: parseInt(limit),
        type,
        product_id
      });

      res.json(result);
    } catch (error) {
      return handleError(res, error, 'InventoryMovementController.list');
    }
  }

  async listByProduct(req, res) {
    try {
      const { productId } = req.params;
      const { page = 1, limit = 10 } = req.query;

      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      const result = await InventoryMovement.listByProduct(productId, {
        page: parseInt(page),
        limit: parseInt(limit)
      });

      res.json(result);
    } catch (error) {
      return handleError(res, error, 'InventoryMovementController.listByProduct');
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;

      const movement = await InventoryMovement.findById(id);

      if (!movement) {
        return res.status(404).json({ error: 'Movimiento no encontrado' });
      }

      res.json(movement);
    } catch (error) {
      return handleError(res, error, 'InventoryMovementController.getById');
    }
  }
}

module.exports = new InventoryMovementController();
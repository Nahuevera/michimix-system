const InventoryMovement = require('../models/InventoryMovement');
const Product = require('../models/Product');

class InventoryMovementController {
  // Listar movimientos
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
      console.error('Error listing movements:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Movimientos por producto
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
      console.error('Error listing movements:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Obtener movimiento por ID
  async getById(req, res) {
    try {
      const { id } = req.params;

      const movement = await InventoryMovement.findById(id);

      if (!movement) {
        return res.status(404).json({ error: 'Movimiento no encontrado' });
      }

      res.json(movement);
    } catch (error) {
      console.error('Error getting movement:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new InventoryMovementController();

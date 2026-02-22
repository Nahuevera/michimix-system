const Product = require('../models/Product');
const StockReport = require('../models/StockReport');
const { handleError } = require('@michimix/middlewares');

class ProductController {
  async create(req, res) {
    try {
      const { sku, name, description, category, product_line, weight, aroma,
              price_distributor, price_petshop, price_retail, stock, min_stock, active } = req.body;

      if (!sku || !name || !price_retail) {
        return res.status(400).json({ error: 'SKU, nombre y precio retail son requeridos' });
      }

      const existing = await Product.findBySku(sku);
      if (existing) {
        return res.status(400).json({ error: 'Ya existe un producto con ese SKU' });
      }

      const product = await Product.create({
        sku, name, description, category, product_line, weight, aroma,
        price_distributor: parseFloat(price_distributor) || null,
        price_petshop:     parseFloat(price_petshop)     || null,
        price_retail:      parseFloat(price_retail),
        stock:     parseInt(stock)     || 0,
        min_stock: parseInt(min_stock) || 10,
        active:    active !== undefined ? active : true
      });

      res.status(201).json({ message: 'Producto creado exitosamente', product });
    } catch (error) {
      return handleError(res, error, 'ProductController.create');
    }
  }

  async list(req, res) {
    try {
      const { page = 1, limit = 10, category, active, low_stock, product_line, aroma } = req.query;

      const filters = { page: parseInt(page), limit: parseInt(limit) };

      if (category)                  filters.category     = category;
      if (active !== undefined)      filters.active       = active;
      if (low_stock)                 filters.low_stock    = low_stock;
      if (product_line)              filters.product_line = product_line;
      if (aroma)                     filters.aroma        = aroma;

      const result = await Product.list(filters);

      res.json(result);
    } catch (error) {
      return handleError(res, error, 'ProductController.list');
    }
  }

  async search(req, res) {
    try {
      const { q, limit = 10 } = req.query;

      if (!q || q.trim().length < 2) {
        return res.status(400).json({ error: 'El término de búsqueda debe tener al menos 2 caracteres' });
      }

      const products = await Product.search(q.trim(), parseInt(limit));

      res.json(products);
    } catch (error) {
      return handleError(res, error, 'ProductController.search');
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;

      const product = await Product.findById(id);

      if (!product) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      res.json(product);
    } catch (error) {
      return handleError(res, error, 'ProductController.getById');
    }
  }

  async getBySku(req, res) {
    try {
      const { sku } = req.params;

      const product = await Product.findBySku(sku);

      if (!product) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      res.json(product);
    } catch (error) {
      return handleError(res, error, 'ProductController.getBySku');
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const data   = req.body;

      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      if (data.sku && data.sku !== product.sku) {
        const existing = await Product.findBySku(data.sku);
        if (existing) {
          return res.status(400).json({ error: 'Ya existe un producto con ese SKU' });
        }
      }

      const updated = await Product.update(id, data);

      res.json({ message: 'Producto actualizado exitosamente', product: updated });
    } catch (error) {
      return handleError(res, error, 'ProductController.update');
    }
  }

  async updateStock(req, res) {
    try {
      const { id } = req.params;
      const { quantity, type = 'SET' } = req.body;

      if (quantity === undefined || quantity === null) {
        return res.status(400).json({ error: 'La cantidad es requerida' });
      }

      const validTypes = ['ADD', 'SUBTRACT', 'SET'];
      if (!validTypes.includes(type)) {
        return res.status(400).json({ error: 'Tipo inválido. Use: ADD, SUBTRACT o SET' });
      }

      const product = await Product.updateStock(id, parseInt(quantity), type);

      res.json({ message: 'Stock actualizado exitosamente', product });
    } catch (error) {
      return handleError(res, error, 'ProductController.updateStock');
    }
  }

  async getCategories(req, res) {
    try {
      const categories = await Product.getCategories();
      res.json(categories);
    } catch (error) {
      return handleError(res, error, 'ProductController.getCategories');
    }
  }

  async getProductLines(req, res) {
    try {
      const lines = await Product.getProductLines();
      res.json(lines);
    } catch (error) {
      return handleError(res, error, 'ProductController.getProductLines');
    }
  }

  async getPriceForCustomer(req, res) {
    try {
      const { id } = req.params;
      const { customer_type } = req.query;

      const product = await Product.getPriceForCustomerType(id, customer_type || 'TIENDA');
      res.json(product);
    } catch (error) {
      return handleError(res, error, 'ProductController.getPriceForCustomer');
    }
  }

  async getLowStock(req, res) {
    try {
      const products = await Product.getLowStockProducts();
      res.json(products);
    } catch (error) {
      return handleError(res, error, 'ProductController.getLowStock');
    }
  }

  async getStats(req, res) {
    try {
      const stats = await Product.getStats();
      res.json(stats);
    } catch (error) {
      return handleError(res, error, 'ProductController.getStats');
    }
  }

  async createStockAlert(req, res) {
    try {
      const { product_id, priority, notes } = req.body;

      if (!product_id) {
        return res.status(400).json({ error: 'product_id es requerido' });
      }

      const product = await Product.findById(product_id);
      if (!product) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      const result = await Product.createStockAlert(
        product,
        { name: req.user.name || req.user.email, email: req.user.email, role: req.user.role },
        priority || 'MEDIA',
        notes
      );

      return res.status(201).json({ message: 'Alerta enviada exitosamente', data: result });
    } catch (error) {
      return handleError(res, error, 'ProductController.createStockAlert');
    }
  }

  async checkAutoAlerts(req, res) {
    try {
      const result = await Product.checkAndCreateAutoAlerts();
      return res.status(200).json({ message: `${result.total_alerts} alertas enviadas`, data: result });
    } catch (error) {
      return handleError(res, error, 'ProductController.checkAutoAlerts');
    }
  }

  async createStockReport(req, res) {
    try {
      const { product_id, needed_quantity, priority, notes } = req.body;

      if (!product_id || !needed_quantity) {
        return res.status(400).json({ error: 'product_id y needed_quantity son requeridos' });
      }

      const product = await Product.findById(product_id);
      if (!product) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      const report = await StockReport.create({
        product_id,
        reported_by_user_id: req.user.id,
        current_stock:  product.stock,
        needed_quantity: parseInt(needed_quantity),
        priority: priority || 'MEDIA',
        notes
      });

      await StockReport.sendNotification(report);

      return res.status(201).json({ message: 'Reporte creado exitosamente', report });
    } catch (error) {
      return handleError(res, error, 'ProductController.createStockReport');
    }
  }

  async listStockReports(req, res) {
    try {
      const { page = 1, limit = 20, status, priority, product_id } = req.query;

      const result = await StockReport.list({
        page: parseInt(page), limit: parseInt(limit),
        status, priority, product_id
      });

      return res.json(result);
    } catch (error) {
      return handleError(res, error, 'ProductController.listStockReports');
    }
  }

  async getStockReport(req, res) {
    try {
      const { id } = req.params;

      const report = await StockReport.findById(id);
      if (!report) {
        return res.status(404).json({ error: 'Reporte no encontrado' });
      }

      return res.json({ report });
    } catch (error) {
      return handleError(res, error, 'ProductController.getStockReport');
    }
  }

  async updateStockReportStatus(req, res) {
    try {
      const { id } = req.params;
      const { status, admin_notes } = req.body;

      if (!['PENDIENTE', 'LEIDO', 'RESUELTO', 'RECHAZADO'].includes(status)) {
        return res.status(400).json({ error: 'Estado inválido' });
      }

      const report = await StockReport.updateStatus(id, status, req.user.id, admin_notes);

      return res.json({ message: 'Estado actualizado exitosamente', report });
    } catch (error) {
      return handleError(res, error, 'ProductController.updateStockReportStatus');
    }
  }

  async getStockReportsStats(req, res) {
    try {
      const stats = await StockReport.getStats();
      return res.json(stats);
    } catch (error) {
      return handleError(res, error, 'ProductController.getStockReportsStats');
    }
  }
}

module.exports = new ProductController();
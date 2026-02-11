const Product = require('../models/Product');

class ProductController {
  // Crear producto
// En el método create, agregar los nuevos campos:
async create(req, res) {
  try {
    const { 
      sku, 
      name, 
      description, 
      category,
      product_line,
      weight,
      aroma,
      price_distributor,
      price_petshop,
      price_retail,
      stock, 
      min_stock, 
      active 
    } = req.body;

    // Validaciones
    if (!sku || !name || !price_retail) {
      return res.status(400).json({ 
        error: 'SKU, nombre y precio retail son requeridos' 
      });
    }

    // Verificar si el SKU ya existe
    const existing = await Product.findBySku(sku);
    if (existing) {
      return res.status(400).json({ 
        error: 'Ya existe un producto con ese SKU' 
      });
    }

    const product = await Product.create({
      sku,
      name,
      description,
      category,
      product_line,
      weight,
      aroma,
      price_distributor: parseFloat(price_distributor) || null,
      price_petshop: parseFloat(price_petshop) || null,
      price_retail: parseFloat(price_retail),
      stock: parseInt(stock) || 0,
      min_stock: parseInt(min_stock) || 10,
      active: active !== undefined ? active : true
    });

    res.status(201).json({
      message: 'Producto creado exitosamente',
      product
    });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: error.message });
  }
}

// Agregar nuevo endpoint para obtener líneas de productos
async getProductLines(req, res) {
  try {
    const lines = await Product.getProductLines();
    res.json(lines);
  } catch (error) {
    console.error('Error getting product lines:', error);
    res.status(500).json({ error: error.message });
  }
}

// Agregar método para obtener precio según tipo de cliente
async getPriceForCustomer(req, res) {
  try {
    const { id } = req.params;
    const { customer_type } = req.query; // DISTRIBUIDOR, PETSHOP, TIENDA

    const product = await Product.getPriceForCustomerType(id, customer_type || 'TIENDA');
    res.json(product);
  } catch (error) {
    console.error('Error getting price:', error);
    res.status(500).json({ error: error.message });
  }
}

  // Listar productos
// Listar productos
async list(req, res) {
  try {
    const { 
      page = 1, 
      limit = 10, 
      category, 
      active, 
      low_stock,
      product_line,  // ⭐ AGREGADO
      aroma          // ⭐ AGREGADO
    } = req.query;

    console.log('📥 Filtros recibidos:', { category, active, low_stock, product_line, aroma });

    const filters = {
      page: parseInt(page),
      limit: parseInt(limit)
    };

    // Agregar filtros opcionales
    if (category) filters.category = category;
    if (active !== undefined) filters.active = active;
    if (low_stock) filters.low_stock = low_stock;
    if (product_line) filters.product_line = product_line;  // ⭐ AGREGADO
    if (aroma) filters.aroma = aroma;                       // ⭐ AGREGADO

    console.log('🔍 Filtros enviados al modelo:', filters);

    const result = await Product.list(filters);

    console.log('✅ Productos encontrados:', result.products.length);

    res.json(result);
  } catch (error) {
    console.error('Error listing products:', error);
    res.status(500).json({ error: error.message });
  }
}

  // Buscar productos
  async search(req, res) {
    try {
      const { q, limit = 10 } = req.query;

      if (!q || q.trim().length < 2) {
        return res.status(400).json({ 
          error: 'El término de búsqueda debe tener al menos 2 caracteres' 
        });
      }

      const products = await Product.search(q.trim(), parseInt(limit));

      res.json(products);
    } catch (error) {
      console.error('Error searching products:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Obtener producto por ID
  async getById(req, res) {
    try {
      const { id } = req.params;

      const product = await Product.findById(id);

      if (!product) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      res.json(product);
    } catch (error) {
      console.error('Error getting product:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Obtener producto por SKU
  async getBySku(req, res) {
    try {
      const { sku } = req.params;

      const product = await Product.findBySku(sku);

      if (!product) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      res.json(product);
    } catch (error) {
      console.error('Error getting product:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Actualizar producto
  async update(req, res) {
    try {
      const { id } = req.params;
      const data = req.body;

      const product = await Product.findById(id);

      if (!product) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      // Si se está cambiando el SKU, verificar que no exista
      if (data.sku && data.sku !== product.sku) {
        const existing = await Product.findBySku(data.sku);
        if (existing) {
          return res.status(400).json({ 
            error: 'Ya existe un producto con ese SKU' 
          });
        }
      }

      const updated = await Product.update(id, data);

      res.json({
        message: 'Producto actualizado exitosamente',
        product: updated
      });
    } catch (error) {
      console.error('Error updating product:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Actualizar stock
  async updateStock(req, res) {
    try {
      const { id } = req.params;
      const { quantity, type = 'SET' } = req.body;

      if (quantity === undefined || quantity === null) {
        return res.status(400).json({ error: 'La cantidad es requerida' });
      }

      const validTypes = ['ADD', 'SUBTRACT', 'SET'];
      if (!validTypes.includes(type)) {
        return res.status(400).json({ 
          error: 'Tipo inválido. Use: ADD, SUBTRACT o SET' 
        });
      }

      const product = await Product.updateStock(id, parseInt(quantity), type);

      res.json({
        message: 'Stock actualizado exitosamente',
        product
      });
    } catch (error) {
      console.error('Error updating stock:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Obtener categorías
  async getCategories(req, res) {
    try {
      const categories = await Product.getCategories();
      res.json(categories);
    } catch (error) {
      console.error('Error getting categories:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Productos con stock bajo
  async getLowStock(req, res) {
    try {
      const products = await Product.getLowStockProducts();
      res.json(products);
    } catch (error) {
      console.error('Error getting low stock products:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Estadísticas de inventario
  async getStats(req, res) {
    try {
      const stats = await Product.getStats();
      res.json(stats);
    } catch (error) {
      console.error('Error getting stats:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new ProductController();

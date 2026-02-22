const pool = require('../config/database');
const crypto = require('crypto');
const axios = require('axios');

function generateUUID() {
  return crypto.randomUUID();
}

class Product {
  static async create({ 
    sku, name, description, category, product_line, weight, aroma,
    price_distributor, price_petshop, price_retail,
    stock = 0, min_stock = 10, active = true 
  }) {
    const id    = generateUUID();
    const price = price_retail;

    await pool.execute(
      `INSERT INTO products (
         id, sku, name, description, category, product_line, weight, aroma,
         price, price_distributor, price_petshop, price_retail,
         stock, min_stock, active
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, sku, name, description || null,
        category || 'Arena Sanitaria', product_line || null,
        weight || null, aroma || null,
        price, price_distributor || null, price_petshop || null, price_retail,
        stock, min_stock, active
      ]
    );

    return this.findById(id);
  }

  static async findById(id) {
    const [rows] = await pool.execute('SELECT * FROM products WHERE id = ?', [id]);
    return rows[0];
  }

  static async findBySku(sku) {
    const [rows] = await pool.execute('SELECT * FROM products WHERE sku = ?', [sku]);
    return rows[0];
  }

  static async list({ page = 1, limit = 10, category, active, low_stock, product_line, aroma }) {
    const numPage  = parseInt(page)  || 1;
    const numLimit = parseInt(limit) || 10;
    const offset   = (numPage - 1) * numLimit;

    let conditions = [];
    let params     = [];

    if (category)     { conditions.push('category = ?');     params.push(category); }
    if (active !== undefined) {
      conditions.push('active = ?');
      params.push(active === 'true' || active === true);
    }
    if (low_stock === 'true') { conditions.push('stock <= min_stock'); }
    if (product_line) { conditions.push('product_line = ?'); params.push(product_line); }
    if (aroma)        { conditions.push('aroma = ?');        params.push(aroma); }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // ✅ LIMIT y OFFSET como parámetros — eliminados console.log de SQL
    const [rows] = await pool.query(
      `SELECT * FROM products ${whereClause} ORDER BY name ASC LIMIT ? OFFSET ?`,
      [...params, numLimit, offset]
    );

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM products ${whereClause}`,
      params
    );

    return {
      products: rows,
      pagination: {
        page: numPage, limit: numLimit,
        total: countResult[0].total,
        totalPages: Math.ceil(countResult[0].total / numLimit)
      }
    };
  }

  static async search(searchTerm, limit = 10) {
    // ✅ LIMIT como parámetro
    const numLimit = parseInt(limit) || 10;
    const search   = `%${searchTerm}%`;

    const [rows] = await pool.query(
      `SELECT * FROM products
       WHERE name LIKE ? OR sku LIKE ? OR description LIKE ? OR product_line LIKE ?
       ORDER BY name
       LIMIT ?`,
      [search, search, search, search, numLimit]
    );
    return rows;
  }

  static async update(id, data) {
    const fields = [];
    const values = [];

    const allowedFields = {
      sku:               'sku = ?',
      name:              'name = ?',
      description:       'description = ?',
      category:          'category = ?',
      product_line:      'product_line = ?',
      weight:            'weight = ?',
      aroma:             'aroma = ?',
      price:             'price = ?',
      price_distributor: 'price_distributor = ?',
      price_petshop:     'price_petshop = ?',
      price_retail:      'price_retail = ?',
      min_stock:         'min_stock = ?',
      active:            'active = ?',
    };

    for (const [key, sql] of Object.entries(allowedFields)) {
      if (data[key] !== undefined) {
        fields.push(sql);
        values.push(data[key] ?? null);
      }
    }

    // Si actualizan price_retail, sincronizar price base también
    if (data.price_retail !== undefined && data.price === undefined) {
      fields.push('price = ?');
      values.push(data.price_retail);
    }

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    await pool.execute(
      `UPDATE products SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
      values
    );
    return this.findById(id);
  }

  static async updateStock(id, quantity, type = 'SET') {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [products] = await connection.execute(
        'SELECT * FROM products WHERE id = ? FOR UPDATE',
        [id]
      );
      const product = products[0];
      if (!product) throw new Error('Producto no encontrado');

      let newStock, movementType;

      switch (type) {
        case 'ADD':
          newStock      = product.stock + quantity;
          movementType  = 'IN';
          break;
        case 'SUBTRACT':
          newStock = product.stock - quantity;
          movementType = 'OUT';
          if (newStock < 0) throw new Error('Stock insuficiente');
          break;
        case 'SET':
          newStock     = quantity;
          movementType = quantity > product.stock ? 'IN' : 'OUT';
          break;
        default:
          throw new Error('Tipo de operación inválido');
      }

      await connection.execute(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, id]
      );

      const movementId = generateUUID();
      await connection.execute(
        `INSERT INTO inventory_movements (id, product_id, type, quantity, previous_stock, new_stock)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [movementId, id, movementType, Math.abs(quantity), product.stock, newStock]
      );

      await connection.commit();
      return this.findById(id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async getCategories() {
    const [rows] = await pool.query(
      'SELECT DISTINCT category FROM products WHERE category IS NOT NULL ORDER BY category'
    );
    return rows.map(r => r.category);
  }

  static async getProductLines() {
    const [rows] = await pool.query(
      'SELECT DISTINCT product_line FROM products WHERE product_line IS NOT NULL ORDER BY product_line'
    );
    return rows.map(r => r.product_line);
  }

  static async getLowStockProducts() {
    const [rows] = await pool.query(
      'SELECT * FROM products WHERE stock <= min_stock AND active = true ORDER BY stock ASC'
    );
    return rows;
  }

  static async getStats() {
    const [rows] = await pool.query(
      `SELECT 
         COUNT(*) as total_products,
         SUM(CASE WHEN active = true THEN 1 ELSE 0 END) as active_products,
         SUM(CASE WHEN stock <= min_stock THEN 1 ELSE 0 END) as low_stock_products,
         SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) as out_of_stock_products,
         SUM(stock * price) as total_inventory_value
       FROM products`
    );
    return rows[0];
  }

  static async getPriceForCustomerType(productId, customerType) {
    const product = await this.findById(productId);
    if (!product) throw new Error('Producto no encontrado');

    let price;
    switch (customerType) {
      case 'DISTRIBUIDOR': price = product.price_distributor || product.price_retail; break;
      case 'PETSHOP':      price = product.price_petshop     || product.price_retail; break;
      default:             price = product.price_retail;
    }

    return { ...product, price_applied: price, customer_type: customerType };
  }

  static async createStockAlert(product, reportedBy, priority = 'MEDIA', notes = null) {
    try {
      const notificationServiceUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3010';

      await axios.post(
        `${notificationServiceUrl}/api/notifications`,
        {
          role:    'ADMIN',
          type:    'STOCK_ALERT',
          title:   `⚠️ Alerta de Stock: ${product.name}`,
          message: `${product.name} - Stock actual: ${product.stock} (mínimo: ${product.min_stock})`,
          data: {
            product_id:       product.id,
            product_name:     product.name,
            product_sku:      product.sku,
            current_stock:    product.stock,
            min_stock:        product.min_stock,
            priority,
            reported_by:      reportedBy.name || reportedBy.email,
            reported_by_role: reportedBy.role,
            notes
          },
          link: `/admin/inventory?product=${product.id}`
        },
        { headers: { 'Content-Type': 'application/json' } }
      );

      console.log(`📨 Alerta de stock enviada: ${product.name}`);
      return { success: true, message: 'Alerta enviada a Administración', product_id: product.id, product_name: product.name };
    } catch (error) {
      console.error('❌ Error enviando alerta:', error.message);
      throw new Error('Error al enviar alerta de stock');
    }
  }

  static async checkAndCreateAutoAlerts() {
    try {
      const [products] = await pool.query(
        `SELECT 
           id, sku, name, stock, min_stock,
           CASE 
             WHEN stock = 0 THEN 'ALTA'
             WHEN stock <= min_stock THEN 'MEDIA'
             ELSE 'BAJA'
           END as priority
         FROM products
         WHERE active = 1 AND stock <= min_stock`
      );

      console.log(`🔍 Productos con stock crítico: ${products.length}`);

      for (const product of products) {
        await this.createStockAlert(
          product,
          { name: 'Sistema', email: 'system@michimix.com', role: 'SYSTEM' },
          product.priority,
          'Alerta automática - Stock por debajo del mínimo'
        );
      }

      return {
        total_alerts: products.length,
        products: products.map(p => ({ id: p.id, name: p.name, stock: p.stock }))
      };
    } catch (error) {
      console.error('❌ Error verificando alertas:', error);
      throw error;
    }
  }
}

module.exports = Product;
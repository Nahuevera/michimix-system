const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class Product {
  static async create({ 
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
    stock = 0, 
    min_stock = 10, 
    active = true 
  }) {
    const id = generateUUID();
    
    // El precio base es el retail
    const price = price_retail;
    
    const query = `
      INSERT INTO products (
        id, sku, name, description, category, product_line, weight, aroma,
        price, price_distributor, price_petshop, price_retail,
        stock, min_stock, active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    await pool.execute(query, [
      id, 
      sku, 
      name, 
      description || null, 
      category || 'Arena Sanitaria',
      product_line || null,
      weight || null,
      aroma || null,
      price,
      price_distributor || null,
      price_petshop || null,
      price_retail,
      stock,
      min_stock,
      active
    ]);
    
    return this.findById(id);
  }

  static async findById(id) {
    const query = 'SELECT * FROM products WHERE id = ?';
    const [rows] = await pool.execute(query, [id]);
    return rows[0];
  }

  static async findBySku(sku) {
    const query = 'SELECT * FROM products WHERE sku = ?';
    const [rows] = await pool.execute(query, [sku]);
    return rows[0];
  }

static async list({ page = 1, limit = 10, category, active, low_stock, product_line, aroma }) {
  const numPage = parseInt(page) || 1;
  const numLimit = parseInt(limit) || 10;
  const offset = (numPage - 1) * numLimit;
  
  let conditions = [];
  let params = [];

  // Filtros
  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }

  if (active !== undefined) {
    conditions.push('active = ?');
    params.push(active === 'true' || active === true);
  }

  if (low_stock === 'true') {
    conditions.push('stock <= min_stock');
  }

  if (product_line) {
    conditions.push('product_line = ?');
    params.push(product_line);
  }

  if (aroma) {
    conditions.push('aroma = ?');
    params.push(aroma);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const query = `
    SELECT * FROM products
    ${whereClause}
    ORDER BY name ASC
    LIMIT ${numLimit} OFFSET ${offset}
  `;

  console.log('🔍 SQL Query:', query);
  console.log('🔍 SQL Params:', params);

  const [rows] = await pool.query(query, params);

  // Contar total
  const countQuery = `
    SELECT COUNT(*) as total
    FROM products
    ${whereClause}
  `;

  const [countResult] = await pool.query(countQuery, params);
  const total = countResult[0].total;

  return {
    products: rows,
    pagination: {
      page: numPage,
      limit: numLimit,
      total,
      totalPages: Math.ceil(total / numLimit)
    }
  };
}
  static async search(searchTerm, limit = 10) {
    const numLimit = parseInt(limit) || 10;
    
    const sql = `
      SELECT * FROM products
      WHERE name LIKE ? OR sku LIKE ? OR description LIKE ? OR product_line LIKE ?
      ORDER BY name
      LIMIT ${numLimit}
    `;
    
    const search = `%${searchTerm}%`;
    const [rows] = await pool.query(sql, [search, search, search, search]);
    return rows;
  }

  static async update(id, data) {
    const fields = [];
    const values = [];

    if (data.sku !== undefined) {
      fields.push('sku = ?');
      values.push(data.sku);
    }
    if (data.name !== undefined) {
      fields.push('name = ?');
      values.push(data.name);
    }
    if (data.description !== undefined) {
      fields.push('description = ?');
      values.push(data.description || null);
    }
    if (data.category !== undefined) {
      fields.push('category = ?');
      values.push(data.category || null);
    }
    if (data.product_line !== undefined) {
      fields.push('product_line = ?');
      values.push(data.product_line || null);
    }
    if (data.weight !== undefined) {
      fields.push('weight = ?');
      values.push(data.weight || null);
    }
    if (data.aroma !== undefined) {
      fields.push('aroma = ?');
      values.push(data.aroma || null);
    }
    if (data.price !== undefined) {
      fields.push('price = ?');
      values.push(data.price);
    }
    if (data.price_distributor !== undefined) {
      fields.push('price_distributor = ?');
      values.push(data.price_distributor);
    }
    if (data.price_petshop !== undefined) {
      fields.push('price_petshop = ?');
      values.push(data.price_petshop);
    }
    if (data.price_retail !== undefined) {
      fields.push('price_retail = ?');
      values.push(data.price_retail);
      // Actualizar precio base también
      fields.push('price = ?');
      values.push(data.price_retail);
    }
    if (data.min_stock !== undefined) {
      fields.push('min_stock = ?');
      values.push(data.min_stock);
    }
    if (data.active !== undefined) {
      fields.push('active = ?');
      values.push(data.active);
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);

    const query = `UPDATE products SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`;
    await pool.execute(query, values);
    
    return this.findById(id);
  }

  static async updateStock(id, quantity, type = 'SET') {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      const [products] = await connection.execute('SELECT * FROM products WHERE id = ? FOR UPDATE', [id]);
      const product = products[0];

      if (!product) {
        throw new Error('Producto no encontrado');
      }

      let newStock;
      let movementType;

      switch (type) {
        case 'ADD':
          newStock = product.stock + quantity;
          movementType = 'IN';
          break;
        case 'SUBTRACT':
          newStock = product.stock - quantity;
          movementType = 'OUT';
          if (newStock < 0) {
            throw new Error('Stock insuficiente');
          }
          break;
        case 'SET':
          newStock = quantity;
          movementType = quantity > product.stock ? 'IN' : 'OUT';
          break;
        default:
          throw new Error('Tipo de operación inválido');
      }

      await connection.execute(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, id]
      );

      // Registrar movimiento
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
    const query = 'SELECT DISTINCT category FROM products WHERE category IS NOT NULL ORDER BY category';
    const [rows] = await pool.query(query);
    return rows.map(r => r.category);
  }

  static async getProductLines() {
    const query = 'SELECT DISTINCT product_line FROM products WHERE product_line IS NOT NULL ORDER BY product_line';
    const [rows] = await pool.query(query);
    return rows.map(r => r.product_line);
  }

  static async getLowStockProducts() {
    const query = 'SELECT * FROM products WHERE stock <= min_stock AND active = true ORDER BY stock ASC';
    const [rows] = await pool.query(query);
    return rows;
  }

  static async getStats() {
    const query = `
      SELECT 
        COUNT(*) as total_products,
        SUM(CASE WHEN active = true THEN 1 ELSE 0 END) as active_products,
        SUM(CASE WHEN stock <= min_stock THEN 1 ELSE 0 END) as low_stock_products,
        SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) as out_of_stock_products,
        SUM(stock * price) as total_inventory_value
      FROM products
    `;

    const [rows] = await pool.query(query);
    return rows[0];
  }

  // Método para obtener precio según tipo de cliente
  static async getPriceForCustomerType(productId, customerType) {
    const product = await this.findById(productId);
    
    if (!product) {
      throw new Error('Producto no encontrado');
    }

    let price;
    switch (customerType) {
      case 'DISTRIBUIDOR':
        price = product.price_distributor || product.price_retail;
        break;
      case 'PETSHOP':
        price = product.price_petshop || product.price_retail;
        break;
      case 'TIENDA':
      default:
        price = product.price_retail;
        break;
    }

    return {
      ...product,
      price_applied: price,
      customer_type: customerType
    };
  }
}

module.exports = Product;
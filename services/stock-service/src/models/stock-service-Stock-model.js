const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class Stock {
  // ====================================
  // CONSULTAS DE STOCK
  // ====================================

  static async getProductStock(productId) {
    const query = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.stock as current_stock,
        p.min_stock,
        p.active,
        p.price,
        p.price_distributor,
        p.price_petshop,
        p.price_retail,
        CASE 
          WHEN p.stock = 0 THEN 'SIN_STOCK'
          WHEN p.stock <= p.min_stock THEN 'STOCK_BAJO'
          ELSE 'OK'
        END as stock_status
      FROM products p
      WHERE p.id = ?
    `;

    const [rows] = await pool.execute(query, [productId]);
    return rows[0];
  }

  static async getAllStockLevels(filters = {}) {
    let conditions = ['1=1'];
    let params = [];

    if (filters.status) {
      if (filters.status === 'low') {
        conditions.push('p.stock <= p.min_stock');
      } else if (filters.status === 'out') {
        conditions.push('p.stock = 0');
      }
    }

    if (filters.active !== undefined) {
      conditions.push('p.active = ?');
      params.push(filters.active);
    }

    const query = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.category,
        p.product_line,
        p.stock as current_stock,
        p.min_stock,
        p.active,
        CASE 
          WHEN p.stock = 0 THEN 'SIN_STOCK'
          WHEN p.stock <= p.min_stock THEN 'STOCK_BAJO'
          ELSE 'OK'
        END as stock_status,
        (SELECT COUNT(*) FROM inventory_movements WHERE product_id = p.id) as total_movements
      FROM products p
      WHERE ${conditions.join(' AND ')}
      ORDER BY p.stock ASC, p.name ASC
    `;

    const [rows] = await pool.query(query, params);
    return rows;
  }

  // ====================================
  // MOVIMIENTOS DE STOCK
  // ====================================

  static async addStock(productId, quantity, reason, userId) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      // Obtener stock actual
      const [products] = await connection.execute(
        'SELECT * FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );

      const product = products[0];
      if (!product) {
        throw new Error('Producto no encontrado');
      }

      const newStock = product.stock + parseInt(quantity);

      // Actualizar stock
      await connection.execute(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, productId]
      );

      // Registrar movimiento
      const movementId = generateUUID();
      await connection.execute(
        `INSERT INTO inventory_movements 
         (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id)
         VALUES (?, ?, 'IN', ?, ?, ?, ?, ?)`,
        [movementId, productId, quantity, product.stock, newStock, reason || 'Entrada de stock', userId]
      );

      await connection.commit();

      return {
        product_id: productId,
        previous_stock: product.stock,
        new_stock: newStock,
        quantity_added: quantity,
        movement_id: movementId
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async subtractStock(productId, quantity, reason, userId) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      // Obtener stock actual
      const [products] = await connection.execute(
        'SELECT * FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );

      const product = products[0];
      if (!product) {
        throw new Error('Producto no encontrado');
      }

      if (product.stock < quantity) {
        throw new Error(`Stock insuficiente. Disponible: ${product.stock}, Solicitado: ${quantity}`);
      }

      const newStock = product.stock - parseInt(quantity);

      // Actualizar stock
      await connection.execute(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, productId]
      );

      // Registrar movimiento
      const movementId = generateUUID();
      await connection.execute(
        `INSERT INTO inventory_movements 
         (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id)
         VALUES (?, ?, 'OUT', ?, ?, ?, ?, ?)`,
        [movementId, productId, quantity, product.stock, newStock, reason || 'Salida de stock', userId]
      );

      await connection.commit();

      return {
        product_id: productId,
        previous_stock: product.stock,
        new_stock: newStock,
        quantity_subtracted: quantity,
        movement_id: movementId
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async setStock(productId, quantity, reason, userId) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      // Obtener stock actual
      const [products] = await connection.execute(
        'SELECT * FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );

      const product = products[0];
      if (!product) {
        throw new Error('Producto no encontrado');
      }

      const newStock = parseInt(quantity);
      const difference = newStock - product.stock;
      const movementType = difference >= 0 ? 'IN' : 'OUT';

      // Actualizar stock
      await connection.execute(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, productId]
      );

      // Registrar movimiento
      const movementId = generateUUID();
      await connection.execute(
        `INSERT INTO inventory_movements 
         (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [movementId, productId, movementType, Math.abs(difference), product.stock, newStock, reason || 'Ajuste de stock', userId]
      );

      await connection.commit();

      return {
        product_id: productId,
        previous_stock: product.stock,
        new_stock: newStock,
        difference: difference,
        movement_id: movementId
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // ====================================
  // RESERVAS DE STOCK (Para órdenes)
  // ====================================

  static async reserveStock(items, orderId, userId) {
    const connection = await pool.getConnection();
    const results = [];
    
    try {
      await connection.beginTransaction();

      for (const item of items) {
        const { product_id, quantity } = item;

        // Verificar stock disponible
        const [products] = await connection.execute(
          'SELECT * FROM products WHERE id = ? FOR UPDATE',
          [product_id]
        );

        const product = products[0];
        if (!product) {
          throw new Error(`Producto ${product_id} no encontrado`);
        }

        if (!product.active) {
          throw new Error(`Producto ${product.name} no está activo`);
        }

        if (product.stock < quantity) {
          throw new Error(`Stock insuficiente para ${product.name}. Disponible: ${product.stock}, Solicitado: ${quantity}`);
        }

        // Descontar stock
        const newStock = product.stock - quantity;
        await connection.execute(
          'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
          [newStock, product_id]
        );

        // Registrar movimiento
        const movementId = generateUUID();
        await connection.execute(
          `INSERT INTO inventory_movements 
           (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id, order_id)
           VALUES (?, ?, 'OUT', ?, ?, ?, ?, ?, ?)`,
          [movementId, product_id, quantity, product.stock, newStock, `Reserva para orden ${orderId}`, userId, orderId]
        );

        results.push({
          product_id,
          product_name: product.name,
          previous_stock: product.stock,
          new_stock: newStock,
          quantity_reserved: quantity,
          movement_id: movementId
        });
      }

      await connection.commit();
      return results;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async releaseStock(items, orderId, userId, reason) {
    const connection = await pool.getConnection();
    const results = [];
    
    try {
      await connection.beginTransaction();

      for (const item of items) {
        const { product_id, quantity } = item;

        // Obtener producto
        const [products] = await connection.execute(
          'SELECT * FROM products WHERE id = ? FOR UPDATE',
          [product_id]
        );

        const product = products[0];
        if (!product) {
          console.warn(`⚠️ Producto ${product_id} no encontrado al liberar stock`);
          continue;
        }

        // Devolver stock
        const newStock = product.stock + quantity;
        await connection.execute(
          'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
          [newStock, product_id]
        );

        // Registrar movimiento
        const movementId = generateUUID();
        await connection.execute(
          `INSERT INTO inventory_movements 
           (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id, order_id)
           VALUES (?, ?, 'IN', ?, ?, ?, ?, ?, ?)`,
          [movementId, product_id, quantity, product.stock, newStock, reason || `Liberación de stock de orden ${orderId}`, userId, orderId]
        );

        results.push({
          product_id,
          product_name: product.name,
          previous_stock: product.stock,
          new_stock: newStock,
          quantity_released: quantity,
          movement_id: movementId
        });
      }

      await connection.commit();
      return results;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // ====================================
  // HISTORIAL Y REPORTES
  // ====================================

  static async getMovementHistory(productId, filters = {}) {
    let conditions = ['product_id = ?'];
    let params = [productId];

    if (filters.type) {
      conditions.push('type = ?');
      params.push(filters.type);
    }

    if (filters.start_date) {
      conditions.push('created_at >= ?');
      params.push(filters.start_date);
    }

    if (filters.end_date) {
      conditions.push('created_at <= ?');
      params.push(filters.end_date);
    }

    const query = `
      SELECT 
        im.*,
        u.email as user_email,
        o.order_number
      FROM inventory_movements im
      LEFT JOIN users u ON im.user_id = u.id
      LEFT JOIN orders o ON im.order_id = o.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY im.created_at DESC
      LIMIT 100
    `;

    const [rows] = await pool.query(query, params);
    return rows;
  }

  static async getStockStats() {
    const query = `
      SELECT 
        COUNT(*) as total_products,
        SUM(stock) as total_units,
        SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) as out_of_stock_count,
        SUM(CASE WHEN stock <= min_stock AND stock > 0 THEN 1 ELSE 0 END) as low_stock_count,
        SUM(CASE WHEN stock > min_stock THEN 1 ELSE 0 END) as healthy_stock_count,
        SUM(stock * price_retail) as total_inventory_value
      FROM products
      WHERE active = true
    `;

    const [rows] = await pool.query(query);
    return rows[0];
  }

  static async getLowStockProducts() {
    const query = `
      SELECT 
        id,
        sku,
        name,
        stock as current_stock,
        min_stock,
        (min_stock - stock) as units_needed
      FROM products
      WHERE stock <= min_stock AND active = true
      ORDER BY stock ASC, name ASC
    `;

    const [rows] = await pool.query(query);
    return rows;
  }
}

module.exports = Stock;
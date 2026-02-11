const db = require('../config/database');

class Stock {
  // ==========================================
  // CONSULTAS DE STOCK
  // ==========================================

  /**
   * Obtener stock de un producto específico
   */
  static async getProductStock(productId) {
    try {
      const [rows] = await db.query(
        `SELECT 
          p.id,
          p.sku,
          p.name,
          p.category,
          p.product_line,
          p.stock as current_stock,
          p.min_stock,
          p.active,
          CASE 
            WHEN p.stock = 0 THEN 'OUT_OF_STOCK'
            WHEN p.stock <= p.min_stock THEN 'LOW_STOCK'
            ELSE 'OK'
          END as status
        FROM products p
        WHERE p.id = ?`,
        [productId]
      );

      return rows[0] || null;
    } catch (error) {
      console.error('Error getting product stock:', error);
      throw error;
    }
  }

  /**
   * Obtener todos los niveles de stock con filtros
   */
  static async getAllStockLevels(filters = {}) {
    try {
      let query = `
        SELECT 
          p.id,
          p.sku,
          p.name,
          p.category,
          p.product_line,
          p.weight,
          p.aroma,
          p.price_distributor,
          p.price_petshop,
          p.price_retail,
          p.stock as current_stock,
          p.min_stock,
          p.active,
          p.description,
          CASE 
            WHEN p.stock = 0 THEN 'OUT_OF_STOCK'
            WHEN p.stock <= p.min_stock THEN 'LOW_STOCK'
            ELSE 'OK'
          END as status,
          p.created_at,
          p.updated_at
        FROM products p
        WHERE 1=1
      `;

      const params = [];

      if (filters.status === 'low') {
        query += ` AND p.stock <= p.min_stock`;
      }

      if (filters.active !== undefined) {
        query += ` AND p.active = ?`;
        params.push(filters.active);
      }

      if (filters.category) {
        query += ` AND p.category = ?`;
        params.push(filters.category);
      }

      if (filters.product_line) {
        query += ` AND p.product_line = ?`;
        params.push(filters.product_line);
      }

      query += ` ORDER BY p.name ASC`;

      const [rows] = await db.query(query, params);
      return rows;
    } catch (error) {
      console.error('Error getting stock levels:', error);
      throw error;
    }
  }

  /**
   * Verificar disponibilidad de stock para múltiples productos
   */
  static async checkAvailability(items) {
    try {
      const results = [];

      for (const item of items) {
        const [rows] = await db.query(
          `SELECT id, sku, name, stock, min_stock, active 
           FROM products 
           WHERE id = ?`,
          [item.product_id]
        );

        const product = rows[0];

        if (!product) {
          results.push({
            product_id: item.product_id,
            requested: item.quantity,
            available: false,
            available_stock: 0,
            error: 'Producto no encontrado'
          });
          continue;
        }

        if (!product.active) {
          results.push({
            product_id: item.product_id,
            product_name: product.name,
            requested: item.quantity,
            available: false,
            available_stock: product.stock,
            error: 'Producto inactivo'
          });
          continue;
        }

        const available = product.stock >= item.quantity;

        results.push({
          product_id: item.product_id,
          product_name: product.name,
          sku: product.sku,
          requested: item.quantity,
          available_stock: product.stock,
          available: available,
          ...(available ? {} : { error: `Stock insuficiente. Disponible: ${product.stock}` })
        });
      }

      return results;
    } catch (error) {
      console.error('Error checking availability:', error);
      throw error;
    }
  }

  // ==========================================
  // MOVIMIENTOS DE STOCK
  // ==========================================

  /**
   * Agregar stock (entrada)
   */
  static async addStock(productId, quantity, reason, userId) {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      // Obtener stock actual
      const [products] = await connection.query(
        'SELECT id, name, stock FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );

      if (products.length === 0) {
        throw new Error('Producto no encontrado');
      }

      const product = products[0];
      const previousStock = product.stock;
      const newStock = previousStock + quantity;

      // Actualizar stock
      await connection.query(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, productId]
      );

      // Registrar movimiento
      await connection.query(
        `INSERT INTO stock_movements 
         (product_id, type, quantity, previous_stock, new_stock, reason, user_id) 
         VALUES (?, 'IN', ?, ?, ?, ?, ?)`,
        [productId, quantity, previousStock, newStock, reason || 'Entrada de stock', userId]
      );

      await connection.commit();

      console.log(`📈 Stock agregado: ${product.name} (${previousStock} → ${newStock})`);

      return {
        product_id: productId,
        product_name: product.name,
        previous_stock: previousStock,
        quantity_added: quantity,
        new_stock: newStock
      };
    } catch (error) {
      await connection.rollback();
      console.error('Error adding stock:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Restar stock (salida)
   */
  static async subtractStock(productId, quantity, reason, userId) {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      // Obtener stock actual
      const [products] = await connection.query(
        'SELECT id, name, stock FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );

      if (products.length === 0) {
        throw new Error('Producto no encontrado');
      }

      const product = products[0];
      const previousStock = product.stock;

      if (previousStock < quantity) {
        throw new Error(`Stock insuficiente. Disponible: ${previousStock}, Solicitado: ${quantity}`);
      }

      const newStock = previousStock - quantity;

      // Actualizar stock
      await connection.query(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, productId]
      );

      // Registrar movimiento
      await connection.query(
        `INSERT INTO stock_movements 
         (product_id, type, quantity, previous_stock, new_stock, reason, user_id) 
         VALUES (?, 'OUT', ?, ?, ?, ?, ?)`,
        [productId, quantity, previousStock, newStock, reason || 'Salida de stock', userId]
      );

      await connection.commit();

      console.log(`📉 Stock restado: ${product.name} (${previousStock} → ${newStock})`);

      return {
        product_id: productId,
        product_name: product.name,
        previous_stock: previousStock,
        quantity_subtracted: quantity,
        new_stock: newStock
      };
    } catch (error) {
      await connection.rollback();
      console.error('Error subtracting stock:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Establecer stock (ajuste directo)
   */
  static async setStock(productId, quantity, reason, userId) {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      // Obtener stock actual
      const [products] = await connection.query(
        'SELECT id, name, stock FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );

      if (products.length === 0) {
        throw new Error('Producto no encontrado');
      }

      const product = products[0];
      const previousStock = product.stock;
      const newStock = quantity;

      // Actualizar stock
      await connection.query(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, productId]
      );

      // Registrar movimiento
      await connection.query(
        `INSERT INTO stock_movements 
         (product_id, type, quantity, previous_stock, new_stock, reason, user_id) 
         VALUES (?, 'ADJUSTMENT', ?, ?, ?, ?, ?)`,
        [productId, Math.abs(newStock - previousStock), previousStock, newStock, reason || 'Ajuste de stock', userId]
      );

      await connection.commit();

      console.log(`📝 Stock ajustado: ${product.name} (${previousStock} → ${newStock})`);

      return {
        product_id: productId,
        product_name: product.name,
        previous_stock: previousStock,
        new_stock: newStock,
        difference: newStock - previousStock
      };
    } catch (error) {
      await connection.rollback();
      console.error('Error setting stock:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  // ==========================================
  // RESERVAS DE STOCK
  // ==========================================

  /**
   * Reservar stock para una orden
   */
  static async reserveStock(items, orderId, userId) {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      const results = [];

      for (const item of items) {
        // Obtener producto con lock
        const [products] = await connection.query(
          'SELECT id, name, stock FROM products WHERE id = ? FOR UPDATE',
          [item.product_id]
        );

        if (products.length === 0) {
          throw new Error(`Producto no encontrado: ${item.product_id}`);
        }

        const product = products[0];
        const previousStock = product.stock;

        if (previousStock < item.quantity) {
          throw new Error(`Stock insuficiente para ${product.name}. Disponible: ${previousStock}, Solicitado: ${item.quantity}`);
        }

        const newStock = previousStock - item.quantity;

        // Actualizar stock
        await connection.query(
          'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
          [newStock, item.product_id]
        );

        // Registrar movimiento de reserva
        await connection.query(
          `INSERT INTO stock_movements 
           (product_id, type, quantity, previous_stock, new_stock, reason, order_id, user_id) 
           VALUES (?, 'RESERVATION', ?, ?, ?, ?, ?, ?)`,
          [item.product_id, item.quantity, previousStock, newStock, `Reserva para orden`, orderId, userId]
        );

        results.push({
          product_id: item.product_id,
          product_name: product.name,
          previous_stock: previousStock,
          quantity_reserved: item.quantity,
          new_stock: newStock
        });

        console.log(`🔒 Stock reservado: ${product.name} (${previousStock} → ${newStock}) - Orden: ${orderId}`);
      }

      await connection.commit();

      return {
        order_id: orderId,
        items: results,
        reserved_at: new Date()
      };
    } catch (error) {
      await connection.rollback();
      console.error('Error reserving stock:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Liberar stock de una orden
   */
  static async releaseStock(items, orderId, userId, reason) {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      const results = [];

      for (const item of items) {
        // Obtener producto con lock
        const [products] = await connection.query(
          'SELECT id, name, stock FROM products WHERE id = ? FOR UPDATE',
          [item.product_id]
        );

        if (products.length === 0) {
          console.warn(`⚠️ Producto no encontrado al liberar: ${item.product_id}`);
          continue;
        }

        const product = products[0];
        const previousStock = product.stock;
        const newStock = previousStock + item.quantity;

        // Actualizar stock
        await connection.query(
          'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
          [newStock, item.product_id]
        );

        // Registrar movimiento de liberación
        await connection.query(
          `INSERT INTO stock_movements 
           (product_id, type, quantity, previous_stock, new_stock, reason, order_id, user_id) 
           VALUES (?, 'RELEASE', ?, ?, ?, ?, ?, ?)`,
          [item.product_id, item.quantity, previousStock, newStock, reason || `Liberación de orden`, orderId, userId]
        );

        results.push({
          product_id: item.product_id,
          product_name: product.name,
          previous_stock: previousStock,
          quantity_released: item.quantity,
          new_stock: newStock
        });

        console.log(`🔓 Stock liberado: ${product.name} (${previousStock} → ${newStock}) - Orden: ${orderId}`);
      }

      await connection.commit();

      return {
        order_id: orderId,
        items: results,
        released_at: new Date()
      };
    } catch (error) {
      await connection.rollback();
      console.error('Error releasing stock:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  // ==========================================
  // HISTORIAL Y REPORTES
  // ==========================================

  /**
   * Obtener historial de movimientos de un producto
   */
  static async getMovementHistory(productId, filters = {}) {
    try {
      let query = `
        SELECT 
          sm.*,
          p.name as product_name,
          p.sku
        FROM stock_movements sm
        JOIN products p ON sm.product_id = p.id
        WHERE sm.product_id = ?
      `;

      const params = [productId];

      if (filters.type) {
        query += ` AND sm.type = ?`;
        params.push(filters.type);
      }

      if (filters.start_date) {
        query += ` AND sm.created_at >= ?`;
        params.push(filters.start_date);
      }

      if (filters.end_date) {
        query += ` AND sm.created_at <= ?`;
        params.push(filters.end_date);
      }

      query += ` ORDER BY sm.created_at DESC`;

      if (filters.limit) {
        query += ` LIMIT ?`;
        params.push(parseInt(filters.limit));
      }

      if (filters.offset) {
        query += ` OFFSET ?`;
        params.push(parseInt(filters.offset));
      }

      const [rows] = await db.query(query, params);
      
      return {
        movements: rows,
        total: rows.length
      };
    } catch (error) {
      console.error('Error getting movement history:', error);
      throw error;
    }
  }

  /**
   * Obtener estadísticas de stock
   */
  static async getStockStats() {
    try {
      const [stats] = await db.query(`
        SELECT 
          COUNT(*) as total_products,
          COUNT(CASE WHEN stock = 0 THEN 1 END) as out_of_stock,
          COUNT(CASE WHEN stock > 0 AND stock <= min_stock THEN 1 END) as low_stock,
          COUNT(CASE WHEN stock > min_stock THEN 1 END) as ok_stock,
          SUM(stock) as total_units,
          AVG(stock) as avg_stock
        FROM products
        WHERE active = 1
      `);

      return stats[0];
    } catch (error) {
      console.error('Error getting stock stats:', error);
      throw error;
    }
  }

  /**
   * Obtener productos con stock bajo
   */
  static async getLowStockProducts() {
    try {
      const [rows] = await db.query(`
        SELECT 
          id,
          sku,
          name,
          category,
          stock as current_stock,
          min_stock,
          (min_stock - stock) as units_needed
        FROM products
        WHERE active = 1 
          AND stock <= min_stock
        ORDER BY stock ASC
      `);

      return rows;
    } catch (error) {
      console.error('Error getting low stock products:', error);
      throw error;
    }
  }

  /**
   * Obtener alertas de stock
   */
  static async getStockAlerts() {
    try {
      const [rows] = await db.query(`
        SELECT 
          id,
          sku,
          name,
          category,
          stock as current_stock,
          min_stock,
          CASE 
            WHEN stock = 0 THEN 'CRITICAL'
            WHEN stock <= min_stock THEN 'WARNING'
          END as severity
        FROM products
        WHERE active = 1 
          AND stock <= min_stock
        ORDER BY stock ASC, min_stock DESC
      `);

      return rows;
    } catch (error) {
      console.error('Error getting stock alerts:', error);
      throw error;
    }
  }
}

module.exports = Stock;
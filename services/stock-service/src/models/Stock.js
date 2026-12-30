const pool = require('../config/database');
const crypto = require('crypto');
const axios = require('axios');

function generateUUID() {
  return crypto.randomUUID();
}

// ─── Cliente para descontar insumos en factory-service ───────────────────────
async function consumeRawMaterials(productId, quantity, userId) {
  const factoryUrl = process.env.FACTORY_SERVICE_URL || 'http://localhost:3004';
  try {
    // 1. Obtener receta del producto
    const recipeRes = await axios.get(
      `${factoryUrl}/api/raw-materials/recipe/${productId}`,
      { timeout: 5000, headers: { 'x-internal-service': 'stock-service', 'x-internal-service-token': process.env.INTERNAL_SERVICE_TOKEN } }
    );
    const recipe = recipeRes.data?.data || [];
    if (!recipe.length) {
      console.log(`[STOCK] Sin receta para producto ${productId} — no se descuentan insumos`);
      return { skipped: true };
    }

    // 2. Calcular consumo total = receta × cantidad de unidades cargadas
    const items = recipe.map(ingredient => ({
      raw_material_id: ingredient.id,
      quantity: Math.round(parseFloat(ingredient.quantity) * parseInt(quantity) * 100) / 100
    }));

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[STOCK] Consumiendo insumos por ${quantity} uds de producto ${productId}:`);
      items.forEach(i => console.log(`  → ${i.raw_material_id}: -${i.quantity}`));
    }

    // 3. Llamar al endpoint de consumo en factory-service
    await axios.post(
      `${factoryUrl}/api/raw-materials/consume`,
      { items, reason: `Carga de producto al inventario — ${quantity} unidades`, user_id: userId },
      { timeout: 10000, headers: { 'x-internal-service': 'stock-service', 'x-internal-service-token': process.env.INTERNAL_SERVICE_TOKEN } }
    );

    return { consumed: items };
  } catch (err) {
    // No bloqueamos la carga de stock si factory no está disponible
    console.warn(`[STOCK] No se pudo descontar insumos:`, err.message);
    return { error: err.message };
  }
}

class Stock {
  static async getProductStock(productId) {
    const [rows] = await pool.execute(
      `SELECT 
         p.id, p.sku, p.name, p.stock as current_stock, p.min_stock, p.active,
         p.price, p.price_distributor, p.price_petshop, p.price_retail,
         CASE 
           WHEN p.stock = 0 THEN 'SIN_STOCK'
           WHEN p.stock <= p.min_stock THEN 'STOCK_BAJO'
           ELSE 'OK'
         END as stock_status
       FROM products p WHERE p.id = ?`,
      [productId]
    );
    return rows[0];
  }

  // ─── CHECK AVAILABILITY ───────────────────────────────────────────────────
  // Verifica si hay stock suficiente para una lista de items.
  // No modifica nada — solo consulta. Usado por el order-service antes de crear
  // una orden para dar feedback al vendedor si no hay stock.
  static async checkAvailability(items) {
    const results = [];
    for (const item of items) {
      const { product_id, quantity } = item;
      const [rows] = await pool.execute(
        `SELECT id, name, sku, stock, min_stock, active FROM products WHERE id = ?`,
        [product_id]
      );
      const product = rows[0];
      if (!product) {
        results.push({ product_id, available: false, error: 'Producto no encontrado' });
        continue;
      }
      results.push({
        product_id,
        product_name:    product.name,
        sku:             product.sku,
        available:       product.active && product.stock >= quantity,
        available_stock: product.stock,
        requested:       quantity,
        active:          product.active
      });
    }
    return results;
  }

  static async getAllStockLevels(filters = {}) {
    let conditions = ['1=1'];
    let params = [];

    if (filters.status === 'low') conditions.push('p.stock <= p.min_stock');
    else if (filters.status === 'out') conditions.push('p.stock = 0');

    if (filters.active !== undefined) {
      conditions.push('p.active = ?');
      params.push(filters.active);
    }

    const [rows] = await pool.query(
      `SELECT p.id, p.sku, p.name, p.category, p.product_line,
              p.stock as current_stock, p.min_stock, p.active,
              CASE 
                WHEN p.stock = 0 THEN 'SIN_STOCK'
                WHEN p.stock <= p.min_stock THEN 'STOCK_BAJO'
                ELSE 'OK'
              END as stock_status,
              (SELECT COUNT(*) FROM inventory_movements WHERE product_id = p.id) as total_movements
       FROM products p
       WHERE ${conditions.join(' AND ')}
       ORDER BY p.stock ASC, p.name ASC`,
      params
    );
    return rows;
  }

  // ─── CARGA DE STOCK (sube producto terminado → descuenta insumos) ────────────
  static async addStock(productId, quantity, reason, userId) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [products] = await connection.execute(
        'SELECT * FROM products WHERE id = ? FOR UPDATE', [productId]
      );
      const product = products[0];
      if (!product) throw new Error('Producto no encontrado');

      const newStock   = product.stock + parseInt(quantity);
      const movementId = generateUUID();

      await connection.execute(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, productId]
      );
      await connection.execute(
        `INSERT INTO inventory_movements 
         (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id)
         VALUES (?, ?, 'IN', ?, ?, ?, ?, ?)`,
        [movementId, productId, quantity, product.stock, newStock, reason || 'Entrada de stock', userId]
      );

      await connection.commit();

      // ✅ Descontar insumos DESPUÉS del commit (no bloquea si falla)
      const rawResult = await consumeRawMaterials(productId, quantity, userId);

      return {
        product_id:      productId,
        product_name:    product.name,
        previous_stock:  product.stock,
        new_stock:       newStock,
        quantity_added:  quantity,
        movement_id:     movementId,
        raw_materials:   rawResult   // info del descuento de insumos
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

      const [products] = await connection.execute(
        'SELECT * FROM products WHERE id = ? FOR UPDATE', [productId]
      );
      const product = products[0];
      if (!product) throw new Error('Producto no encontrado');
      if (product.stock < quantity) throw new Error(`Stock insuficiente. Disponible: ${product.stock}, Solicitado: ${quantity}`);

      const newStock   = product.stock - parseInt(quantity);
      const movementId = generateUUID();

      await connection.execute(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, productId]
      );
      await connection.execute(
        `INSERT INTO inventory_movements 
         (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id)
         VALUES (?, ?, 'OUT', ?, ?, ?, ?, ?)`,
        [movementId, productId, quantity, product.stock, newStock, reason || 'Salida de stock', userId]
      );

      await connection.commit();
      return { product_id: productId, previous_stock: product.stock, new_stock: newStock, quantity_subtracted: quantity, movement_id: movementId };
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

      const [products] = await connection.execute(
        'SELECT * FROM products WHERE id = ? FOR UPDATE', [productId]
      );
      const product = products[0];
      if (!product) throw new Error('Producto no encontrado');

      const newStock     = parseInt(quantity);
      const difference   = newStock - product.stock;
      const movementType = difference >= 0 ? 'IN' : 'OUT';
      const movementId   = generateUUID();

      await connection.execute(
        'UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?',
        [newStock, productId]
      );
      await connection.execute(
        `INSERT INTO inventory_movements 
         (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [movementId, productId, movementType, Math.abs(difference), product.stock, newStock, reason || 'Ajuste de stock', userId]
      );

      await connection.commit();

      // Si el ajuste sube el stock, también descontamos insumos
      let rawResult = null;
      if (difference > 0) {
        rawResult = await consumeRawMaterials(productId, difference, userId);
      }

      return { product_id: productId, previous_stock: product.stock, new_stock: newStock, difference, movement_id: movementId, raw_materials: rawResult };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Reserva stock al vender — descuenta producto terminado Y descuenta insumos
  // Flujo: vendedor vende 1 Lavanda 4kg → stock baja 1 → insumos: -1 bolsa lavanda 4kg, -4kg piedra
  static async reserveStock(items, orderId, userId) {
    const connection = await pool.getConnection();
    const results = [];
    try {
      await connection.beginTransaction();

      for (const item of items) {
        const { product_id, quantity } = item;
        const [products] = await connection.execute(
          'SELECT * FROM products WHERE id = ? FOR UPDATE', [product_id]
        );
        const product = products[0];
        if (!product)         throw new Error(`Producto ${product_id} no encontrado`);
        if (!product.active)  throw new Error(`Producto ${product.name} no está activo`);
        if (product.stock < quantity) throw new Error(`Stock insuficiente para ${product.name}. Disponible: ${product.stock}, Solicitado: ${quantity}`);

        const newStock = product.stock - quantity;
        await connection.execute('UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?', [newStock, product_id]);

        const movementId = generateUUID();
        await connection.execute(
          `INSERT INTO inventory_movements 
           (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id)
           VALUES (?, ?, 'OUT', ?, ?, ?, ?, ?)`,
          [movementId, product_id, quantity, product.stock, newStock, `Venta — orden ${orderId}`, userId || null]
        );
        results.push({ product_id, product_name: product.name, previous_stock: product.stock, new_stock: newStock, quantity_reserved: quantity });
      }

      await connection.commit();

      // ── Descontar insumos DESPUÉS del commit (no bloquea la venta si falla) ──
      for (const item of items) {
        const rawResult = await consumeRawMaterials(item.product_id, item.quantity, userId);
        const res = results.find(r => r.product_id === item.product_id);
        if (res) res.raw_materials = rawResult;
      }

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
        const [products] = await connection.execute(
          'SELECT * FROM products WHERE id = ? FOR UPDATE', [product_id]
        );
        const product = products[0];
        if (!product) { console.warn(`⚠️ Producto ${product_id} no encontrado al liberar stock`); continue; }

        const newStock = product.stock + quantity;
        await connection.execute('UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?', [newStock, product_id]);

        const movementId = generateUUID();
        await connection.execute(
          `INSERT INTO inventory_movements 
           (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id)
           VALUES (?, ?, 'IN', ?, ?, ?, ?, ?)`,
          [movementId, product_id, quantity, product.stock, newStock, reason || `Liberación de stock de orden ${orderId}`, userId || null]
        );
        results.push({ product_id, product_name: product.name, previous_stock: product.stock, new_stock: newStock, quantity_released: quantity });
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

  static async getMovementHistory(productId, filters = {}) {
    let conditions = ['product_id = ?'];
    let params = [productId];

    if (filters.type)       { conditions.push('type = ?');          params.push(filters.type); }
    if (filters.start_date) { conditions.push('created_at >= ?');   params.push(filters.start_date); }
    if (filters.end_date)   { conditions.push('created_at <= ?');   params.push(filters.end_date); }

    const [rows] = await pool.query(
      `SELECT im.*, u.email as user_email, o.order_number
       FROM inventory_movements im
       LEFT JOIN users u ON im.user_id = u.id
       LEFT JOIN orders o ON im.order_id = o.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY im.created_at DESC
       LIMIT 100`,
      params
    );
    return rows;
  }

  static async getStockStats() {
    const [rows] = await pool.query(
      `SELECT 
         COUNT(*) as total_products,
         SUM(stock) as total_units,
         SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) as out_of_stock_count,
         SUM(CASE WHEN stock <= min_stock AND stock > 0 THEN 1 ELSE 0 END) as low_stock_count,
         SUM(CASE WHEN stock > min_stock THEN 1 ELSE 0 END) as healthy_stock_count,
         SUM(stock * price_retail) as total_inventory_value
       FROM products WHERE active = true`
    );
    return rows[0];
  }

  static async getLowStockProducts() {
    const [rows] = await pool.query(
      `SELECT id, sku, name, stock as current_stock, min_stock, (min_stock - stock) as units_needed
       FROM products WHERE stock <= min_stock AND active = true ORDER BY stock ASC, name ASC`
    );
    return rows;
  }

  static async getStockAlerts() {
    const [rows] = await pool.query(
      `SELECT id, sku, name, category, stock as current_stock, min_stock,
              CASE WHEN stock = 0 THEN 'CRITICAL' WHEN stock <= min_stock THEN 'WARNING' END as severity
       FROM products WHERE active = 1 AND stock <= min_stock ORDER BY stock ASC, min_stock DESC`
    );
    return rows;
  }
}

module.exports = Stock;
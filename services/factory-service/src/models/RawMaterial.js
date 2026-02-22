const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class RawMaterial {
  // ====================================
  // CONSULTAS
  // ====================================

  static async findById(id) {
    const [rows] = await pool.execute(
      'SELECT * FROM raw_materials WHERE id = ?', [id]
    );
    return rows[0] || null;
  }

  static async findBySku(sku) {
    const [rows] = await pool.execute(
      'SELECT * FROM raw_materials WHERE sku = ?', [sku]
    );
    return rows[0] || null;
  }

  static async list({ category, active, low_stock } = {}) {
    let query = `
      SELECT *,
        -- disponible siempre calculado como producido - consumido
        (produced - consumed) AS disponible,
        CASE 
          WHEN stock = 0            THEN 'SIN_STOCK'
          WHEN stock <= min_stock   THEN 'STOCK_BAJO'
          ELSE 'OK'
        END as stock_status
      FROM raw_materials WHERE 1=1
    `;
    const params = [];

    if (category)             { query += ' AND category = ?';       params.push(category); }
    if (active !== undefined) { query += ' AND active = ?';         params.push(active); }
    if (low_stock === true)   { query += ' AND stock <= min_stock'; }

    query += ' ORDER BY category, name';
    const [rows] = await pool.query(query, params);
    return rows;
  }

  static async getRecipeForProduct(productId) {
    const [rows] = await pool.query(
      `SELECT pr.quantity, rm.*
       FROM product_recipes pr
       JOIN raw_materials rm ON pr.raw_material_id = rm.id
       WHERE pr.product_id = ? AND rm.active = TRUE`,
      [productId]
    );
    return rows;
  }

  // ====================================
  // MOVIMIENTOS
  // ====================================

  // Entrada de insumos desde proveedor — suma a stock Y a produced
  static async addStock(id, quantity, reason, userId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [rows] = await connection.execute(
        'SELECT * FROM raw_materials WHERE id = ? FOR UPDATE', [id]
      );
      const rm = rows[0];
      if (!rm) throw new Error('Insumo no encontrado');

      const qty           = Math.round(parseFloat(quantity) * 100) / 100;
      const previousStock = Math.round(parseFloat(rm.stock)    * 100) / 100;
      const prevProduced  = Math.round(parseFloat(rm.produced) * 100) / 100;
      const newStock      = Math.round((previousStock + qty) * 100) / 100;
      const newProduced   = Math.round((prevProduced  + qty) * 100) / 100;

      await connection.execute(
        'UPDATE raw_materials SET stock = ?, produced = ?, updated_at = NOW() WHERE id = ?',
        [newStock, newProduced, id]
      );
      await connection.execute(
        `INSERT INTO raw_material_movements 
         (id, raw_material_id, type, quantity, previous_stock, new_stock, reason, user_id)
         VALUES (?, ?, 'IN', ?, ?, ?, ?, ?)`,
        [generateUUID(), id, qty, previousStock, newStock, reason || 'Entrada de insumo', userId]
      );

      await connection.commit();
      return {
        id,
        previous_stock: previousStock, new_stock: newStock,
        produced: newProduced,
        quantity_added: qty
      };
    } catch (err) {
      await connection.rollback(); throw err;
    } finally {
      connection.release();
    }
  }

  // Consume insumos — resta de stock Y suma a consumed
  // Usado al: (1) cargar stock de producto terminado, (2) vender producto
  // items = [{ raw_material_id, quantity }]
  static async consumeForProduction(items, productionOrderId, userId, connection) {
    const ownConnection = !connection;
    if (ownConnection) connection = await pool.getConnection();

    const results = [];
    const alerts  = [];

    try {
      if (ownConnection) await connection.beginTransaction();

      for (const item of items) {
        const [rows] = await connection.execute(
          'SELECT * FROM raw_materials WHERE id = ? FOR UPDATE',
          [item.raw_material_id]
        );
        const rm = rows[0];
        if (!rm) throw new Error(`Insumo ${item.raw_material_id} no encontrado`);

        const previousStock  = Math.round(parseFloat(rm.stock)    * 100) / 100;
        const prevConsumed   = Math.round(parseFloat(rm.consumed)  * 100) / 100;
        const toConsume      = Math.round(parseFloat(item.quantity) * 100) / 100;
        const newStock       = Math.round((previousStock - toConsume) * 100) / 100;
        const newConsumed    = Math.round((prevConsumed  + toConsume) * 100) / 100;

        // Permitimos negativo con advertencia — no bloqueamos
        if (newStock < 0) {
          console.warn(`[INSUMOS] ⚠️ ${rm.name}: stock quedaría en ${newStock} (negativo)`);
        }

        await connection.execute(
          'UPDATE raw_materials SET stock = ?, consumed = ?, updated_at = NOW() WHERE id = ?',
          [newStock, newConsumed, rm.id]
        );
        await connection.execute(
          `INSERT INTO raw_material_movements 
           (id, raw_material_id, type, quantity, previous_stock, new_stock, reason, production_order_id, user_id)
           VALUES (?, ?, 'OUT', ?, ?, ?, ?, ?, ?)`,
          [
            generateUUID(), rm.id, toConsume, previousStock, newStock,
            `Consumo: ${productionOrderId}`,
            productionOrderId, userId
          ]
        );

        results.push({
          raw_material_id: rm.id,
          name:            rm.name,
          previous_stock:  previousStock,
          consumed:        toConsume,
          new_stock:       newStock,
          total_consumed:  newConsumed,
          produced:        parseFloat(rm.produced),
          disponible:      newStock
        });

        if (newStock <= rm.min_stock) {
          alerts.push({ id: rm.id, sku: rm.sku, name: rm.name, stock: newStock, min_stock: rm.min_stock });
        }
      }

      if (ownConnection) await connection.commit();
      return { consumed: results, alerts };
    } catch (err) {
      if (ownConnection) await connection.rollback();
      throw err;
    } finally {
      if (ownConnection) connection.release();
    }
  }

  static async create({ sku, name, category, unit, stock = 0, min_stock = 0, notes }) {
    const id = generateUUID();
    await pool.execute(
      `INSERT INTO raw_materials (id, sku, name, category, unit, stock, produced, consumed, min_stock, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [id, sku, name, category, unit, stock, stock, min_stock, notes || null]
    );
    return this.findById(id);
  }

  static async update(id, data) {
    const fields = [];
    const values = [];
    const allowed = ['name', 'category', 'unit', 'min_stock', 'active', 'notes'];
    for (const key of allowed) {
      if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
    }
    if (!fields.length) return this.findById(id);
    values.push(id);
    await pool.execute(
      `UPDATE raw_materials SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
      values
    );
    return this.findById(id);
  }

  static async getLowStock() {
    const [rows] = await pool.query(
      `SELECT *, (produced - consumed) AS disponible
       FROM raw_materials WHERE active = TRUE AND stock <= min_stock ORDER BY stock ASC`
    );
    return rows;
  }

  static async getStats() {
    const [rows] = await pool.query(
      `SELECT
         COUNT(*)                                                          as total,
         SUM(CASE WHEN stock = 0                          THEN 1 END)     as sin_stock,
         SUM(CASE WHEN stock <= min_stock AND stock > 0   THEN 1 END)     as stock_bajo,
         SUM(CASE WHEN stock >  min_stock                 THEN 1 END)     as ok,
         SUM(produced)                                                     as total_produced,
         SUM(consumed)                                                     as total_consumed
       FROM raw_materials WHERE active = TRUE`
    );
    return rows[0];
  }
}

module.exports = RawMaterial;
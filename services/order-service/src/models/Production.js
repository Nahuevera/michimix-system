const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class Production {
  static async create({ order_id, priority = 'NORMAL', notes = null }) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const productionId = generateUUID();

      const [orders] = await connection.execute(
        'SELECT * FROM orders WHERE id = ?',
        [order_id]
      );

      if (!orders[0]) throw new Error('Orden no encontrada');
      if (orders[0].status !== 'APROBADO') {
        throw new Error('Solo se pueden crear órdenes de producción para órdenes APROBADAS');
      }

      const [existing] = await connection.execute(
        'SELECT id FROM production_orders WHERE order_id = ?',
        [order_id]
      );
      if (existing[0]) throw new Error('Ya existe una orden de producción para esta orden');

      await connection.execute(
        `INSERT INTO production_orders (id, order_id, status, priority, notes)
         VALUES (?, ?, 'PENDING', ?, ?)`,
        [productionId, order_id, priority, notes]
      );

      const [orderItems] = await connection.execute(
        'SELECT * FROM order_items WHERE order_id = ?',
        [order_id]
      );

      for (const item of orderItems) {
        const itemId = generateUUID();
        await connection.execute(
          `INSERT INTO production_order_items 
           (id, production_order_id, product_id, quantity, produced_quantity, status)
           VALUES (?, ?, ?, ?, 0, 'PENDING')`,
          [itemId, productionId, item.product_id, item.quantity]
        );
      }

      await this.addLog(connection, productionId, null, 'CREATED', `Orden de producción creada con prioridad ${priority}`);

      await connection.commit();
      return await this.findById(productionId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async findById(id) {
    const [rows] = await pool.execute(
      `SELECT po.*, 
              o.order_number, o.total, o.customer_id, o.shipping_address, o.notes as order_notes,
              c.name as customer_name, c.email as customer_email, c.phone as customer_phone
       FROM production_orders po
       INNER JOIN orders o ON po.order_id = o.id
       LEFT JOIN customers c ON o.customer_id = c.id
       WHERE po.id = ?`,
      [id]
    );

    if (!rows[0]) return null;

    const [items] = await pool.execute(
      `SELECT poi.*, p.name as product_name, p.sku
       FROM production_order_items poi
       LEFT JOIN products p ON poi.product_id = p.id
       WHERE poi.production_order_id = ?`,
      [id]
    );

    return { ...rows[0], items };
  }

  static async list({ page = 1, limit = 10, status }) {
    const numPage  = parseInt(page)  || 1;
    const numLimit = parseInt(limit) || 10;
    const offset   = (numPage - 1) * numLimit;

    let conditions = [];
    let params     = [];

    if (status) {
      conditions.push('po.status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // ✅ LIMIT y OFFSET como parámetros
    const [rows] = await pool.query(
      `SELECT po.*, 
              o.order_number, o.total, o.created_at as order_created_at, o.shipping_address,
              c.name as customer_name, c.email as customer_email, c.phone as customer_phone
       FROM production_orders po
       INNER JOIN orders o ON po.order_id = o.id
       LEFT JOIN customers c ON o.customer_id = c.id
       ${whereClause}
       ORDER BY 
         CASE po.priority
           WHEN 'URGENT' THEN 1
           WHEN 'HIGH'   THEN 2
           WHEN 'NORMAL' THEN 3
           WHEN 'LOW'    THEN 4
         END,
         po.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, numLimit, offset]
    );

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM production_orders po ${whereClause}`,
      params
    );

    return {
      productionOrders: rows,
      pagination: {
        page: numPage, limit: numLimit,
        total: countResult[0].total,
        totalPages: Math.ceil(countResult[0].total / numLimit)
      }
    };
  }

  static async startProduction(id, userId = null) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [production] = await connection.execute(
        'SELECT * FROM production_orders WHERE id = ?',
        [id]
      );

      if (!production[0]) throw new Error('Orden de producción no encontrada');
      if (production[0].status !== 'PENDING') throw new Error('Solo se pueden iniciar órdenes PENDIENTES');

      await connection.execute(
        `UPDATE production_orders SET status = 'IN_PROGRESS', started_at = NOW(), updated_at = NOW() WHERE id = ?`,
        [id]
      );

      await connection.execute(
        `UPDATE production_order_items SET status = 'IN_PROGRESS' WHERE production_order_id = ?`,
        [id]
      );

      await connection.execute(
        `UPDATE orders SET status = 'PRODUCCION', updated_at = NOW() WHERE id = ?`,
        [production[0].order_id]
      );

      await this.addLog(connection, id, userId, 'STARTED', 'Producción iniciada');

      await connection.commit();
      return await this.findById(id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async completeProduction(id, userId = null) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [production] = await connection.execute(
        'SELECT * FROM production_orders WHERE id = ?',
        [id]
      );

      if (!production[0]) throw new Error('Orden de producción no encontrada');
      if (production[0].status !== 'IN_PROGRESS') throw new Error('Solo se pueden completar órdenes EN PROGRESO');

      await connection.execute(
        `UPDATE production_orders SET status = 'COMPLETED', completed_at = NOW(), updated_at = NOW() WHERE id = ?`,
        [id]
      );

      await connection.execute(
        `UPDATE production_order_items SET status = 'COMPLETED', produced_quantity = quantity WHERE production_order_id = ?`,
        [id]
      );

      await connection.execute(
        `UPDATE orders SET status = 'LISTA', updated_at = NOW() WHERE id = ?`,
        [production[0].order_id]
      );

      await this.addLog(connection, id, userId, 'COMPLETED', 'Producción completada');

      await connection.commit();
      return await this.findById(id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async getLogs(productionId) {
    const [logs] = await pool.execute(
      `SELECT pol.*, u.email as user_email
       FROM production_order_logs pol
       LEFT JOIN users u ON pol.user_id = u.id
       WHERE pol.production_order_id = ?
       ORDER BY pol.created_at DESC`,
      [productionId]
    );
    return logs;
  }

  static async addLog(connection, productionId, userId, action, notes = null) {
    const logId = generateUUID();
    await connection.execute(
      `INSERT INTO production_order_logs (id, production_order_id, user_id, action, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [logId, productionId, userId, action, notes]
    );
  }

  // ✅ CORREGIDO: método getStats() único — el duplicado fue eliminado
  // El primero era código muerto (el segundo lo pisaba silenciosamente)
  static async getStats() {
    const [rows] = await pool.execute(
      `SELECT 
         COUNT(*) as total,
         SUM(CASE WHEN status = 'PENDING'      THEN 1 ELSE 0 END) as pending,
         SUM(CASE WHEN status = 'IN_PROGRESS'  THEN 1 ELSE 0 END) as in_progress,
         SUM(CASE WHEN status = 'COMPLETED'    THEN 1 ELSE 0 END) as completed,
         SUM(CASE WHEN status = 'CANCELLED'    THEN 1 ELSE 0 END) as cancelled,
         SUM(CASE WHEN priority = 'URGENT'     THEN 1 ELSE 0 END) as urgent_count,
         AVG(
           CASE 
             WHEN status = 'COMPLETED' AND started_at IS NOT NULL AND completed_at IS NOT NULL 
             THEN TIMESTAMPDIFF(MINUTE, started_at, completed_at)
             ELSE NULL
           END
         ) as avg_production_time_minutes
       FROM production_orders
       WHERE status != 'CANCELLED'`
    );

    return {
      total_orders:              parseInt(rows[0].total)            || 0,
      pending_orders:            parseInt(rows[0].pending)          || 0,
      in_progress_orders:        parseInt(rows[0].in_progress)      || 0,
      completed_orders:          parseInt(rows[0].completed)        || 0,
      cancelled_orders:          parseInt(rows[0].cancelled)        || 0,
      urgent_orders:             parseInt(rows[0].urgent_count)     || 0,
      avg_production_time_minutes: parseFloat(rows[0].avg_production_time_minutes) || 0
    };
  }
}

module.exports = Production;
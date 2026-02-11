const pool = require('../config/database');
const axios = require('axios');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class ProductionOrder {
static async create({ order_id, priority = 'NORMAL', assigned_to, notes }) {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    // Verificar que la orden existe y está aprobada
    const [orderRows] = await connection.execute(
      `SELECT id, order_number, status FROM orders WHERE id = ?`,
      [order_id]
    );

    if (orderRows.length === 0) {
      throw new Error('La orden no existe');
    }

    const order = orderRows[0];

    if (order.status !== 'APROBADO') {
      throw new Error(`La orden debe estar APROBADA (estado actual: ${order.status})`);
    }

    const id = generateUUID();

    // Crear orden de producción
    const query = `
      INSERT INTO production_orders (id, order_id, status, priority, assigned_to, notes)
      VALUES (?, ?, 'PENDING', ?, ?, ?)
    `;

    await connection.execute(query, [
      id,
      order_id,
      priority,
      assigned_to || null,
      notes || null
    ]);

    // Obtener items de la orden
    const [orderItems] = await connection.execute(
      'SELECT * FROM order_items WHERE order_id = ?',
      [order_id]
    );

    // Crear items de producción
    for (const item of orderItems) {
      const itemId = generateUUID();
      
      await connection.execute(
        `INSERT INTO production_order_items 
         (id, production_order_id, product_id, quantity, produced_quantity, status)
         VALUES (?, ?, ?, ?, 0, 'PENDING')`,
        [itemId, id, item.product_id, item.quantity]
      );
    }

    await connection.commit();
    
    console.log(`✅ Production order created with ID: ${id}`); // LOG ADICIONAL
    
    // ✅ IMPORTANTE: Devolver el objeto completo
    const production = await this.findById(id);
    console.log(`✅ Returning production:`, production?.id); // LOG ADICIONAL
    return production;
    
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

 static async findById(id) {
  const query = `
    SELECT po.*, 
           o.order_number, o.total, o.customer_id, o.shipping_address, o.notes as order_notes,
           c.name as customer_name, 
           c.email as customer_email,
           c.phone as customer_phone
    FROM production_orders po
    INNER JOIN orders o ON po.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    WHERE po.id = ?
  `;

  const [rows] = await pool.execute(query, [id]);
  
  if (!rows[0]) return null;

  // ✅ IMPORTANTE: Obtener items
  const itemsQuery = `
    SELECT poi.*, 
           p.name as product_name, 
           p.sku
    FROM production_order_items poi
    LEFT JOIN products p ON poi.product_id = p.id
    WHERE poi.production_order_id = ?
  `;

  const [items] = await pool.execute(itemsQuery, [id]);
  
  return {
    ...rows[0],
    items // ✅ Incluir los items
  };
}

static async list({ page = 1, limit = 10, status }) {
  const numPage = parseInt(page) || 1;
  const numLimit = parseInt(limit) || 10;
  const offset = (numPage - 1) * numLimit;
  
  let conditions = [];
  let params = [];

  if (status) {
    conditions.push('po.status = ?');
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const query = `
    SELECT po.*, 
           o.order_number, o.total, o.created_at as order_created_at, o.shipping_address,
           c.name as customer_name, 
           c.email as customer_email, 
           c.phone as customer_phone,
           COUNT(DISTINCT poi.id) as item_count
    FROM production_orders po
    INNER JOIN orders o ON po.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN production_order_items poi ON po.id = poi.production_order_id
    ${whereClause}
    GROUP BY po.id
    ORDER BY 
      CASE po.priority
        WHEN 'URGENT' THEN 1
        WHEN 'HIGH' THEN 2
        WHEN 'NORMAL' THEN 3
        WHEN 'LOW' THEN 4
      END,
      po.created_at DESC
    LIMIT ${numLimit} OFFSET ${offset}
  `;

  const [rows] = await pool.query(query, params);

  // ✅ NUEVO: Cargar items para cada orden
  for (const row of rows) {
    const itemsQuery = `
      SELECT poi.*, 
             p.name as product_name, 
             p.sku
      FROM production_order_items poi
      LEFT JOIN products p ON poi.product_id = p.id
      WHERE poi.production_order_id = ?
    `;
    const [items] = await pool.execute(itemsQuery, [row.id]);
    row.items = items;
  }

  const countQuery = `
    SELECT COUNT(*) as total
    FROM production_orders po
    ${whereClause}
  `;

  const [countResult] = await pool.query(countQuery, params);
  const total = countResult[0].total;

  return {
    productionOrders: rows,
    pagination: {
      page: numPage,
      limit: numLimit,
      total,
      totalPages: Math.ceil(total / numLimit)
    }
  };
}

  static async start(id, userId) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      const [productionOrders] = await connection.execute(
        'SELECT * FROM production_orders WHERE id = ? FOR UPDATE',
        [id]
      );

      const productionOrder = productionOrders[0];

      if (!productionOrder) {
        throw new Error('Orden de producción no encontrada');
      }

      if (productionOrder.status !== 'PENDING') {
        throw new Error('La orden ya fue iniciada o completada');
      }

      await connection.execute(
        `UPDATE production_orders 
         SET status = 'IN_PROGRESS', started_at = NOW(), assigned_to = ?
         WHERE id = ?`,
        [userId, id]
      );

      await this.addLog(connection, id, userId, 'STARTED', 'Producción iniciada');

      // Actualizar items a IN_PROGRESS
      await connection.execute(
        `UPDATE production_items 
         SET status = 'IN_PROGRESS' 
         WHERE production_order_id = ?`,
        [id]
      );

      await connection.commit();
      
      return await this.findById(id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async complete(id, userId) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      const [productionOrders] = await connection.execute(
        'SELECT * FROM production_orders WHERE id = ? FOR UPDATE',
        [id]
      );

      const productionOrder = productionOrders[0];

      if (!productionOrder) {
        throw new Error('Orden de producción no encontrada');
      }

      if (productionOrder.status !== 'IN_PROGRESS') {
        throw new Error('La orden no está en producción');
      }

      // Verificar que todos los items estén completados
      const [pendingItems] = await connection.execute(
        `SELECT COUNT(*) as pending 
         FROM production_items 
         WHERE production_order_id = ? AND status != 'COMPLETED'`,
        [id]
      );

      if (pendingItems[0].pending > 0) {
        throw new Error('Hay items pendientes de completar');
      }

      await connection.execute(
        `UPDATE production_orders 
         SET status = 'COMPLETED', completed_at = NOW()
         WHERE id = ?`,
        [id]
      );

      await this.addLog(connection, id, userId, 'COMPLETED', 'Producción completada');

      // Actualizar estado de la orden
      await connection.execute(
        'UPDATE orders SET status = "LISTA" WHERE id = ?',
        [productionOrder.order_id]
      );

      await connection.commit();
      
      return await this.findById(id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async updateItem(itemId, producedQuantity, userId) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      const [items] = await connection.execute(
        'SELECT * FROM production_items WHERE id = ? FOR UPDATE',
        [itemId]
      );

      const item = items[0];

      if (!item) {
        throw new Error('Item de producción no encontrado');
      }

      const newProducedQty = parseInt(producedQuantity);
      const isCompleted = newProducedQty >= item.quantity;

      await connection.execute(
        `UPDATE production_items 
         SET produced_quantity = ?, 
             status = ?,
             updated_at = NOW()
         WHERE id = ?`,
        [newProducedQty, isCompleted ? 'COMPLETED' : 'IN_PROGRESS', itemId]
      );

      await this.addLog(
        connection, 
        item.production_order_id, 
        userId, 
        'ITEM_UPDATED', 
        `Item actualizado: ${newProducedQty}/${item.quantity}`
      );

      await connection.commit();
      
      const [updated] = await connection.execute(
        'SELECT * FROM production_items WHERE id = ?',
        [itemId]
      );

      return updated[0];
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async cancel(id, userId, reason) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      await connection.execute(
        `UPDATE production_orders 
         SET status = 'CANCELLED', notes = ?
         WHERE id = ?`,
        [reason, id]
      );

      await this.addLog(connection, id, userId, 'CANCELLED', reason);

      await connection.commit();
      
      return await this.findById(id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async addLog(connection, productionOrderId, userId, action, notes) {
    const logId = generateUUID();
    await connection.execute(
      `INSERT INTO production_logs (id, production_order_id, user_id, action, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [logId, productionOrderId, userId, action, notes]
    );
  }

  static async getLogs(productionOrderId) {
    const query = `
      SELECT pl.*, u.email as user_email
      FROM production_logs pl
      LEFT JOIN users u ON pl.user_id = u.id
      WHERE pl.production_order_id = ?
      ORDER BY pl.created_at DESC
    `;

    const [rows] = await pool.execute(query, [productionOrderId]);
    return rows;
  }

  static async getStats({ assigned_to, start_date, end_date }) {
    let conditions = [];
    let params = [];

    if (assigned_to) {
      conditions.push('assigned_to = ?');
      params.push(assigned_to);
    }

    if (start_date) {
      conditions.push('created_at >= ?');
      params.push(start_date);
    }

    if (end_date) {
      conditions.push('created_at <= ?');
      params.push(end_date);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        COUNT(*) as total_orders,
        SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) as pending_orders,
        SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as in_progress_orders,
        SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completed_orders,
        SUM(CASE WHEN status = 'CANCELLED' THEN 1 ELSE 0 END) as cancelled_orders,
        AVG(TIMESTAMPDIFF(MINUTE, started_at, completed_at)) as avg_production_time_minutes
      FROM production_orders
      ${whereClause}
    `;

    const [rows] = await pool.query(query, params);
    return rows[0];
  }
}

module.exports = ProductionOrder;

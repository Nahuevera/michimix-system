const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class Order {
  static async create({ 
    customer_id, 
    seller_id, 
    items, 
    subtotal, 
    tax, 
    shipping, 
    total,
    notes,
    shipping_address,
    discount,
    include_tax,
    discount_type,
    discount_value
  }) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      const orderId = generateUUID();
      const orderNumber = await this.generateOrderNumber();

      // IMPORTANTE: Convertir undefined a null
      const safeNotes = notes || null;
      const safeShippingAddress = shipping_address || null;
      const safeShipping = shipping || 0;
      const safeTax = tax || 0;
      const safeDiscount = discount || 0;

      const orderQuery = `
        INSERT INTO orders (
          id, 
          order_number, 
          customer_id, 
          seller_id, 
          status, 
          payment_status, 
          subtotal, 
          tax, 
          shipping, 
          discount,
          total,
          notes,
          shipping_address
        )
        VALUES (?, ?, ?, ?, 'PENDIENTE', 'PENDING', ?, ?, ?, ?, ?, ?, ?)
      `;

      await connection.execute(orderQuery, [
        orderId, 
        orderNumber, 
        customer_id, 
        seller_id, 
        parseFloat(subtotal), 
        parseFloat(safeTax), 
        parseFloat(safeShipping),
        parseFloat(safeDiscount),
        parseFloat(total),
        safeNotes,
        safeShippingAddress
      ]);

      // Insertar items
      for (const item of items) {
        const itemId = generateUUID();
        const itemSubtotal = item.quantity * item.unit_price;
        
        const itemQuery = `
          INSERT INTO order_items (id, order_id, product_id, quantity, unit_price, subtotal)
          VALUES (?, ?, ?, ?, ?, ?)
        `;

        await connection.execute(itemQuery, [
          itemId, 
          orderId, 
          item.product_id, 
          parseInt(item.quantity), 
          parseFloat(item.unit_price), 
          parseFloat(itemSubtotal)
        ]);
      }

      await connection.commit();
      
      return await this.findById(orderId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

 static async findById(id) {
  const query = `
    SELECT o.*, 
          c.name as customer_name, c.email as customer_email, c.phone as customer_phone,
          u.email as seller_email
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN users u ON o.seller_id = u.id
    WHERE o.id = ?
  `;

  const [rows] = await pool.execute(query, [id]);
  
  if (!rows[0]) return null;

  // ✅ IMPORTANTE: Cargar items
  const itemsQuery = `
    SELECT oi.*, p.name as product_name, p.sku
    FROM order_items oi
    LEFT JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `;

  const [items] = await pool.execute(itemsQuery, [id]);
  
  return {
    ...rows[0],
    items,
    item_count: items.length // ✅ Agregar contador
  };
}

  static async findByOrderNumber(orderNumber) {
    const query = `
      SELECT o.*, 
            c.name as customer_name, c.email as customer_email,
            u.email as seller_email
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN users u ON o.seller_id = u.id
      WHERE o.order_number = ?
    `;

    const [rows] = await pool.execute(query, [orderNumber]);
    
    if (!rows[0]) return null;

    const itemsQuery = `
      SELECT oi.*, p.name as product_name, p.sku
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `;

    const [items] = await pool.execute(itemsQuery, [rows[0].id]);
    
    return {
      ...rows[0],
      items
    };
  }

static async list({ page = 1, limit = 10, status, seller_id, customer_id }) {
  const numPage = parseInt(page) || 1;
  const numLimit = parseInt(limit) || 10;
  const offset = (numPage - 1) * numLimit;
  
  let conditions = [];
  let params = [];

  if (status) {
    conditions.push('o.status = ?');
    params.push(status);
  }
  if (seller_id) {
    conditions.push('o.seller_id = ?');
    params.push(seller_id);
  }
  if (customer_id) {
    conditions.push('o.customer_id = ?');
    params.push(customer_id);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const query = `
    SELECT o.*, 
          c.name as customer_name, c.email as customer_email, c.phone as customer_phone,
          u.email as seller_email,
          COUNT(DISTINCT oi.id) as item_count
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN users u ON o.seller_id = u.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    ${whereClause}
    GROUP BY o.id
    ORDER BY o.created_at DESC
    LIMIT ${numLimit} OFFSET ${offset}
  `;

  const [rows] = await pool.query(query, params);

  // ✅ NUEVO: Cargar items para cada orden
  for (const row of rows) {
    const itemsQuery = `
      SELECT oi.*, p.name as product_name, p.sku
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `;
    const [items] = await pool.execute(itemsQuery, [row.id]);
    row.items = items;
  }

  const countQuery = `
    SELECT COUNT(*) as total
    FROM orders o
    ${whereClause}
  `;

  const [countResult] = await pool.query(countQuery, params);
  const total = countResult[0].total;

  return {
    orders: rows,
    pagination: {
      page: numPage,
      limit: numLimit,
      total,
      totalPages: Math.ceil(total / numLimit)
    }
  };
}

  static async updateStatus(id, status, userId, notes = null) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      let query = `
        UPDATE orders
        SET status = ?, updated_at = NOW()
      `;
      let params = [status];

      if (status === 'APROBADO') {
        query += `, approved_by = ?, approved_at = NOW()`;
        params.push(userId);
      }

      if (status === 'RECHAZADO' && notes) {
        query += `, rejection_reason = ?`;
        params.push(notes);
      }

      if (notes && status !== 'RECHAZADO') {
        query += `, admin_notes = ?`;
        params.push(notes);
      }

      query += ` WHERE id = ?`;
      params.push(id);

      await connection.execute(query, params);

      await connection.commit();
      return await this.findById(id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async updatePaymentStatus(id, paymentStatus) {
    const query = `
      UPDATE orders
      SET payment_status = ?, updated_at = NOW()
      WHERE id = ?
    `;

    await pool.execute(query, [paymentStatus, id]);
    return await this.findById(id);
  }

  static async delete(id) {
    const query = `
      UPDATE orders
      SET status = 'CANCELADO', updated_at = NOW()
      WHERE id = ?
    `;

    await pool.execute(query, [id]);
    return { id };
  }

  static async generateOrderNumber() {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    
    const prefix = `ORD-${year}${month}`;
    const sql = `
      SELECT order_number 
      FROM orders 
      WHERE order_number LIKE '${prefix}%'
      ORDER BY created_at DESC 
      LIMIT 1
    `;

    const [rows] = await pool.query(sql);

    let sequence = 1;
    if (rows[0]) {
      const lastNumber = rows[0].order_number;
      sequence = parseInt(lastNumber.split('-')[2]) + 1;
    }

    return `${prefix}-${sequence.toString().padStart(4, '0')}`;
  }

  static async getStats({ seller_id, start_date, end_date }) {
    let conditions = [];
    let params = [];

    if (seller_id) {
      conditions.push('seller_id = ?');
      params.push(seller_id);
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
        SUM(CASE WHEN status = 'PENDIENTE' THEN 1 ELSE 0 END) as pending_orders,
        SUM(CASE WHEN status = 'APROBADO' THEN 1 ELSE 0 END) as approved_orders,
        SUM(CASE WHEN status = 'RECHAZADO' THEN 1 ELSE 0 END) as rejected_orders,
        SUM(CASE WHEN status = 'ENTREGADO' THEN 1 ELSE 0 END) as delivered_orders,
        SUM(total) as total_revenue,
        AVG(total) as average_order_value
      FROM orders
      ${whereClause}
    `;

    const [rows] = await pool.query(query, params);
    return rows[0];
  }
}

module.exports = Order;
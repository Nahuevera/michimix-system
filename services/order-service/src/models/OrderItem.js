const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class OrderItem {
  static async create({ order_id, product_id, quantity, unit_price, subtotal }) {
    const id = generateUUID();
    const query = `
      INSERT INTO order_items (id, order_id, product_id, quantity, unit_price, subtotal)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    await pool.execute(query, [id, order_id, product_id, quantity, unit_price, subtotal]);
    
    return { id, order_id, product_id, quantity, unit_price, subtotal };
  }

  static async findByOrderId(orderId) {
    const query = `
      SELECT oi.*, p.name as product_name, p.sku, p.description
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `;

    const [rows] = await pool.execute(query, [orderId]);
    return rows;
  }

  static async findById(id) {
    const query = `
      SELECT oi.*, p.name as product_name, p.sku
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.id = ?
    `;

    const [rows] = await pool.execute(query, [id]);
    return rows[0];
  }

  static async update(id, { quantity, unit_price, subtotal }) {
    const query = `
      UPDATE order_items
      SET quantity = ?, unit_price = ?, subtotal = ?
      WHERE id = ?
    `;

    await pool.execute(query, [quantity, unit_price, subtotal, id]);
    return await this.findById(id);
  }

  static async delete(id) {
    const query = 'DELETE FROM order_items WHERE id = ?';
    await pool.execute(query, [id]);
    return { id };
  }
}

module.exports = OrderItem;

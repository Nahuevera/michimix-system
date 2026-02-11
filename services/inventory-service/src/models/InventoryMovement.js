const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class InventoryMovement {
  static async create({ product_id, type, quantity, previous_stock, new_stock, reason, user_id }) {
    const id = generateUUID();
    
    const query = `
      INSERT INTO inventory_movements 
      (id, product_id, type, quantity, previous_stock, new_stock, reason, user_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    await pool.execute(query, [
      id, product_id, type, quantity, previous_stock, new_stock, reason || null, user_id || null
    ]);
    
    return this.findById(id);
  }

  static async findById(id) {
    const query = `
      SELECT im.*, p.name as product_name, p.sku as product_sku
      FROM inventory_movements im
      LEFT JOIN products p ON im.product_id = p.id
      WHERE im.id = ?
    `;
    const [rows] = await pool.execute(query, [id]);
    return rows[0];
  }

  static async listByProduct(productId, { page = 1, limit = 10 }) {
    const numPage = parseInt(page) || 1;
    const numLimit = parseInt(limit) || 10;
    const offset = (numPage - 1) * numLimit;

    const query = `
      SELECT im.*, u.email as user_email
      FROM inventory_movements im
      LEFT JOIN users u ON im.user_id = u.id
      WHERE im.product_id = ?
      ORDER BY im.created_at DESC
      LIMIT ${numLimit} OFFSET ${offset}
    `;

    const [rows] = await pool.query(query, [productId]);

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM inventory_movements WHERE product_id = ?',
      [productId]
    );
    const total = countResult[0].total;

    return {
      movements: rows,
      pagination: {
        page: numPage,
        limit: numLimit,
        total,
        totalPages: Math.ceil(total / numLimit)
      }
    };
  }

  static async list({ page = 1, limit = 10, type, product_id }) {
    const numPage = parseInt(page) || 1;
    const numLimit = parseInt(limit) || 10;
    const offset = (numPage - 1) * numLimit;

    let conditions = [];
    let params = [];

    if (type) {
      conditions.push('im.type = ?');
      params.push(type);
    }

    if (product_id) {
      conditions.push('im.product_id = ?');
      params.push(product_id);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT im.*, p.name as product_name, p.sku as product_sku, u.email as user_email
      FROM inventory_movements im
      LEFT JOIN products p ON im.product_id = p.id
      LEFT JOIN users u ON im.user_id = u.id
      ${whereClause}
      ORDER BY im.created_at DESC
      LIMIT ${numLimit} OFFSET ${offset}
    `;

    const [rows] = await pool.query(query, params);

    const countQuery = `SELECT COUNT(*) as total FROM inventory_movements im ${whereClause}`;
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    return {
      movements: rows,
      pagination: {
        page: numPage,
        limit: numLimit,
        total,
        totalPages: Math.ceil(total / numLimit)
      }
    };
  }
}

module.exports = InventoryMovement;

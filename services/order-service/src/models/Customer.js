const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class Customer {
  static async create({ name, phone, email, address, province, city, postal_code, notes, seller_id, latitude, longitude, formatted_address }) {
    const id = generateUUID();

    await pool.execute(
      `INSERT INTO customers (
         id, seller_id, name, phone, email, address,
         province, city, postal_code, notes,
         latitude, longitude, formatted_address
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, seller_id || null, name,
        phone || null, email || null, address || null,
        province || null, city || null, postal_code || null, notes || null,
        latitude || null, longitude || null, formatted_address || null
      ]
    );

    return this.findById(id);
  }

  static async findById(id) {
    const [rows] = await pool.execute(
      `SELECT c.*, COUNT(DISTINCT o.id) as total_orders
       FROM customers c
       LEFT JOIN orders o ON c.id = o.customer_id
       WHERE c.id = ?
       GROUP BY c.id`,
      [id]
    );
    return rows[0] || null;
  }

  static async findByEmailOrPhone(email, phone) {
    let conditions = [];
    let params = [];

    if (email) { conditions.push('email = ?'); params.push(email); }
    if (phone) { conditions.push('phone = ?'); params.push(phone); }

    if (conditions.length === 0) return null;

    const [rows] = await pool.execute(
      `SELECT * FROM customers WHERE ${conditions.join(' OR ')} LIMIT 1`,
      params
    );
    return rows[0] || null;
  }

  static async list({ page = 1, limit = 10, seller_id }) {
    const numPage  = parseInt(page)  || 1;
    const numLimit = parseInt(limit) || 10;
    const offset   = (numPage - 1) * numLimit;

    let conditions = [];
    let params     = [];

    if (seller_id) {
      conditions.push('c.seller_id = ?');
      params.push(seller_id);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // ✅ LIMIT y OFFSET como parámetros
    const [rows] = await pool.query(
      `SELECT c.*, COUNT(DISTINCT o.id) as total_orders
       FROM customers c
       LEFT JOIN orders o ON c.id = o.customer_id
       ${whereClause}
       GROUP BY c.id
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, numLimit, offset]
    );

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM customers c ${whereClause}`,
      params
    );

    return {
      customers: rows,
      pagination: {
        page: numPage, limit: numLimit,
        total: countResult[0].total,
        totalPages: Math.ceil(countResult[0].total / numLimit)
      }
    };
  }

  static async search(query, seller_id = null) {
    const searchTerm   = `%${query}%`;
    let conditions     = ['(c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)'];
    let params         = [searchTerm, searchTerm, searchTerm];

    if (seller_id) {
      conditions.push('c.seller_id = ?');
      params.push(seller_id);
    }

    // ✅ console.log de SQL eliminados — exponían estructura de BD en producción
    const [rows] = await pool.execute(
      `SELECT c.*, COUNT(DISTINCT o.id) as total_orders
       FROM customers c
       LEFT JOIN orders o ON c.id = o.customer_id
       WHERE ${conditions.join(' AND ')}
       GROUP BY c.id
       ORDER BY c.name ASC
       LIMIT 50`,
      params
    );
    return rows;
  }

  static async update(id, data) {
    const fields = [];
    const values = [];

    const allowedFields = {
      name:              'name = ?',
      phone:             'phone = ?',
      email:             'email = ?',
      address:           'address = ?',
      province:          'province = ?',
      city:              'city = ?',
      postal_code:       'postal_code = ?',
      notes:             'notes = ?',
      latitude:          'latitude = ?',
      longitude:         'longitude = ?',
      formatted_address: 'formatted_address = ?',
    };

    for (const [key, sql] of Object.entries(allowedFields)) {
      if (data[key] !== undefined) {
        fields.push(sql);
        values.push(data[key] ?? null);
      }
    }

    if (fields.length === 0) throw new Error('No fields to update');

    fields.push('updated_at = NOW()');
    values.push(id);

    await pool.execute(
      `UPDATE customers SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
    return this.findById(id);
  }

  static async delete(id) {
    await pool.execute('DELETE FROM customers WHERE id = ?', [id]);
    return { id };
  }
}

module.exports = Customer;
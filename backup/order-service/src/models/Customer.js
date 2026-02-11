const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class Customer {
  static async create({ name, phone, email, address, province, city, postal_code, notes }) {
    const id = generateUUID();
    const query = `
      INSERT INTO customers (id, name, phone, email, address, province, city, postal_code, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    await pool.execute(query, [
      id, name, phone, email, address, province, city, postal_code, notes
    ]);
    
    return { id, name, phone, email };
  }

  static async findById(id) {
    const query = 'SELECT * FROM customers WHERE id = ?';
    const [rows] = await pool.execute(query, [id]);
    return rows[0];
  }

  static async findByEmailOrPhone(email, phone) {
    const query = 'SELECT * FROM customers WHERE email = ? OR phone = ? LIMIT 1';
    const [rows] = await pool.execute(query, [email, phone]);
    return rows[0];
  }

  static async search(searchTerm, limit = 10) {
    const query = `
      SELECT * FROM customers
      WHERE name LIKE ? OR email LIKE ? OR phone LIKE ?
      ORDER BY name
      LIMIT ?
    `;
    
    const search = `%${searchTerm}%`;
    const [rows] = await pool.execute(query, [search, search, search, limit]);
    return rows;
  }

  static async list({ page = 1, limit = 10 }) {
    const offset = (page - 1) * limit;
    const query = 'SELECT * FROM customers ORDER BY created_at DESC LIMIT ? OFFSET ?';
    const [rows] = await pool.execute(query, [limit, offset]);
    
    const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM customers');
    const total = countResult[0].total;

    return {
      customers: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  static async update(id, data) {
    const fields = [];
    const values = [];

    if (data.name) {
      fields.push('name = ?');
      values.push(data.name);
    }
    if (data.phone) {
      fields.push('phone = ?');
      values.push(data.phone);
    }
    if (data.email) {
      fields.push('email = ?');
      values.push(data.email);
    }
    if (data.address) {
      fields.push('address = ?');
      values.push(data.address);
    }
    if (data.province) {
      fields.push('province = ?');
      values.push(data.province);
    }
    if (data.city) {
      fields.push('city = ?');
      values.push(data.city);
    }
    if (data.postal_code) {
      fields.push('postal_code = ?');
      values.push(data.postal_code);
    }
    if (data.notes !== undefined) {
      fields.push('notes = ?');
      values.push(data.notes);
    }

    values.push(id);

    const query = `UPDATE customers SET ${fields.join(', ')} WHERE id = ?`;
    await pool.execute(query, values);
    
    return this.findById(id);
  }
}

module.exports = Customer;

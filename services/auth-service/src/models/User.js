const pool = require('../config/database');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

// Función para generar UUID v4 con crypto nativo
function generateUUID() {
  return crypto.randomUUID();
}

class User {
  static async create({ email, password, role = 'SELLER' }) {
    const passwordHash = await bcrypt.hash(password, 10);
    const id = generateUUID();
    
    const query = `
      INSERT INTO users (id, email, password_hash, role)
      VALUES (?, ?, ?, ?)
    `;
    
    await pool.execute(query, [id, email, passwordHash, role]);
    
    return { id, email, role, active: true };
  }

  static async findByEmail(email) {
    const query = `
      SELECT id, email, password_hash, role, active, last_login, created_at
      FROM users
      WHERE email = ?
    `;
    
    const [rows] = await pool.execute(query, [email]);
    return rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT id, email, role, active, last_login, created_at
      FROM users
      WHERE id = ?
    `;
    
    const [rows] = await pool.execute(query, [id]);
    return rows[0];
  }

  static async verifyPassword(password, hash) {
    return bcrypt.compare(password, hash);
  }

  static async updateLastLogin(id) {
    const query = `
      UPDATE users
      SET last_login = NOW()
      WHERE id = ?
    `;
    
    await pool.execute(query, [id]);
  }

  static async update(id, data) {
    const fields = [];
    const values = [];

    if (data.email) {
      fields.push('email = ?');
      values.push(data.email);
    }

    if (data.password) {
      const passwordHash = await bcrypt.hash(data.password, 10);
      fields.push('password_hash = ?');
      values.push(passwordHash);
    }

    if (data.role) {
      fields.push('role = ?');
      values.push(data.role);
    }

    if (data.active !== undefined) {
      fields.push('active = ?');
      values.push(data.active);
    }

    values.push(id);

    const query = `
      UPDATE users
      SET ${fields.join(', ')}
      WHERE id = ?
    `;

    await pool.execute(query, values);
    return this.findById(id);
  }

  static async delete(id) {
    const query = `
      UPDATE users
      SET active = false
      WHERE id = ?
    `;
    
    await pool.execute(query, [id]);
    return { id };
  }
}

module.exports = User;

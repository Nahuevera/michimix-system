const pool = require('../config/database');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

// Función para generar UUID v4 con crypto nativo
function generateUUID() {
  return crypto.randomUUID();
}

class User {
static async create({ email, password, role = 'SELLER', first_name, last_name, dni, address, phone, emergency_contact_name, emergency_contact_phone }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const id = generateUUID();
  
  const query = `
    INSERT INTO users (id, email, password_hash, role, first_name, last_name, dni, address, phone, emergency_contact_name, emergency_contact_phone)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  await pool.execute(query, [
    id, email, passwordHash, role,
    first_name || null, last_name || null, dni || null,
    address || null, phone || null,
    emergency_contact_name || null, emergency_contact_phone || null
  ]);
  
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
    SELECT id, email, role, active, last_login, created_at,
           first_name, last_name, dni, address, phone,
           emergency_contact_name, emergency_contact_phone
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

  const allowedFields = {
    email:                    'email = ?',
    role:                     'role = ?',
    active:                   'active = ?',
    first_name:               'first_name = ?',
    last_name:                'last_name = ?',
    dni:                      'dni = ?',
    address:                  'address = ?',
    phone:                    'phone = ?',
    emergency_contact_name:   'emergency_contact_name = ?',
    emergency_contact_phone:  'emergency_contact_phone = ?',
  };

  for (const [key, sql] of Object.entries(allowedFields)) {
    if (data[key] !== undefined) {
      fields.push(sql);
      values.push(data[key]);
    }
  }

  if (data.password) {
    const passwordHash = await bcrypt.hash(data.password, 10);
    fields.push('password_hash = ?');
    values.push(passwordHash);
  }

  if (fields.length === 0) return this.findById(id);

  values.push(id);

  const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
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

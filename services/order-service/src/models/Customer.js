const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class Customer {
  static async create({ name, phone, email, address, province, city, postal_code, notes, seller_id, latitude, longitude, formatted_address }) {
    const id = generateUUID();
    
    const query = `
    INSERT INTO customers (
      id, seller_id, name, phone, email, address, 
      province, city, postal_code, notes,
      latitude, longitude, formatted_address
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

    await pool.execute(query, [
    id, 
    seller_id || null,
    name, 
    phone || null, 
    email || null, 
    address || null,
    province || null,
    city || null,
    postal_code || null,
    notes || null,
    latitude || null,
    longitude || null,
    formatted_address || null
  ]);

  return this.findById(id);
}

  static async findById(id) {
    const query = `
      SELECT c.*, COUNT(DISTINCT o.id) as total_orders
      FROM customers c
      LEFT JOIN orders o ON c.id = o.customer_id
      WHERE c.id = ?
      GROUP BY c.id
    `;
    
    const [rows] = await pool.execute(query, [id]);
    return rows[0] || null;
  }

  static async findByEmailOrPhone(email, phone) {
    let conditions = [];
    let params = [];

    if (email) {
      conditions.push('email = ?');
      params.push(email);
    }

    if (phone) {
      conditions.push('phone = ?');
      params.push(phone);
    }

    if (conditions.length === 0) return null;

    const query = `
      SELECT * FROM customers 
      WHERE ${conditions.join(' OR ')}
      LIMIT 1
    `;

    const [rows] = await pool.execute(query, params);
    return rows[0] || null;
  }

  static async list({ page = 1, limit = 10, seller_id }) {
    const numPage = parseInt(page) || 1;
    const numLimit = parseInt(limit) || 10;
    const offset = (numPage - 1) * numLimit;

    let conditions = [];
    let params = [];

    // Filtrar por vendedor si se especifica
    if (seller_id) {
      conditions.push('c.seller_id = ?');
      params.push(seller_id);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT c.*, COUNT(DISTINCT o.id) as total_orders
      FROM customers c
      LEFT JOIN orders o ON c.id = o.customer_id
      ${whereClause}
      GROUP BY c.id
      ORDER BY c.created_at DESC
      LIMIT ${numLimit} OFFSET ${offset}
    `;

    console.log('🔍 Customer List Query:', query);
    console.log('🔍 Customer List Params:', params);

    const [rows] = await pool.query(query, params);

    // Contar total
    const countQuery = `
      SELECT COUNT(*) as total
      FROM customers c
      ${whereClause}
    `;

    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    return {
      customers: rows,
      pagination: {
        page: numPage,
        limit: numLimit,
        total,
        totalPages: Math.ceil(total / numLimit)
      }
    };
  }

  static async search(query, seller_id = null) {
    const searchTerm = `%${query}%`;
    let conditions = ['(c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)'];
    let params = [searchTerm, searchTerm, searchTerm];

    // Filtrar por vendedor si se especifica
    if (seller_id) {
      conditions.push('c.seller_id = ?');
      params.push(seller_id);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const sql = `
      SELECT c.*, COUNT(DISTINCT o.id) as total_orders
      FROM customers c
      LEFT JOIN orders o ON c.id = o.customer_id
      ${whereClause}
      GROUP BY c.id
      ORDER BY c.name ASC
      LIMIT 50
    `;

    console.log('🔍 Customer Search Query:', sql);
    console.log('🔍 Customer Search Params:', params);

    const [rows] = await pool.execute(sql, params);
    return rows;
  }

static async update(id, data) {
  const fields = [];
  const values = [];

  if (data.name !== undefined) {
    fields.push('name = ?');
    values.push(data.name);
  }
  if (data.phone !== undefined) {
    fields.push('phone = ?');
    values.push(data.phone || null);
  }
  if (data.email !== undefined) {
    fields.push('email = ?');
    values.push(data.email || null);
  }
  if (data.address !== undefined) {
    fields.push('address = ?');
    values.push(data.address || null);
  }
  if (data.province !== undefined) {
    fields.push('province = ?');
    values.push(data.province || null);
  }
  if (data.city !== undefined) {
    fields.push('city = ?');
    values.push(data.city || null);
  }
  if (data.postal_code !== undefined) {
    fields.push('postal_code = ?');
    values.push(data.postal_code || null);
  }
  if (data.notes !== undefined) {
    fields.push('notes = ?');
    values.push(data.notes || null);
  }
  
  // ✅ NUEVOS CAMPOS
  if (data.latitude !== undefined) {
    fields.push('latitude = ?');
    values.push(data.latitude || null);
  }
  if (data.longitude !== undefined) {
    fields.push('longitude = ?');
    values.push(data.longitude || null);
  }
  if (data.formatted_address !== undefined) {
    fields.push('formatted_address = ?');
    values.push(data.formatted_address || null);
  }

  if (fields.length === 0) {
    throw new Error('No fields to update');
  }

  fields.push('updated_at = NOW()');
  values.push(id);

  const query = `
    UPDATE customers 
    SET ${fields.join(', ')}
    WHERE id = ?
  `;

  await pool.execute(query, values);
  return this.findById(id);
}

  static async delete(id) {
    const query = 'DELETE FROM customers WHERE id = ?';
    await pool.execute(query, [id]);
    return { id };
  }
}

module.exports = Customer;
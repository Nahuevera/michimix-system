const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class Notification {
  static async create({ user_id, role, type, title, message, data, link }) {
    const id = generateUUID();
    
    const query = `
      INSERT INTO notifications (id, user_id, role, type, title, message, data, link)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    await pool.execute(query, [
      id,
      user_id || null,
      role || null,
      type,
      title,
      message || null,
      data ? JSON.stringify(data) : null,
      link || null
    ]);
    
    return this.findById(id);
  }

  static async findById(id) {
    const query = 'SELECT * FROM notifications WHERE id = ?';
    const [rows] = await pool.execute(query, [id]);
    
    if (!rows[0]) return null;
    
    return {
      ...rows[0],
      data: rows[0].data
    };
  }

  static async findByUserId(userId, { limit = 50, unread_only = false } = {}) {
    let query = 'SELECT * FROM notifications WHERE user_id = ?';
    const params = [userId];
    
    if (unread_only) {
      query += ' AND read_at IS NULL';
    }
    
    query += ' ORDER BY created_at DESC LIMIT ?';
    
    // ✅ CRÍTICO: Convertir limit a número
    const numericLimit = Number(limit);
    params.push(numericLimit);
    
    const [rows] = await pool.execute(query, params);
    
    return rows.map(row => ({
      ...row,
      data: row.data
    }));
  }

static async findByRole(role, { limit = 50, unread_only = false }) {
  // ✅ Convertir y validar limit
  const parsedLimit = Math.max(1, Math.min(parseInt(limit, 10) || 50, 1000));
  
  let query = 'SELECT * FROM notifications WHERE role = ?';
  const params = [role];
  
  if (unread_only) {
    query += ' AND read_at IS NULL';
  }
  
  // ✅ IMPORTANTE: LIMIT no puede ser parámetro en prepared statements de MySQL2
  // Usamos interpolación directa DESPUÉS de validar que es un número seguro
  query += ` ORDER BY created_at DESC LIMIT ${parsedLimit}`;
  // NO agregamos parsedLimit a params
  
  const [rows] = await pool.execute(query, params);
  
  return rows.map(row => ({
    ...row,
    data: row.data
  }));
}

  static async markAsRead(id) {
    const query = `
      UPDATE notifications 
      SET read_at = NOW() 
      WHERE id = ? AND read_at IS NULL
    `;
    
    await pool.execute(query, [id]);
    return this.findById(id);
  }

  static async markAllAsRead(userId) {
    const query = `
      UPDATE notifications 
      SET read_at = NOW() 
      WHERE user_id = ? AND read_at IS NULL
    `;
    
    await pool.execute(query, [userId]);
  }

  static async markRoleNotificationsAsRead(role) {
    const query = `
      UPDATE notifications 
      SET read_at = NOW() 
      WHERE role = ? AND read_at IS NULL
    `;
    
    await pool.execute(query, [role]);
  }

  static async getUnreadCount(userId) {
    const query = `
      SELECT COUNT(*) as count 
      FROM notifications 
      WHERE user_id = ? AND read_at IS NULL
    `;
    
    const [rows] = await pool.execute(query, [userId]);
    return rows[0].count;
  }

  static async getRoleUnreadCount(role) {
    const query = `
      SELECT COUNT(*) as count 
      FROM notifications 
      WHERE role = ? AND read_at IS NULL
    `;
    
    const [rows] = await pool.execute(query, [role]);
    return rows[0].count;
  }

  static async deleteOld(daysOld = 30) {
    const query = `
      DELETE FROM notifications 
      WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)
    `;
    
    const [result] = await pool.execute(query, [daysOld]);
    return result.affectedRows;
  }
}

module.exports = Notification;
const pool = require('../config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

class RefreshToken {
  static async create(userId, expiresIn = 7) {
    const id = generateUUID();
    const token = crypto.randomBytes(64).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresIn);

    const query = `
      INSERT INTO refresh_tokens (id, user_id, token, expires_at)
      VALUES (?, ?, ?, ?)
    `;

    await pool.execute(query, [id, userId, token, expiresAt]);
    
    return { id, token, expires_at: expiresAt };
  }

  static async findByToken(token) {
    const query = `
      SELECT rt.id, rt.user_id, rt.token, rt.expires_at, rt.created_at,
             u.email, u.role, u.active
      FROM refresh_tokens rt
      JOIN users u ON rt.user_id = u.id
      WHERE rt.token = ? AND rt.expires_at > NOW()
    `;

    const [rows] = await pool.execute(query, [token]);
    return rows[0];
  }

  static async delete(token) {
    const query = 'DELETE FROM refresh_tokens WHERE token = ?';
    await pool.execute(query, [token]);
  }

  static async deleteAllForUser(userId) {
    const query = 'DELETE FROM refresh_tokens WHERE user_id = ?';
    await pool.execute(query, [userId]);
  }

  static async cleanExpired() {
    const query = 'DELETE FROM refresh_tokens WHERE expires_at < NOW()';
    const [result] = await pool.execute(query);
    return result.affectedRows;
  }
}

module.exports = RefreshToken;

const pool = require('../config/database');
const crypto = require('crypto');
const axios = require('axios');

function generateUUID() {
  return crypto.randomUUID();
}

class StockReport {
  /**
   * Crear reporte de stock
   */
  static async create({ product_id, reported_by_user_id, current_stock, needed_quantity, priority, notes }) {
    const id = generateUUID();
    
    const query = `
      INSERT INTO stock_reports 
      (id, product_id, reported_by_user_id, current_stock, needed_quantity, priority, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    await pool.execute(query, [
      id,
      product_id,
      reported_by_user_id,
      current_stock,
      needed_quantity,
      priority || 'MEDIA',
      notes || null
    ]);
    
    return this.findById(id);
  }

  /**
   * Obtener reporte por ID
   */
static async findById(id) {
  const query = `
    SELECT 
      sr.*,
      p.name as product_name,
      p.sku as product_sku,
      p.stock as current_product_stock,
      p.min_stock,
      u1.email as reporter_email,
      u2.email as reviewer_email
    FROM stock_reports sr
    JOIN products p ON sr.product_id = p.id
    JOIN users u1 ON sr.reported_by_user_id = u1.id
    LEFT JOIN users u2 ON sr.reviewed_by_user_id = u2.id
    WHERE sr.id = ?
  `;
  
  const [rows] = await pool.execute(query, [id]);
  return rows[0];
}

/**
 * Listar reportes con filtros
 */
static async list({ page = 1, limit = 20, status, priority, product_id }) {
  const offset = (page - 1) * limit;
  let conditions = [];
  let params = [];

  if (status) {
    conditions.push('sr.status = ?');
    params.push(status);
  }

  if (priority) {
    conditions.push('sr.priority = ?');
    params.push(priority);
  }

  if (product_id) {
    conditions.push('sr.product_id = ?');
    params.push(product_id);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const query = `
    SELECT 
      sr.*,
      p.name as product_name,
      p.sku as product_sku,
      p.stock as current_product_stock,
      u1.email as reporter_email
    FROM stock_reports sr
    JOIN products p ON sr.product_id = p.id
    JOIN users u1 ON sr.reported_by_user_id = u1.id
    ${whereClause}
    ORDER BY 
      CASE sr.priority 
        WHEN 'ALTA' THEN 1 
        WHEN 'MEDIA' THEN 2 
        WHEN 'BAJA' THEN 3 
      END,
      sr.created_at DESC
    LIMIT ? OFFSET ?
  `;

  params.push(limit, offset);
  const [rows] = await pool.query(query, params);

  const countQuery = `SELECT COUNT(*) as total FROM stock_reports sr ${whereClause}`;
  const [countResult] = await pool.query(countQuery, conditions.length > 0 ? params.slice(0, -2) : []);

  return {
    reports: rows,
    pagination: {
      page,
      limit,
      total: countResult[0].total,
      totalPages: Math.ceil(countResult[0].total / limit)
    }
  };
}

  /**
   * Actualizar estado del reporte
   */
  static async updateStatus(id, status, reviewedBy, adminNotes = null) {
    const updates = ['status = ?', 'reviewed_by_user_id = ?', 'reviewed_at = NOW()'];
    const params = [status, reviewedBy];

    if (adminNotes) {
      updates.push('admin_notes = ?');
      params.push(adminNotes);
    }

    if (status === 'RESUELTO') {
      updates.push('resolved_at = NOW()');
    }

    params.push(id);

    const query = `
      UPDATE stock_reports
      SET ${updates.join(', ')}
      WHERE id = ?
    `;

    await pool.execute(query, params);
    return this.findById(id);
  }

  /**
   * Obtener estadísticas
   */
static async getStats() {
  const query = `
    SELECT 
      COUNT(CASE WHEN status = 'PENDIENTE' THEN 1 END) as pending_count,
      COUNT(CASE WHEN status = 'LEIDO' THEN 1 END) as read_count,
      COUNT(CASE WHEN status = 'RESUELTO' THEN 1 END) as resolved_count,
      COUNT(CASE WHEN status = 'RECHAZADO' THEN 1 END) as rejected_count,
      COUNT(CASE WHEN priority = 'ALTA' AND status IN ('PENDIENTE', 'LEIDO') THEN 1 END) as high_priority_count,
      COUNT(*) as total_count
    FROM stock_reports
    WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
  `;

  const [rows] = await pool.query(query);
  return rows[0];
}

/**
 * Enviar notificación al crear reporte
 */
static async sendNotification(report) {
  try {
    const notificationData = {
      role: 'ADMIN',
      type: 'STOCK_REPORT',
      title: `🔔 Nuevo Reporte: ${report.product_name}`,
      message: `Stock actual: ${report.current_stock} | Necesario: ${report.needed_quantity}`,
      data: {
        report_id: report.id,
        product_id: report.product_id,
        product_name: report.product_name,
        product_sku: report.product_sku,
        current_stock: report.current_stock,
        needed_quantity: report.needed_quantity,
        priority: report.priority,
        reported_by: report.reporter_email, // ✅ Cambiado de reporter_name a reporter_email
        notes: report.notes
      },
      link: `/admin/stock-reports?report=${report.id}`
    };

    const notificationServiceUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3010';
    
    await axios.post(
      `${notificationServiceUrl}/api/notifications`,
      notificationData,
      { headers: { 'Content-Type': 'application/json' } }
    );

    console.log(`📨 Notificación enviada para reporte: ${report.id}`);
  } catch (error) {
    console.error('❌ Error enviando notificación:', error.message);
  }
}
}

module.exports = StockReport;
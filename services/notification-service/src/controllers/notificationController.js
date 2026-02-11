const Notification = require('../models/Notification');
const { client: redisClient } = require('../config/redis');

class NotificationController {
  /**
   * Crear y enviar notificación
   */
  async create(req, res) {
    try {
      const { user_id, role, type, title, message, data, link } = req.body;

      if (!type || !title) {
        return res.status(400).json({ error: 'type y title son requeridos' });
      }

      if (!user_id && !role) {
        return res.status(400).json({ error: 'Debes especificar user_id o role' });
      }

      const notificationData = {
        user_id,
        role,
        type,
        title,
        message,
        data,
        link
      };

      await redisClient.publish('notifications', JSON.stringify(notificationData));

      res.status(201).json({
        message: 'Notificación enviada exitosamente',
        notification: notificationData
      });
    } catch (error) {
      console.error('Error creating notification:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Listar notificaciones del usuario autenticado
   */
  async list(req, res) {
    try {
      const { page = 1, limit = 20, unreadOnly = false } = req.query;
      const user = req.user;

      const result = await Notification.listByUser(user.id, {
        page: parseInt(page),
        limit: parseInt(limit),
        unreadOnly: unreadOnly === 'true'
      });

      const roleNotifications = await Notification.listByRole(user.role, {
        page: parseInt(page),
        limit: parseInt(limit),
        unreadOnly: unreadOnly === 'true'
      });

      const allNotifications = [
        ...result.notifications,
        ...roleNotifications.notifications
      ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      res.json({
        notifications: allNotifications.slice(0, parseInt(limit)),
        pagination: result.pagination
      });
    } catch (error) {
      console.error('Error listing notifications:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * 🔥 Obtener notificaciones por rol
   */
  async getNotificationsByRole(req, res) {
    try {
      const { role } = req.params;
      const { limit = 50, unread_only = false } = req.query;

      if (req.user.role !== role && req.user.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'No tienes permiso para ver estas notificaciones' }
        });
      }

      const notifications = await Notification.findByRole(role, {
        limit: parseInt(limit),
        unread_only: unread_only === 'true'
      });

      const unreadCount = await Notification.getRoleUnreadCount(role);

      res.json({
        success: true,
        notifications,
        unread_count: unreadCount
      });
    } catch (error) {
      console.error('❌ Error getting role notifications:', error);
      res.status(500).json({
        success: false,
        error: { message: error.message }
      });
    }
  }

  /**
   * 🔥 Marcar todas las notificaciones de un rol como leídas
   */
  async markRoleNotificationsAsRead(req, res) {
    try {
      const { role } = req.params;

      if (req.user.role !== role && req.user.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'No tienes permiso para marcar estas notificaciones' }
        });
      }

      await Notification.markRoleNotificationsAsRead(role);

      res.json({
        success: true,
        message: 'Notificaciones marcadas como leídas'
      });
    } catch (error) {
      console.error('❌ Error marking role notifications as read:', error);
      res.status(500).json({
        success: false,
        error: { message: error.message }
      });
    }
  }

  /**
   * Obtener una notificación por ID
   */
  async getById(req, res) {
    try {
      const { id } = req.params;
      const notification = await Notification.findById(id);

      if (!notification) {
        return res.status(404).json({ error: 'Notificación no encontrada' });
      }

      res.json(notification);
    } catch (error) {
      console.error('Error getting notification:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Marcar notificación como leída
   */
  async markAsRead(req, res) {
    try {
      const { id } = req.params;
      const user = req.user;

      const notification = await Notification.markAsRead(id, user.id);

      if (!notification) {
        return res.status(404).json({ error: 'Notificación no encontrada' });
      }

      res.json({
        message: 'Notificación marcada como leída',
        notification
      });
    } catch (error) {
      console.error('Error marking as read:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Marcar todas como leídas
   */
  async markAllAsRead(req, res) {
    try {
      const user = req.user;
      const result = await Notification.markAllAsRead(user.id);

      res.json({
        message: 'Todas las notificaciones marcadas como leídas',
        updated: result.updated
      });
    } catch (error) {
      console.error('Error marking all as read:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Contar notificaciones no leídas
   */
  async countUnread(req, res) {
    try {
      const user = req.user;
      const count = await Notification.countUnread(user.id, user.role);

      res.json({ count });
    } catch (error) {
      console.error('Error counting unread:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Eliminar notificación
   */
  async delete(req, res) {
    try {
      const { id } = req.params;
      const user = req.user;

      const result = await Notification.delete(id, user.id);

      if (!result.deleted) {
        return res.status(404).json({ error: 'Notificación no encontrada' });
      }

      res.json({ message: 'Notificación eliminada' });
    } catch (error) {
      console.error('Error deleting notification:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

// ✅ MUY IMPORTANTE: Exportar una INSTANCIA de la clase
module.exports = new NotificationController();
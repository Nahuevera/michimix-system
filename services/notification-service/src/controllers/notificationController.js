const Notification = require('../models/Notification');
const { client: redisClient } = require('../config/redis');
const { handleError } = require('@michimix/middlewares');

class NotificationController {
  async create(req, res) {
    try {
      const { user_id, role, type, title, message, data, link } = req.body;

      if (!type || !title) {
        return res.status(400).json({ error: 'type y title son requeridos' });
      }
      if (!user_id && !role) {
        return res.status(400).json({ error: 'Debes especificar user_id o role' });
      }

      const notificationData = { user_id, role, type, title, message, data, link };

      await redisClient.publish('notifications', JSON.stringify(notificationData));

      res.status(201).json({ message: 'Notificación enviada exitosamente', notification: notificationData });
    } catch (error) {
      return handleError(res, error, 'NotificationController.create');
    }
  }

  async list(req, res) {
    try {
      const { page = 1, limit = 20, unreadOnly = false } = req.query;
      const user = req.user;

      const opts = { page: parseInt(page), limit: parseInt(limit), unreadOnly: unreadOnly === 'true' };

      const [result, roleNotifications] = await Promise.all([
        Notification.listByUser(user.id, opts),
        Notification.listByRole(user.role, opts)
      ]);

      const allNotifications = [
        ...result.notifications,
        ...roleNotifications.notifications
      ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      res.json({ notifications: allNotifications.slice(0, parseInt(limit)), pagination: result.pagination });
    } catch (error) {
      return handleError(res, error, 'NotificationController.list');
    }
  }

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

      const [notifications, unreadCount] = await Promise.all([
        Notification.findByRole(role, { limit: parseInt(limit), unread_only: unread_only === 'true' }),
        Notification.getRoleUnreadCount(role)
      ]);

      res.json({ success: true, notifications, unread_count: unreadCount });
    } catch (error) {
      return handleError(res, error, 'NotificationController.getNotificationsByRole');
    }
  }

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

      res.json({ success: true, message: 'Notificaciones marcadas como leídas' });
    } catch (error) {
      return handleError(res, error, 'NotificationController.markRoleNotificationsAsRead');
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;

      const notification = await Notification.findById(id);

      if (!notification) {
        return res.status(404).json({ error: 'Notificación no encontrada' });
      }

      res.json(notification);
    } catch (error) {
      return handleError(res, error, 'NotificationController.getById');
    }
  }

  async markAsRead(req, res) {
    try {
      const { id } = req.params;

      const notification = await Notification.markAsRead(id, req.user.id);

      if (!notification) {
        return res.status(404).json({ error: 'Notificación no encontrada' });
      }

      res.json({ message: 'Notificación marcada como leída', notification });
    } catch (error) {
      return handleError(res, error, 'NotificationController.markAsRead');
    }
  }

  async markAllAsRead(req, res) {
    try {
      const result = await Notification.markAllAsRead(req.user.id);
      res.json({ message: 'Todas las notificaciones marcadas como leídas', updated: result.updated });
    } catch (error) {
      return handleError(res, error, 'NotificationController.markAllAsRead');
    }
  }

  async countUnread(req, res) {
    try {
      const count = await Notification.countUnread(req.user.id, req.user.role);
      res.json({ count });
    } catch (error) {
      return handleError(res, error, 'NotificationController.countUnread');
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;

      const result = await Notification.delete(id, req.user.id);

      if (!result.deleted) {
        return res.status(404).json({ error: 'Notificación no encontrada' });
      }

      res.json({ message: 'Notificación eliminada' });
    } catch (error) {
      return handleError(res, error, 'NotificationController.delete');
    }
  }
}

module.exports = new NotificationController();
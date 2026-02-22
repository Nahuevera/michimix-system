const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { authenticate, authorize } = require('@michimix/middlewares');

// ✅ RUTA PÚBLICA (comunicación entre servicios internos)
// POST /api/notifications - Crear notificación (llamado por Order Service, Factory Service, etc.)
router.post('/', notificationController.create);

// ✅ RUTAS PROTEGIDAS (requieren JWT del usuario final)
router.get('/', authenticate, notificationController.list);
router.get('/role/:role', authenticate, notificationController.getNotificationsByRole);
router.get('/unread/count', authenticate, notificationController.countUnread);
router.get('/:id', authenticate, notificationController.getById);
router.patch('/:id/read', authenticate, notificationController.markAsRead);
router.patch('/all/read', authenticate, notificationController.markAllAsRead);
router.patch('/role/:role/read-all', authenticate, notificationController.markRoleNotificationsAsRead);
router.delete('/:id', authenticate, notificationController.delete);

module.exports = router;
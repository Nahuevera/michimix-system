const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const authMiddleware = require('../middleware/authMiddleware');

// ✅ RUTA PÚBLICA (comunicación entre servicios internos)
// POST /api/notifications - Crear notificación (llamado por Order Service, Factory Service, etc.)
router.post('/', notificationController.create);

// ✅ RUTAS PROTEGIDAS (requieren JWT del usuario final)
router.get('/', authMiddleware, notificationController.list);
router.get('/role/:role', authMiddleware, notificationController.getNotificationsByRole);
router.get('/unread/count', authMiddleware, notificationController.countUnread);
router.get('/:id', authMiddleware, notificationController.getById);
router.patch('/:id/read', authMiddleware, notificationController.markAsRead);
router.patch('/all/read', authMiddleware, notificationController.markAllAsRead);
router.patch('/role/:role/read-all', authMiddleware, notificationController.markRoleNotificationsAsRead);
router.delete('/:id', authMiddleware, notificationController.delete);

module.exports = router;
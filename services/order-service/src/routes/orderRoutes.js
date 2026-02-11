const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const customerController = require('../controllers/customerController');
const authMiddleware = require('../middleware/authMiddleware');


// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Rutas de órdenes
router.post('/', orderController.create);
router.get('/', orderController.list);
router.get('/stats', orderController.getStats);
router.get('/search', customerController.search);
router.put('/:id', customerController.update);
router.get('/:id', orderController.getById);
router.get('/number/:orderNumber', orderController.getByOrderNumber);
router.patch('/:id/status', orderController.updateStatus);
router.delete('/:id', orderController.cancel);

module.exports = router;

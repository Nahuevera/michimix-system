const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const customerController = require('../controllers/customerController');
const { authenticate, authorize } = require('@michimix/middlewares');
router.use(authenticate);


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

const express = require('express');
const router = express.Router();
const inventoryMovementController = require('../controllers/inventoryMovementController');
const { authenticate, authorize } = require('@michimix/middlewares');

// Todas las rutas requieren autenticación
router.use(authenticate);

router.get('/', inventoryMovementController.list);
router.get('/product/:productId', inventoryMovementController.listByProduct);
router.get('/:id', inventoryMovementController.getById);

module.exports = router;

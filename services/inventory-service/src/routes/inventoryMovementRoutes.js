const express = require('express');
const router = express.Router();
const inventoryMovementController = require('../controllers/inventoryMovementController');
const authMiddleware = require('../middleware/authMiddleware');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

router.get('/', inventoryMovementController.list);
router.get('/product/:productId', inventoryMovementController.listByProduct);
router.get('/:id', inventoryMovementController.getById);

module.exports = router;

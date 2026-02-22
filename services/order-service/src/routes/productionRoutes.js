const express = require('express');
const router = express.Router();
const productionController = require('../controllers/productionController');
const { authenticate, authorize } = require('@michimix/middlewares');

// Todas las rutas requieren autenticación
router.use(authenticate);

router.post('/', productionController.create);
router.get('/', productionController.list);
router.get('/stats', productionController.getStats);
router.get('/:id', productionController.getById);
router.patch('/:id/start', productionController.start);
router.patch('/:id/complete', productionController.complete);
router.get('/:id/logs', productionController.getLogs);


module.exports = router;
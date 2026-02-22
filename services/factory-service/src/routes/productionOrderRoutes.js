const express = require('express');
const router = express.Router();
const productionOrderController = require('../controllers/productionOrderController');
const { authenticate, authorize } = require('@michimix/middlewares');

// ✅ Aplicar autenticación a todas las rutas
router.use(authenticate);

// ✅ IMPORTANTE: Stats DEBE ir ANTES de /:id
router.get('/stats', authorize('ADMIN', 'FACTORY'), productionOrderController.getStats);

// ✅ Rutas generales
router.get('/', authorize('ADMIN', 'FACTORY'), productionOrderController.list);

// ✅ Rutas con parámetros (DESPUÉS de las rutas específicas)
router.get('/:id', authorize('ADMIN', 'FACTORY'), productionOrderController.getById);
router.get('/:id/logs', authorize('ADMIN', 'FACTORY'), productionOrderController.getLogs);

// ✅ ADMIN puede crear órdenes
router.post('/', authorize('ADMIN', 'FACTORY'), productionOrderController.create);

// ✅ ADMIN y FACTORY pueden iniciar/completar
router.patch('/:id/start', authorize('ADMIN', 'FACTORY'), productionOrderController.start);
router.patch('/:id/complete', authorize('ADMIN', 'FACTORY'), productionOrderController.complete);

module.exports = router;
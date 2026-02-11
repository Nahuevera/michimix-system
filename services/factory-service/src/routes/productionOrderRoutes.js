const express = require('express');
const router = express.Router();
const productionOrderController = require('../controllers/productionOrderController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

// ✅ Aplicar autenticación a todas las rutas
router.use(authMiddleware);

// ✅ IMPORTANTE: Stats DEBE ir ANTES de /:id
router.get('/stats', requireRole('ADMIN', 'FACTORY'), productionOrderController.getStats);

// ✅ Rutas generales
router.get('/', requireRole('ADMIN', 'FACTORY'), productionOrderController.list);

// ✅ Rutas con parámetros (DESPUÉS de las rutas específicas)
router.get('/:id', requireRole('ADMIN', 'FACTORY'), productionOrderController.getById);
router.get('/:id/logs', requireRole('ADMIN', 'FACTORY'), productionOrderController.getLogs);

// ✅ ADMIN puede crear órdenes
router.post('/', requireRole('ADMIN', 'FACTORY'), productionOrderController.create);

// ✅ ADMIN y FACTORY pueden iniciar/completar
router.patch('/:id/start', requireRole('ADMIN', 'FACTORY'), productionOrderController.start);
router.patch('/:id/complete', requireRole('ADMIN', 'FACTORY'), productionOrderController.complete);

module.exports = router;
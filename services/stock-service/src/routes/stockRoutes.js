const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stockController');
const { authenticate, authorize } = require('../middlewares/auth');

// Todas las rutas requieren autenticación
router.use(authenticate);

// ==========================================
// CONSULTAS DE STOCK (todos los roles autenticados)
// ==========================================

// Obtener todos los niveles de stock
router.get('/', stockController.getAllStockLevels);

// Obtener estadísticas generales
router.get('/stats', stockController.getStats);

// Obtener productos con stock bajo
router.get('/low-stock', stockController.getLowStock);

// Obtener alertas de stock
router.get('/alerts', stockController.getAlerts);

// Verificar disponibilidad de múltiples productos
router.post('/check-availability', stockController.checkAvailability);

// Obtener stock de un producto específico
router.get('/:productId', stockController.getProductStock);

// Obtener historial de movimientos de un producto
router.get('/:productId/history', stockController.getMovementHistory);

// ==========================================
// MOVIMIENTOS MANUALES DE STOCK
// (Solo ADMIN y LOGISTICS)
// ==========================================

// Agregar stock (entrada)
router.post(
  '/:productId/add',
  authorize('ADMIN', 'LOGISTICS'),
  stockController.addStock
);

// Restar stock (salida)
router.post(
  '/:productId/subtract',
  authorize('ADMIN', 'LOGISTICS'),
  stockController.subtractStock
);

// Establecer stock (ajuste directo)
router.post(
  '/:productId/set',
  authorize('ADMIN', 'LOGISTICS'),
  stockController.setStock
);

// ==========================================
// RESERVAS DE STOCK (para sistemas internos)
// (Solo ADMIN y servicios internos)
// ==========================================

// Reservar stock para una orden
router.post(
  '/reserve',
  authorize('ADMIN', 'SELLER', 'LOGISTICS'),
  stockController.reserveStock
);

// Liberar stock de una orden
router.post(
  '/release',
  authorize('ADMIN'),
  stockController.releaseStock
);

module.exports = router;

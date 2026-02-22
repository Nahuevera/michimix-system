const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate, authorize } = require('@michimix/middlewares');

// Todas las rutas requieren autenticación
router.use(authenticate);

// ============================================
// ⚠️ IMPORTANTE: RUTAS ESPECÍFICAS PRIMERO
// ============================================

// STOCK REPORTS
router.post('/stock-reports',           authorize('FACTORY', 'SELLER', 'ADMIN'), productController.createStockReport);
router.get('/stock-reports/stats',      authorize('ADMIN'),                      productController.getStockReportsStats);
router.get('/stock-reports',            authorize('ADMIN', 'FACTORY'),           productController.listStockReports);
router.get('/stock-reports/:id',        authorize('ADMIN', 'FACTORY'),           productController.getStockReport);
router.patch('/stock-reports/:id/status', authorize('ADMIN'),                    productController.updateStockReportStatus);

// ALERTAS
router.post('/alerts/create', authorize('FACTORY', 'SELLER', 'ADMIN'), productController.createStockAlert);
router.post('/alerts/check',  authorize('ADMIN'),                      productController.checkAutoAlerts);

// ============================================
// RUTAS ESTÁTICAS DE PRODUCTOS
// ============================================
router.get('/search',        productController.search);
router.get('/categories',    productController.getCategories);
router.get('/low-stock',     productController.getLowStock);
router.get('/stats',         productController.getStats);
router.get('/product-lines', productController.getProductLines);

// ============================================
// RUTAS DINÁMICAS (DEBEN IR AL FINAL)
// ============================================
router.get('/sku/:sku',   productController.getBySku);
router.get('/:id/price',  productController.getPriceForCustomer);
router.get('/:id',        productController.getById);

// ============================================
// RUTAS DE MODIFICACIÓN
// ============================================
router.post('/',          authorize('ADMIN', 'FACTORY'), productController.create);
router.put('/:id',        authorize('ADMIN', 'FACTORY'), productController.update);
router.patch('/:id/stock',authorize('ADMIN', 'FACTORY'), productController.updateStock);

// ============================================
// RUTA PRINCIPAL (DEBE IR AL FINAL)
// ============================================
router.get('/', productController.list);

module.exports = router;
const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Rutas públicas (todos los roles autenticados)
router.get('/', productController.list);
router.get('/search', productController.search);
router.get('/categories', productController.getCategories);
router.get('/low-stock', productController.getLowStock);
router.get('/stats', productController.getStats);
router.get('/sku/:sku', productController.getBySku);
router.get('/:id', productController.getById);
router.get('/product-lines', productController.getProductLines);
router.get('/:id/price', productController.getPriceForCustomer);


// Rutas protegidas (solo ADMIN y FACTORY)
router.post('/', roleMiddleware('ADMIN', 'FACTORY'), productController.create);
router.put('/:id', roleMiddleware('ADMIN', 'FACTORY'), productController.update);
router.patch('/:id/stock', roleMiddleware('ADMIN', 'FACTORY'), productController.updateStock);

module.exports = router;

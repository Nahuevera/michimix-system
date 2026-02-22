const express = require('express');
const router = express.Router();
const remitoController = require('../controllers/Remitocontroller');
const { authenticate, authorize } = require('@michimix/middlewares');

// Todas las rutas requieren autenticación
router.use(authenticate);

/**
 * POST /api/remito/generate-pdf
 * Genera y descarga el PDF del remito
 * Body: { order_id, remito_data: { numeroRemito?, fecha?, observaciones?, bultos?, totalKilos? } }
 */
router.post('/generate-pdf', remitoController.generatePDF);

/**
 * GET /api/remito/preview/:order_id
 * Obtiene una vista previa de los datos del remito sin generar el PDF
 */
router.get('/preview/:order_id', remitoController.previewRemito);

module.exports = router;
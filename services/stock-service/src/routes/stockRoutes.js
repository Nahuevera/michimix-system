const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/stockController');
const { authenticate, authorize } = require('@michimix/middlewares');

// ─── Middleware: acepta llamadas internas service-to-service ──────────────────
// El order-service llama directamente a stock-service sin pasar por el gateway,
// por lo que no hay JWT. Si viene el header x-internal-service lo permitimos
// inyectando un usuario de sistema para que pasen los authorize().
const crypto = require('crypto');

const allowInternal = (req, res, next) => {
  const token = req.headers['x-internal-service-token'];
  const service = req.headers['x-internal-service'];
  const expected = process.env.INTERNAL_SERVICE_TOKEN;

  if (service === 'order-service' && expected && token &&
      Buffer.byteLength(token) === Buffer.byteLength(expected) &&
      crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected))) {
    req.user = { id: null, email: 'system@internal', role: 'SELLER' };
    return next();
  }

  if (service) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Servicio interno no autorizado' }
    });
  }

  return authenticate(req, res, next);
};

router.use(allowInternal);

// ─── Rutas públicas (con auth) ────────────────────────────────────────────────
router.get('/stats',                    authorize('ADMIN', 'FACTORY'),           controller.getStats);
router.get('/alerts',                   authorize('ADMIN', 'FACTORY'),           controller.getAlerts);
router.get('/low-stock',                authorize('ADMIN', 'FACTORY'),           controller.getLowStock);
router.get('/check-auto-alerts',        authorize('ADMIN'),                      controller.checkAutoAlerts);

// ─── Rutas internas (order-service las llama sin JWT) ────────────────────────
router.post('/check-availability',      authorize('ADMIN', 'FACTORY', 'SELLER'), controller.checkAvailability);
router.post('/reserve',                 authorize('ADMIN', 'FACTORY', 'SELLER'), controller.reserveStock);
router.post('/release',                 authorize('ADMIN', 'FACTORY', 'SELLER'), controller.releaseStock);

// ─── Rutas de producto individual ─────────────────────────────────────────────
router.get('/',                         authorize('ADMIN', 'FACTORY'),           controller.getAllStockLevels);
router.get('/:productId',               authorize('ADMIN', 'FACTORY', 'SELLER'), controller.getProductStock);
router.get('/:productId/history',       authorize('ADMIN', 'FACTORY'),           controller.getMovementHistory);

router.post('/:productId/add',          authorize('ADMIN', 'FACTORY'),           controller.addStock);
router.post('/:productId/subtract',     authorize('ADMIN', 'FACTORY'),           controller.subtractStock);
router.post('/:productId/set',          authorize('ADMIN'),                      controller.setStock);
router.post('/:productId/alert',        authorize('ADMIN', 'FACTORY'),           controller.createStockAlert);

module.exports = router;
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/rawMaterialController');
const { authenticate, authorize } = require('@michimix/middlewares');

// ─── Permite llamadas internas service-to-service (sin gateway) ───────────────
// El stock-service llama directo a :3004 con header x-internal-service.
// En ese caso no hay x-user-* del gateway, inyectamos usuario sistema.
const allowInternal = (req, res, next) => {
  if (req.headers['x-internal-service']) {
    req.user = { id: 'system', email: 'system@internal', role: 'ADMIN' };
    return next();
  }
  return authenticate(req, res, next);
};

router.use(allowInternal);

router.get('/stats',             authorize('ADMIN', 'FACTORY'), ctrl.getStats);
router.get('/low-stock',         authorize('ADMIN', 'FACTORY'), ctrl.getLowStock);
router.get('/recipe/:productId', authorize('ADMIN', 'FACTORY'), ctrl.getRecipe);

// ✅ Llamado por stock-service al cargar producto terminado
router.post('/consume',          authorize('ADMIN', 'FACTORY'), ctrl.consume);

router.get('/',                  authorize('ADMIN', 'FACTORY'), ctrl.list);
router.get('/:id',               authorize('ADMIN', 'FACTORY'), ctrl.getById);
router.post('/',                 authorize('ADMIN'),            ctrl.create);
router.put('/:id',               authorize('ADMIN'),            ctrl.update);
router.post('/:id/add-stock',    authorize('ADMIN', 'FACTORY'), ctrl.addStock);

module.exports = router;
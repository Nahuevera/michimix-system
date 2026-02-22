const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const { authenticate, authorize } = require('@michimix/middlewares');
// ✅  - Deben ir ANTES de las rutas con :id
router.get('/address/autocomplete', customerController.autocompleteAddress);
router.get('/address/details', customerController.getAddressDetails);
router.post('/address/validate', customerController.validateAddress);


// Todas las rutas requieren autenticación
router.use(authenticate);

// Rutas de clientes
router.post('/', customerController.create);
router.get('/', customerController.list);
router.get('/search', customerController.search);
router.get('/:id', customerController.getById);
router.put('/:id', customerController.update);

module.exports = router;

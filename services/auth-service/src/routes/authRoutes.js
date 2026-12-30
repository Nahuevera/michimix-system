const express = require('express');
const AuthController = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  loginSchema,
  refreshSchema,
  changePasswordSchema
} = require('../validators/authValidator');

const router = express.Router();

// Únicas rutas públicas
router.post('/login', validate(loginSchema), AuthController.login);
router.post('/refresh', validate(refreshSchema), AuthController.refresh);

// Rutas protegidas
router.post('/logout', authenticate, AuthController.logout);
router.post('/logout-all', authenticate, AuthController.logoutAll);
router.get('/me', authenticate, AuthController.getMe);
router.put('/change-password', authenticate, validate(changePasswordSchema), AuthController.changePassword);

module.exports = router;

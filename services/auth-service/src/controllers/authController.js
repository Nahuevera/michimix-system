const AuthService = require('../services/authService');
const User = require('../models/User');
const { handleError } = require('@michimix/middlewares');

class AuthController {
  static async register(req, res) {
    try {
      const result = await AuthService.register(req.body);
      res.status(201).json({ success: true, message: 'Usuario registrado exitosamente', data: result });
    } catch (error) {
      if (error.message === 'USER_ALREADY_EXISTS') {
        return res.status(409).json({
          success: false,
          error: { code: 'USER_EXISTS', message: 'El email ya está registrado' }
        });
      }
      return handleError(res, error, 'AuthController.register');
    }
  }

  static async login(req, res) {
    try {
      const result = await AuthService.login(req.body);
      res.json({ success: true, message: 'Login exitoso', data: result });
    } catch (error) {
      if (error.message === 'INVALID_CREDENTIALS') {
        return res.status(401).json({
          success: false,
          error: { code: 'INVALID_CREDENTIALS', message: 'Email o contraseña incorrectos' }
        });
      }
      if (error.message === 'USER_INACTIVE') {
        return res.status(403).json({
          success: false,
          error: { code: 'USER_INACTIVE', message: 'Usuario inactivo' }
        });
      }
      return handleError(res, error, 'AuthController.login');
    }
  }

  static async refresh(req, res) {
    try {
      const { refreshToken } = req.body;
      const result = await AuthService.refreshAccessToken(refreshToken);
      res.json({ success: true, data: result });
    } catch (error) {
      if (error.message === 'INVALID_REFRESH_TOKEN') {
        return res.status(401).json({
          success: false,
          error: { code: 'INVALID_REFRESH_TOKEN', message: 'Refresh token inválido o expirado' }
        });
      }
      return handleError(res, error, 'AuthController.refresh');
    }
  }

  static async logout(req, res) {
    try {
      const { refreshToken } = req.body;
      await AuthService.logout(req.user.id, refreshToken);
      res.json({ success: true, message: 'Logout exitoso' });
    } catch (error) {
      return handleError(res, error, 'AuthController.logout');
    }
  }

  static async logoutAll(req, res) {
    try {
      await AuthService.logoutAll(req.user.id);
      res.json({ success: true, message: 'Sesiones cerradas en todos los dispositivos' });
    } catch (error) {
      return handleError(res, error, 'AuthController.logoutAll');
    }
  }

  static async getMe(req, res) {
    try {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: { code: 'USER_NOT_FOUND', message: 'Usuario no encontrado' }
        });
      }
      res.json({ success: true, data: { user } });
    } catch (error) {
      return handleError(res, error, 'AuthController.getMe');
    }
  }

  static async changePassword(req, res) {
    try {
      const { oldPassword, newPassword } = req.body;
      await AuthService.changePassword(req.user.id, oldPassword, newPassword);
      res.json({ success: true, message: 'Contraseña actualizada exitosamente' });
    } catch (error) {
      if (error.message === 'INVALID_PASSWORD') {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_PASSWORD', message: 'Contraseña actual incorrecta' }
        });
      }
      return handleError(res, error, 'AuthController.changePassword');
    }
  }
}

module.exports = AuthController;
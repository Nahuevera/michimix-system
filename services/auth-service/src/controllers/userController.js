const User = require('../models/User');
const pool = require('../config/database');
const { handleError } = require('@michimix/middlewares');

class UserController {
  static async getAll(req, res) {
    try {
      const [users] = await pool.execute(
        `SELECT id, email, role, active, last_login, created_at,
                first_name, last_name, dni, address, phone,
                emergency_contact_name, emergency_contact_phone
         FROM users ORDER BY created_at DESC`
      );
      res.json({ success: true, data: { users } });
    } catch (error) {
      return handleError(res, error, 'UserController.getAll');
    }
  }

  static async getById(req, res) {
    try {
      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: { code: 'USER_NOT_FOUND', message: 'Usuario no encontrado' }
        });
      }
      res.json({ success: true, data: { user } });
    } catch (error) {
      return handleError(res, error, 'UserController.getById');
    }
  }

  static async create(req, res) {
    try {
      const { email, password, role, first_name, last_name, dni, address, phone,
              emergency_contact_name, emergency_contact_phone } = req.body;

      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: { code: 'USER_EXISTS', message: 'El email ya está registrado' }
        });
      }

      const user = await User.create({
        email, password, role, first_name, last_name, dni, address, phone,
        emergency_contact_name, emergency_contact_phone
      });

      res.status(201).json({ success: true, message: 'Usuario creado exitosamente', data: { user } });
    } catch (error) {
      return handleError(res, error, 'UserController.create');
    }
  }

  static async update(req, res) {
    try {
      const { id } = req.params;

      const user = await User.findById(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: { code: 'USER_NOT_FOUND', message: 'Usuario no encontrado' }
        });
      }

      const updatedUser = await User.update(id, req.body);
      res.json({ success: true, message: 'Usuario actualizado exitosamente', data: { user: updatedUser } });
    } catch (error) {
      return handleError(res, error, 'UserController.update');
    }
  }

  static async delete(req, res) {
    try {
      const { id } = req.params;

      if (id === req.user.id) {
        return res.status(400).json({
          success: false,
          error: { code: 'CANNOT_DELETE_SELF', message: 'No puedes eliminar tu propio usuario' }
        });
      }

      const user = await User.findById(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: { code: 'USER_NOT_FOUND', message: 'Usuario no encontrado' }
        });
      }

      await User.delete(id);
      res.json({ success: true, message: 'Usuario desactivado exitosamente' });
    } catch (error) {
      return handleError(res, error, 'UserController.delete');
    }
  }
}

module.exports = UserController;
const User = require('../models/User');

class UserController {
  static async getAll(req, res) {
    try {
      const query = `
        SELECT id, email, role, active, last_login, created_at
        FROM users
        ORDER BY created_at DESC
      `;
      
      const pool = require('../config/database');
      const [users] = await pool.execute(query);

      res.json({
        success: true,
        data: { users }
      });
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Error al obtener usuarios'
        }
      });
    }
  }

  static async getById(req, res) {
    try {
      const user = await User.findById(req.params.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'Usuario no encontrado'
          }
        });
      }

      res.json({
        success: true,
        data: { user }
      });
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Error al obtener usuario'
        }
      });
    }
  }

  static async create(req, res) {
    try {
      const { email, password, role } = req.body;
      
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'USER_EXISTS',
            message: 'El email ya está registrado'
          }
        });
      }

      const user = await User.create({ email, password, role });

      res.status(201).json({
        success: true,
        message: 'Usuario creado exitosamente',
        data: { user }
      });
    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Error al crear usuario'
        }
      });
    }
  }

  static async update(req, res) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const user = await User.findById(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'Usuario no encontrado'
          }
        });
      }

      const updatedUser = await User.update(id, updateData);

      res.json({
        success: true,
        message: 'Usuario actualizado exitosamente',
        data: { user: updatedUser }
      });
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Error al actualizar usuario'
        }
      });
    }
  }

  static async delete(req, res) {
    try {
      const { id } = req.params;

      // No permitir eliminar al mismo usuario
      if (id === req.user.id) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'CANNOT_DELETE_SELF',
            message: 'No puedes eliminar tu propio usuario'
          }
        });
      }

      const user = await User.findById(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'Usuario no encontrado'
          }
        });
      }

      await User.delete(id);

      res.json({
        success: true,
        message: 'Usuario desactivado exitosamente'
      });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Error al eliminar usuario'
        }
      });
    }
  }
}

module.exports = UserController;
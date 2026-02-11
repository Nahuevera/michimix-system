const axios = require('axios');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Token no proporcionado'
        }
      });
    }

    const token = authHeader.substring(7);
    
    // Verificar token con el Auth Service
    try {
      const authServiceURL = process.env.AUTH_SERVICE_URL || 'http://localhost:3001';
      
      const response = await axios.get(
        `${authServiceURL}/api/auth/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          },
          timeout: 5000
        }
      );

      // Agregar usuario a request
      req.user = {
        id: response.data.data.user.id,
        email: response.data.data.user.email,
        role: response.data.data.user.role
      };

      next();
    } catch (error) {
      if (error.response && error.response.status === 401) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_TOKEN',
            message: 'Token inválido o expirado'
          }
        });
      }

      throw error;
    }
  } catch (error) {
    console.error('Auth error:', error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: 'AUTH_SERVICE_ERROR',
        message: 'Error al verificar autenticación'
      }
    });
  }
};

module.exports = authMiddleware;
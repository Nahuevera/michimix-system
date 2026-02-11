const errorHandler = (err, req, res, next) => {
  console.error('❌ Error:', err);

  // Error de validación
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Error de validación',
        details: err.details
      }
    });
  }

  // Error de autenticación
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'No autorizado'
      }
    });
  }

  // Error de axios (llamadas a otros servicios)
  if (err.response) {
    return res.status(err.response.status || 500).json({
      success: false,
      error: {
        code: 'EXTERNAL_SERVICE_ERROR',
        message: err.response.data?.error?.message || 'Error en servicio externo',
        details: process.env.NODE_ENV === 'development' ? err.response.data : undefined
      }
    });
  }

  // Error genérico
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Error interno del servidor';

  res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message,
      details: process.env.NODE_ENV === 'development' ? err.stack : undefined
    },
    timestamp: new Date().toISOString()
  });
};

module.exports = errorHandler;
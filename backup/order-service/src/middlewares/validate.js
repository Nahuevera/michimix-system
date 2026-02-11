const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const data = property === 'query' ? req.query : req.body;
    
    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Errores de validación',
          details: errors
        }
      });
    }

    // Reemplazar el body/query con los valores validados
    if (property === 'query') {
      req.query = value;
    } else {
      req.body = value;
    }
    
    next();
  };
};

module.exports = validate;

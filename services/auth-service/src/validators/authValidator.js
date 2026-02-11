const Joi = require('joi');

const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Email debe ser válido',
    'any.required': 'Email es requerido'
  }),
  password: Joi.string().min(8).required().messages({
    'string.min': 'Contraseña debe tener al menos 8 caracteres',
    'any.required': 'Contraseña es requerida'
  }),
  role: Joi.string().valid('ADMIN', 'SELLER', 'FACTORY', 'LOGISTICS').default('SELLER')
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().required()
});

const changePasswordSchema = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required().messages({
    'string.min': 'Nueva contraseña debe tener al menos 8 caracteres'
  })
});

module.exports = {
  registerSchema,
  loginSchema,
  refreshSchema,
  changePasswordSchema
};
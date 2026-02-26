const Joi = require('joi');

const PAYMENT_METHODS = ['EFECTIVO', 'CHEQUE', 'TRANSFERENCIA'];

// Schema para crear orden
const createOrderSchema = Joi.object({
  customer_id: Joi.string().uuid().required().messages({
    'string.guid': 'customer_id debe ser un UUID válido',
    'any.required': 'customer_id es requerido'
  }),
  items: Joi.array().items(
    Joi.object({
      product_id: Joi.string().uuid().required(),
      quantity:   Joi.number().integer().min(1).required(),
      unit_price: Joi.number().min(0).required()
    })
  ).min(1).required().messages({
    'array.min': 'Debe incluir al menos un item',
    'any.required': 'items es requerido'
  }),
  // Campos financieros que el frontend calcula y envía
  subtotal:          Joi.number().min(0).required(),
  tax:               Joi.number().min(0).default(0),
  shipping:          Joi.number().min(0).default(0),
  discount:          Joi.number().min(0).default(0),
  total:             Joi.number().min(0).required(),
  // Opcionales
  notes:             Joi.string().max(500).allow('', null),
  shipping_address:  Joi.string().max(500).allow('', null),
  include_tax:       Joi.boolean().default(false),
  apply_discount:    Joi.boolean().default(false),
  discount_type:     Joi.string().allow('', null),
  discount_value:    Joi.number().min(0).default(0),
  discount_percentage: Joi.number().min(0).max(100).default(0),
  // ✅ NUEVO: medio de pago requerido
  payment_method: Joi.string()
    .valid(...PAYMENT_METHODS)
    .required()
    .messages({
      'any.only':    `payment_method debe ser uno de: ${PAYMENT_METHODS.join(', ')}`,
      'any.required': 'payment_method es requerido'
    })
});

// Schema para actualizar orden
const updateOrderSchema = Joi.object({
  customer_id: Joi.string().uuid().required(),
  items: Joi.array().items(
    Joi.object({
      product_id: Joi.string().uuid().required(),
      quantity:   Joi.number().integer().min(1).required(),
      unit_price: Joi.number().min(0).required()
    })
  ).min(1).required(),
  // ✅ NUEVO: permite actualizar el medio de pago
  payment_method: Joi.string().valid(...PAYMENT_METHODS).allow(null)
});

// Schema para cambiar estado
const updateStatusSchema = Joi.object({
  status: Joi.string().valid(
    'PENDIENTE', 'APROBADO', 'RECHAZADO', 
    'PRODUCCION', 'LISTA', 'ENVIADO', 'ENTREGADO', 'CANCELADO'
  ).required(),
  notes: Joi.string().max(500).allow('', null)
});

// Schema para aprobar orden
const approveOrderSchema = Joi.object({
  notes: Joi.string().max(500).allow('', null)
});

// Schema para rechazar orden
const rejectOrderSchema = Joi.object({
  reason: Joi.string().min(10).max(500).required().messages({
    'string.min': 'El motivo debe tener al menos 10 caracteres',
    'any.required': 'El motivo de rechazo es requerido'
  })
});

// Schema para cancelar orden
const cancelOrderSchema = Joi.object({
  reason: Joi.string().min(10).max(500).required().messages({
    'string.min': 'El motivo debe tener al menos 10 caracteres',
    'any.required': 'El motivo de cancelación es requerido'
  })
});

// Schema para queries de listado
const listOrdersQuerySchema = Joi.object({
  page:  Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid(
    'PENDIENTE', 'APROBADO', 'RECHAZADO', 
    'PRODUCCION', 'LISTA', 'ENVIADO', 'ENTREGADO', 'CANCELADO'
  ),
  // ✅ NUEVO: permite filtrar por medio de pago
  payment_method: Joi.string().valid(...PAYMENT_METHODS),
  start_date: Joi.date().iso(),
  end_date:   Joi.date().iso().min(Joi.ref('start_date'))
});

module.exports = {
  createOrderSchema,
  updateOrderSchema,
  updateStatusSchema,
  approveOrderSchema,
  rejectOrderSchema,
  cancelOrderSchema,
  listOrdersQuerySchema,
  PAYMENT_METHODS
};
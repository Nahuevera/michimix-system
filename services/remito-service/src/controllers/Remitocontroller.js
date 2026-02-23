const RemitoGenerator = require('../services/remitoGenerator');
const orderClient = require('../clients/orderClient');
const { handleError } = require('@michimix/middlewares');

// ─── Helper de fecha en zona horaria Argentina ───────────────────────────────
function fechaArgentina(date = new Date()) {
  return date.toLocaleDateString('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function fechaArgentinaLarga(date = new Date()) {
  return date.toLocaleDateString('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const VALID_REMITO_STATUSES = ['APROBADO', 'PRODUCCION', 'LISTA', 'ENVIADO', 'ENTREGADO'];

class RemitoController {
  constructor() {
    this.generatePDF     = this.generatePDF.bind(this);
    this.previewRemito   = this.previewRemito.bind(this);
  }

  async generatePDF(req, res) {
    try {
      const { order_id, remito_data } = req.body;
      const authToken = req.headers.authorization;

      if (!order_id) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'order_id es requerido' }
        });
      }

      const orderData = await orderClient.getOrder(order_id, authToken, req);

      if (!orderData) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Orden no encontrada' }
        });
      }

      if (!VALID_REMITO_STATUSES.includes(orderData.status)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ORDER_STATUS',
            message: `Solo se pueden generar remitos para órdenes con estado: ${VALID_REMITO_STATUSES.join(', ')}`
          }
        });
      }

      const remitoNumber   = remito_data?.numeroRemito || await this.generateRemitoNumber(orderData.id, orderData.order_number);
      const finalRemitoData = {
        numeroRemito:  remitoNumber,
        fecha:         remito_data?.fecha || fechaArgentina(),
        observaciones: remito_data?.observaciones || '',
        bultos:        remito_data?.bultos || '',
      };

      const generator = new RemitoGenerator();
      const pdfBuffer  = await generator.generate(orderData, finalRemitoData);
      const filename   = `Remito_${orderData.order_number}_${fechaArgentina().replace(/\//g, '-')}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', pdfBuffer.length);
      res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
      res.send(pdfBuffer);
    } catch (error) {
      // Caso especial: el order-service devolvió 404 vía axios
      if (error.response?.status === 404) {
        return res.status(404).json({
          success: false,
          error: { code: 'ORDER_NOT_FOUND', message: 'Orden no encontrada en el sistema' }
        });
      }
      return handleError(res, error, 'RemitoController.generatePDF');
    }
  }

  async previewRemito(req, res) {
    try {
      const { order_id } = req.params;
      const authToken    = req.headers.authorization;

      const orderData = await orderClient.getOrder(order_id, authToken, req);

      if (!orderData) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Orden no encontrada' }
        });
      }

      const remitoNumber = await this.generateRemitoNumber(orderData.id, orderData.order_number);

      res.json({
        success: true,
        data: {
          numeroRemito: remitoNumber,
          fecha: fechaArgentina(),
          order: {
            order_number:     orderData.order_number,
            customer_name:    orderData.customer_name,
            customer_email:   orderData.customer_email,
            customer_phone:   orderData.customer_phone,
            shipping_address: orderData.shipping_address,
            total:            orderData.total,
            subtotal:         orderData.subtotal,
            items_count:      orderData.items?.length || 0
          },
          suggested_kilos:  this.calculateTotalKilos(orderData.items),
          suggested_bultos: this.estimateBultos(orderData.items)
        }
      });
    } catch (error) {
      return handleError(res, error, 'RemitoController.previewRemito');
    }
  }

  // Número de remito: R-{order_number}-{DD}{MM}{YYYY}
  // Ejemplo: R-ORD-2602-0044-22022026
  async generateRemitoNumber(orderId, orderNumber) {
    const now = new Date();
    const dd   = now.toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit' }).replace('/', '');
    const mm   = now.toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', month: '2-digit' }).replace('/', '');
    const yyyy = now.getFullYear();
    const base = orderNumber ? orderNumber.replace('ORD-', '') : orderId.slice(-6).toUpperCase();
    return `R-${base}-${dd}${mm}${yyyy}`;
  }

  calculateTotalKilos(items) {
    if (!items || items.length === 0) return '0';
    const total = items.reduce((sum, item) => {
      return sum + (parseFloat(item.weight_kg || 0) * parseInt(item.quantity || 0));
    }, 0);
    return total.toFixed(2);
  }

  estimateBultos(items) {
    if (!items || items.length === 0) return '0';
    return items.reduce((sum, item) => sum + parseInt(item.quantity || 0), 0).toString();
  }
}

module.exports = new RemitoController();
const RemitoGenerator = require('../services/remitoGenerator');
const orderClient = require('../clients/orderClient');
const { handleError } = require('@michimix/middlewares');

const VALID_REMITO_STATUSES = ['APROBADO', 'PRODUCCION', 'LISTA', 'ENVIADO', 'ENTREGADO'];

class RemitoController {
  async generatePDF(req, res) {
    try {
      const { order_id, remito_data } = req.body;

      if (!order_id) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'order_id es requerido' }
        });
      }

      // Pasar req completo para que orderClient use los headers x-user-* del gateway
      const orderResponse = await orderClient.getOrder(order_id, req.headers.authorization, req);

      // El order-service puede devolver { data: {...} } o el objeto directo
      const orderData = orderResponse?.data || orderResponse;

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

      const remitoNumber    = remito_data?.numeroRemito || await this.generateRemitoNumber(orderData.id);
      const finalRemitoData = {
        numeroRemito:  remitoNumber,
        fecha:         remito_data?.fecha || new Date().toLocaleDateString('es-AR'),
        observaciones: remito_data?.observaciones || '',
        bultos:        remito_data?.bultos || '',
        totalKilos:    remito_data?.totalKilos || '',
      };

      const generator = new RemitoGenerator();
      const pdfBuffer  = await generator.generate(orderData, finalRemitoData);
      const filename   = `REMITO_${finalRemitoData.numeroRemito}_${orderData.order_number}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', pdfBuffer.length);
      res.send(pdfBuffer);

    } catch (error) {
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

      const orderResponse = await orderClient.getOrder(order_id, req.headers.authorization, req);
      const orderData = orderResponse?.data || orderResponse;

      if (!orderData) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Orden no encontrada' }
        });
      }

      const remitoNumber = await this.generateRemitoNumber(orderData.id);

      res.json({
        success: true,
        data: {
          numeroRemito: remitoNumber,
          fecha: new Date().toLocaleDateString('es-AR'),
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

  async generateRemitoNumber(orderId) {
    const timestamp = Date.now().toString().slice(-8);
    return `005-A${timestamp}`;
  }

  calculateTotalKilos(items) {
    if (!items?.length) return '0';
    return items.reduce((sum, item) =>
      sum + (parseFloat(item.weight_kg || 0) * parseInt(item.quantity || 0)), 0
    ).toFixed(2);
  }

  estimateBultos(items) {
    if (!items?.length) return '0';
    return items.reduce((sum, item) => sum + parseInt(item.quantity || 0), 0).toString();
  }
}

module.exports = new RemitoController();
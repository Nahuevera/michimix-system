const RemitoGenerator = require('../services/remitoGenerator');
const orderClient = require('../clients/orderClient');

class RemitoController {
  async generatePDF(req, res) {
    try {
      const { order_id, remito_data } = req.body;
      const authToken = req.headers.authorization;

      // Validaciones
      if (!order_id) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'order_id es requerido'
          }
        });
      }

      console.log(`📄 Generando remito para orden: ${order_id}`);

      // Obtener datos completos de la orden desde el Order Service
      const orderData = await orderClient.getOrder(order_id, authToken);

      if (!orderData) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Orden no encontrada'
          }
        });
      }

      // Validar estado de la orden
      const validStatuses = ['APROBADO', 'PRODUCCION', 'LISTA', 'ENVIADO', 'ENTREGADO'];
      if (!validStatuses.includes(orderData.status)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ORDER_STATUS',
            message: `Solo se pueden generar remitos para órdenes con estado: ${validStatuses.join(', ')}`
          }
        });
      }

      // Generar número de remito si no viene en los datos
      const remitoNumber = remito_data?.numeroRemito || 
        await this.generateRemitoNumber(orderData.id);

      // Preparar datos del remito
      const finalRemitoData = {
        numeroRemito: remitoNumber,
        fecha: remito_data?.fecha || new Date().toLocaleDateString('es-AR'),
        observaciones: remito_data?.observaciones || '',
        bultos: remito_data?.bultos || '',
      };

      // Generar PDF
      const generator = new RemitoGenerator();
      const pdfBuffer = await generator.generate(orderData, finalRemitoData);

      // Preparar headers para descarga
      const filename = `REMITO_${finalRemitoData.numeroRemito}_${orderData.order_number}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', pdfBuffer.length);

      console.log(`✅ Remito generado exitosamente: ${filename}`);

      // Enviar PDF
      res.send(pdfBuffer);

    } catch (error) {
      console.error('❌ Error generando remito:', error);
      
      if (error.response?.status === 404) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'ORDER_NOT_FOUND',
            message: 'Orden no encontrada en el sistema'
          }
        });
      }

      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Error al generar el remito',
          details: process.env.NODE_ENV === 'development' ? error.message : undefined
        }
      });
    }
  }

  async previewRemito(req, res) {
    try {
      const { order_id } = req.params;
      const authToken = req.headers.authorization;

      console.log(`👁️ Previsualizando remito para orden: ${order_id}`);

      // Obtener datos de la orden
      const orderData = await orderClient.getOrder(order_id, authToken);

      if (!orderData) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Orden no encontrada'
          }
        });
      }

      // Generar número de remito temporal
      const remitoNumber = await this.generateRemitoNumber(orderData.id);

      // Preparar datos de preview
      const previewData = {
        numeroRemito: remitoNumber,
        fecha: new Date().toLocaleDateString('es-AR'),
        order: {
          order_number: orderData.order_number,
          customer_name: orderData.customer_name,
          customer_email: orderData.customer_email,
          customer_phone: orderData.customer_phone,
          shipping_address: orderData.shipping_address,
          total: orderData.total,
          subtotal: orderData.subtotal,
          items_count: orderData.items?.length || 0
        },
        suggested_kilos: this.calculateTotalKilos(orderData.items),
        suggested_bultos: this.estimateBultos(orderData.items)
      };

      res.json({
        success: true,
        data: previewData
      });

    } catch (error) {
      console.error('❌ Error previsualizando remito:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Error al previsualizar el remito'
        }
      });
    }
  }

  async generateRemitoNumber(orderId) {
    // Generar número de remito basado en timestamp y order_id
    // Formato: 005-A00000XXX
    const timestamp = Date.now().toString().slice(-8);
    return `005-A${timestamp}`;
  }

  calculateTotalKilos(items) {
    if (!items || items.length === 0) return '0';
    
    const total = items.reduce((sum, item) => {
      const weight = parseFloat(item.weight_kg || 0);
      const quantity = parseInt(item.quantity || 0);
      return sum + (weight * quantity);
    }, 0);

    return total.toFixed(2);
  }

  estimateBultos(items) {
    if (!items || items.length === 0) return '0';
    
    // Estimar cantidad de bultos basado en la cantidad total de items
    const totalQuantity = items.reduce((sum, item) => {
      return sum + parseInt(item.quantity || 0);
    }, 0);

    return totalQuantity.toString();
  }
}

module.exports = new RemitoController();
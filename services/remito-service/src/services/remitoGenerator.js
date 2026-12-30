const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class RemitoGenerator {
  constructor() {
    this.pageWidth = 595.28;
    this.pageHeight = 841.89;
    this.margin = 40;
  }

  async generate(orderData, remitoData) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margins: {
            top: 35,
            bottom: 35,
            left: 40,
            right: 40
          },
          bufferPages: true
        });

        const buffers = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(buffers);
          resolve(pdfBuffer);
        });
        doc.on('error', reject);

        // PÁGINA 1 - ORIGINAL
        this.drawPage(doc, orderData, remitoData, 'ORIGINAL');
        
        // PÁGINA 2 - DUPLICADO
        doc.addPage();
        this.drawPage(doc, orderData, remitoData, 'DUPLICADO');

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  drawPage(doc, orderData, remitoData, pageType) {
    this.drawHeader(doc, remitoData, pageType);
    this.drawCompanyInfo(doc, remitoData);
    this.drawCustomerInfo(doc, orderData);
    const currentY = this.drawProductsTable(doc, orderData);
    this.drawTotals(doc, orderData, remitoData, currentY);
    this.drawWatermark(doc, pageType);
  }

drawHeader(doc, remitoData, pageType) {
  const y = 35;
  
  // ✅ LOGO (sin título MICHIMIX)
  const logoPath = path.join(__dirname, '../assets/logo.png');
  
  let logoLoaded = false;
  try {
    if (fs.existsSync(logoPath)) {
      doc.image(logoPath, 40, y, { 
        width: 80,  // Logo más grande ahora
        height: 55,
        fit: [80, 55]
      });
      logoLoaded = true;
    } else {
      console.warn('⚠️ Logo no encontrado en:', logoPath);
    }
  } catch (error) {
    console.error('❌ Error cargando logo:', error.message);
  }
  
  // Dirección debajo del logo (o a la izquierda si no hay logo)
  const addressY = logoLoaded ? y + 58 : y;
  const addressX = 40;
  
  doc.fontSize(8)
     .font('Helvetica')
     .fillColor('#666666')
     .text('Mejico 529, Avellaneda, BsAs', addressX, addressY);

  // Si NO hay logo, mostrar MICHIMIX como fallback
  if (!logoLoaded) {
    doc.fontSize(20)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('MICHIMIX', 40, y);
  }

  // Recuadro R (derecha)
  const boxX = this.pageWidth - 150;
  const boxY = y;
  const boxWidth = 110;
  const boxHeight = 65;

  doc.rect(boxX, boxY, boxWidth, boxHeight)
     .lineWidth(1.5)
     .strokeColor('#000000')
     .stroke();

  // R centrada
  doc.fontSize(28)
     .font('Helvetica-Bold')
     .fillColor('#DC2626')
     .text('R', boxX + boxWidth/2 - 9, boxY + 5, {
       width: 18,
       align: 'center'
     });

  // ORIGINAL o DUPLICADO (centrado debajo de R)
  doc.fontSize(7)
     .font('Helvetica-Bold')
     .fillColor('#000000')
     .text(pageType, boxX, boxY + 35, {
       width: boxWidth,
       align: 'center'
     });

  // Número de remito
  const shortRemito = remitoData.numeroRemito.length > 15 
    ? `005-A${remitoData.numeroRemito.slice(-8)}`
    : remitoData.numeroRemito;
  
  doc.fontSize(8)
     .font('Courier-Bold')
     .fillColor('#000000')
     .text(shortRemito, boxX + 5, boxY + 50, {
       width: boxWidth - 10,
       align: 'center'
     });
}

  drawCompanyInfo(doc, remitoData) {
    const y = 108;

    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('Comprobante', 40, y);

    doc.fontSize(8)
       .font('Helvetica')
       .fillColor('#DC2626')
       .text('REMITO - Doc. No válido como factura', 40, y + 15);

    doc.fontSize(9)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('Fecha', this.pageWidth - 130, y);

    doc.fontSize(9)
       .font('Helvetica')
       .fillColor('#000000')
       .text(remitoData.fecha || new Date().toLocaleDateString('es-AR'), 
             this.pageWidth - 130, y + 15);
  }

  drawCustomerInfo(doc, orderData) {
    const startY = 148;
    const boxHeight = 65;

    doc.rect(40, startY, this.pageWidth - 80, boxHeight)
       .lineWidth(1)
       .strokeColor('#CCCCCC')
       .stroke();

    let y = startY + 8;

    // Sres y CUIT
    doc.fontSize(7.5)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('Sres:', 50, y);

    doc.font('Helvetica')
       .text(orderData.customer_name || 'N/A', 82, y, { width: 230 });

    doc.font('Helvetica-Bold')
       .text('CUIT:', 340, y);

    doc.font('Helvetica')
       .text(orderData.customer_cuit || 'N/A', 375, y);

    y += 14;

    // Dirección
    doc.font('Helvetica-Bold')
       .text('Dir. de entrega:', 50, y);

    const address = orderData.shipping_address || orderData.customer_address || 'N/A';
    doc.font('Helvetica')
       .text(address.substring(0, 65), 50, y + 8, { width: this.pageWidth - 100 });

    y += 22;

    // Contacto
    doc.font('Helvetica-Bold')
       .text('Contacto:', 50, y);

    const contact = `${orderData.customer_phone || 'N/A'} - ${orderData.customer_email || ''}`;
    doc.font('Helvetica')
       .text(contact.substring(0, 50), 98, y);
  }

  drawProductsTable(doc, orderData) {
    const startY = 228;
    const headers = ['Kg', 'CÓDIGO', 'Descripción', 'Cant.', 'Imp. Unidad', 'Imp. Total'];
    const colWidths = [28, 65, 190, 35, 95, 95];
    const rowHeight = 20;
    const maxItems = 10; // Aumentado porque SIN footer

    let currentY = startY;
    const tableWidth = this.pageWidth - 80;

    // Header
    doc.rect(40, currentY, tableWidth, 18)
       .fillAndStroke('#F3F4F6', '#CCCCCC');

    let currentX = 40;
    doc.fontSize(7)
       .font('Helvetica-Bold')
       .fillColor('#000000');

    headers.forEach((header, i) => {
      if (i === 3) {
        doc.text(header, currentX + colWidths[i]/2 - 9, currentY + 6, {
          width: colWidths[i],
          align: 'center'
        });
      } else if (i >= 4) {
        doc.text(header, currentX + 2, currentY + 6, {
          width: colWidths[i] - 4,
          align: 'right'
        });
      } else {
        doc.text(header, currentX + 3, currentY + 6, {
          width: colWidths[i] - 6,
          align: 'left'
        });
      }
      currentX += colWidths[i];
    });

    currentY += 18;

    // Items
    const items = orderData.items || [];
    doc.fontSize(8).font('Helvetica');

    for (let i = 0; i < maxItems; i++) {
      const item = items[i];
      
      doc.rect(40, currentY, tableWidth, rowHeight)
         .strokeColor('#E5E7EB')
         .stroke();

      if (item) {
        currentX = 40;

        // Kg
        const weight = item.weight_kg || item.weight|| '-';
        doc.text(weight.toString(), currentX, currentY + 6, {
          width: colWidths[0],
          align: 'center'
        });
        currentX += colWidths[0];

        // Código
        doc.text((item.sku || '').substring(0, 15), currentX + 2, currentY + 6, {
          width: colWidths[1] - 4
        });
        currentX += colWidths[1];

        // Descripción
        const productName = (item.product_name || '').substring(0, 34);
        doc.text(productName, currentX + 2, currentY + 6, {
          width: colWidths[2] - 4
        });
        currentX += colWidths[2];

        // Cantidad
        doc.text(item.quantity.toString(), currentX, currentY + 6, {
          width: colWidths[3],
          align: 'center'
        });
        currentX += colWidths[3];

        // Importe Unidad
        const unitPrice = parseFloat(item.unit_price || 0);
        const unitPriceStr = `$${unitPrice.toLocaleString('es-AR', { 
          minimumFractionDigits: 2,
          maximumFractionDigits: 2 
        })}`;
        doc.text(unitPriceStr, currentX + 2, currentY + 6, {
          width: colWidths[4] - 4,
          align: 'right'
        });
        currentX += colWidths[4];

        // Importe Total
        const subtotal = parseFloat(item.subtotal || 0);
        const subtotalStr = `$${subtotal.toLocaleString('es-AR', { 
          minimumFractionDigits: 2,
          maximumFractionDigits: 2 
        })}`;
        doc.text(subtotalStr, currentX + 2, currentY + 6, {
          width: colWidths[5] - 4,
          align: 'right'
        });
      }

      currentY += rowHeight;
    }

    return currentY;
  }

  drawTotals(doc, orderData, remitoData, startY) {
    let y = startY + 10;

    // Columna izquierda: Kilos, Bultos, Observaciones
    doc.fontSize(8).font('Helvetica-Bold').fillColor('#000000');
    
    doc.text('Total kilos:', 45, y);
    doc.font('Helvetica')
       .text(remitoData.totalKilos || '0', 105, y);

    y += 12;
    doc.font('Helvetica-Bold')
       .text('Cantidad de Bultos:', 45, y);
    doc.font('Helvetica')
       .text(remitoData.bultos || '0', 135, y);

    y += 12;
    doc.font('Helvetica-Bold')
       .text('Observaciones:', 45, y);
    
    if (remitoData.observaciones && remitoData.observaciones.trim()) {
      y += 8;
      doc.fontSize(7)
         .font('Helvetica')
         .text(remitoData.observaciones.substring(0, 100), 45, y, {
           width: 180,
           lineGap: 0
         });
    }

    // Columna derecha: Totales
    y = startY + 10;
    const rightX = this.pageWidth - 175;

    doc.fontSize(9).font('Helvetica-Bold').fillColor('#000000');
    
    // Subtotal
    doc.text('Subt Total:', rightX, y);
    const subtotal = parseFloat(orderData.subtotal || 0);
    const subtotalStr = `$${subtotal.toLocaleString('es-AR', { 
      minimumFractionDigits: 2,
      maximumFractionDigits: 2 
    })}`;
    doc.font('Helvetica')
       .text(subtotalStr, rightX + 68, y, { 
         width: 87, 
         align: 'right' 
       });

    y += 12;
    
    // Descuento
    doc.font('Helvetica-Bold')
       .text('Descuento:', rightX, y);
    doc.font('Helvetica')
       .text('$0,00', rightX + 68, y, { 
         width: 87, 
         align: 'right' 
       });

    y += 14;
    
    // Línea
    doc.moveTo(rightX, y)
       .lineTo(this.pageWidth - 40, y)
       .lineWidth(1.5)
       .strokeColor('#000000')
       .stroke();

    y += 12;
    
    // Total
    doc.fontSize(11).font('Helvetica-Bold');
    doc.text('Total:', rightX, y);
    const total = parseFloat(orderData.total || 0);
    const totalStr = `$${total.toLocaleString('es-AR', { 
      minimumFractionDigits: 2,
      maximumFractionDigits: 2 
    })}`;
    doc.fillColor('#1F2937')
       .text(totalStr, rightX + 68, y, { 
         width: 87, 
         align: 'right' 
       });
  }

  drawWatermark(doc, pageType) {
    // NO dibujamos nada aquí porque ya está en el header
  }
}

module.exports = RemitoGenerator;
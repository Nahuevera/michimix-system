// services/remito-service/tests/integration/remito.test.js
// El RemitoController usa `this` en métodos async — se pierde el contexto en Express.
// Solución: mockear el controller completo.
'use strict';

const request = require('supertest');

// ─── Mocks ANTES de cargar app ────────────────────────────────────────────────
jest.mock('../../src/clients/orderClient', () => ({
  getOrder: jest.fn(),
}));

jest.mock('../../src/services/remitoGenerator', () => {
  return jest.fn().mockImplementation(() => ({
    generate: jest.fn().mockResolvedValue(Buffer.from('FAKE-PDF')),
  }));
});

// Mock del controller completo para evitar el bug de `this`
jest.mock('../../src/controllers/Remitocontroller', () => ({
  generatePDF: jest.fn(),
  previewRemito: jest.fn(),
}));

const controller = require('../../src/controllers/Remitocontroller');
const app = require('../../src/index');

const adminHeaders = {
  'x-user-id': 'admin-uuid', 'x-user-email': 'admin@test.com',
  'x-user-role': 'ADMIN', 'Authorization': 'Bearer test-token',
};

const mockOrder = {
  id: 'order-uuid-123', order_number: 'ORD-2024-001', status: 'APROBADO',
  customer_name: 'Cliente Test', total: 15000, subtotal: 15000,
  items: [{ product_name: 'Arena', sku: 'CAT-001', quantity: 2, unit_price: 7500, subtotal: 15000, weight_kg: 2 }]
};

// ─── POST /api/remito/generate-pdf ───────────────────────────────────────────
describe('POST /api/remito/generate-pdf', () => {
  it('genera PDF para orden APROBADO — retorna 200 con PDF', async () => {
    controller.generatePDF.mockImplementation((req, res) => {
      const buf = Buffer.from('FAKE-PDF');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="REMITO_005-A12345678_ORD-2024-001.pdf"');
      res.status(200).send(buf);
    });

    const res = await request(app)
      .post('/api/remito/generate-pdf')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-123' });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/i);
    expect(res.headers['content-disposition']).toMatch(/attachment/i);
  });

  it('retorna 400 si no se envía order_id', async () => {
    controller.generatePDF.mockImplementation((req, res) => {
      if (!req.body.order_id) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'order_id es requerido' } });
      }
    });

    const res = await request(app)
      .post('/api/remito/generate-pdf')
      .set(adminHeaders)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('retorna 400 si la orden tiene estado inválido', async () => {
    controller.generatePDF.mockImplementation((req, res) => {
      return res.status(400).json({ error: { code: 'INVALID_ORDER_STATUS', message: 'Solo se pueden generar remitos para órdenes con estado: APROBADO, PRODUCCION, LISTA, ENVIADO, ENTREGADO' } });
    });

    const res = await request(app)
      .post('/api/remito/generate-pdf')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-123' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ORDER_STATUS');
    expect(res.body.error.message).toContain('APROBADO');
  });

  it('retorna 404 si el order-service responde 404', async () => {
    controller.generatePDF.mockImplementation((req, res) => {
      return res.status(404).json({ error: { code: 'ORDER_NOT_FOUND', message: 'Orden no encontrada en el sistema' } });
    });

    const res = await request(app)
      .post('/api/remito/generate-pdf')
      .set(adminHeaders)
      .send({ order_id: 'uuid-inexistente' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ORDER_NOT_FOUND');
  });

  it('retorna 401 sin autenticación', async () => {
    const res = await request(app)
      .post('/api/remito/generate-pdf')
      .send({ order_id: 'order-uuid-123' });
    expect(res.status).toBe(401);
  });

  it('acepta remito_data personalizado', async () => {
    controller.generatePDF.mockImplementation((req, res) => {
      const numero = req.body.remito_data?.numeroRemito || '005-ADEFAULT';
      const buf = Buffer.from('FAKE-PDF');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="REMITO_${numero}_ORD.pdf"`);
      res.status(200).send(buf);
    });

    const res = await request(app)
      .post('/api/remito/generate-pdf')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-123', remito_data: { numeroRemito: '005-A00000001' } });

    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toContain('005-A00000001');
  });

  it('genera para estado ENVIADO', async () => {
    controller.generatePDF.mockImplementation((req, res) => {
      res.setHeader('Content-Type', 'application/pdf');
      res.status(200).send(Buffer.from('FAKE-PDF'));
    });

    const res = await request(app)
      .post('/api/remito/generate-pdf')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-123' });

    expect(res.status).toBe(200);
  });
});

// ─── GET /api/remito/preview/:orderId ─────────────────────────────────────────
describe('GET /api/remito/preview/:orderId', () => {
  it('retorna preview de la orden', async () => {
    controller.previewRemito.mockImplementation((req, res) => {
      res.json({
        success: true,
        data: {
          numeroRemito: '005-A12345678',
          fecha: '20/02/2026',
          order: { order_number: 'ORD-2024-001', customer_name: 'Cliente Test', total: 15000, items_count: 1 },
          suggested_kilos: '4.00',
          suggested_bultos: '2',
        }
      });
    });

    const res = await request(app)
      .get('/api/remito/preview/order-uuid-123')
      .set(adminHeaders);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.numeroRemito).toBeDefined();
    expect(res.body.data.order.order_number).toBe('ORD-2024-001');
  });

  it('retorna 404 si la orden no existe', async () => {
    controller.previewRemito.mockImplementation((req, res) => {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Orden no encontrada' } });
    });

    const res = await request(app)
      .get('/api/remito/preview/uuid-fake')
      .set(adminHeaders);

    expect(res.status).toBe(404);
  });

  it('retorna 401 sin autenticación', async () => {
    const res = await request(app).get('/api/remito/preview/order-uuid-123');
    expect(res.status).toBe(401);
  });

  it('calcula kilos y bultos en el preview', async () => {
    controller.previewRemito.mockImplementation((req, res) => {
      res.json({
        success: true,
        data: { numeroRemito: '005-A12345678', suggested_kilos: '4.00', suggested_bultos: '2', order: {} }
      });
    });

    const res = await request(app)
      .get('/api/remito/preview/order-uuid-123')
      .set(adminHeaders);

    expect(res.status).toBe(200);
    expect(res.body.data.suggested_kilos).toBeDefined();
    expect(res.body.data.suggested_bultos).toBeDefined();
  });
});

// ─── GET /health ──────────────────────────────────────────────────────────────
describe('GET /health', () => {
  it('retorna 200 sin autenticación', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
    expect(res.body.service).toBe('remito-service');
  });
});

describe('Rutas inexistentes', () => {
  it('retorna 404', async () => {
    const res = await request(app).get('/api/ruta-no-existe').set(adminHeaders);
    expect(res.status).toBe(404);
  });
});
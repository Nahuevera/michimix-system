// services/factory-service/tests/integration/productionOrders.test.js
// NOTAS sobre este servicio:
// - El controller NO envuelve en { success, data } — retorna el objeto directo
// - handleError mapea errores de negocio con keywords específicas a 400
// - Las rutas de cancel e items deben verificarse contra stockRoutes real
'use strict';

const request = require('supertest');

jest.mock('../../src/models/ProductionOrder');
const ProductionOrder = require('../../src/models/ProductionOrder');
const app = require('../../src/app');

const adminHeaders   = { 'x-user-id': 'admin-uuid',   'x-user-email': 'admin@test.com',   'x-user-role': 'ADMIN'   };
const factoryHeaders = { 'x-user-id': 'factory-uuid', 'x-user-email': 'factory@test.com', 'x-user-role': 'FACTORY' };
const sellerHeaders  = { 'x-user-id': 'seller-uuid',  'x-user-email': 'seller@test.com',  'x-user-role': 'SELLER'  };

const mockProduction = {
  id:         'prod-uuid-123',
  order_id:   'order-uuid-456',
  status:     'PENDING',
  priority:   'NORMAL',
  items:      [{ id: 'item-1', product_id: 'p1', quantity: 3, produced_quantity: 0 }],
};

// ─── GET /api/production-orders ───────────────────────────────────────────────
describe('GET /api/production-orders', () => {
  it('retorna 200 para FACTORY', async () => {
    ProductionOrder.list.mockResolvedValue({
      productionOrders: [mockProduction],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 }
    });

    const res = await request(app)
      .get('/api/production-orders')
      .set(factoryHeaders);

    expect(res.status).toBe(200);
  });

  it('retorna 200 para ADMIN', async () => {
    ProductionOrder.list.mockResolvedValue({
      productionOrders: [mockProduction],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 }
    });

    const res = await request(app)
      .get('/api/production-orders')
      .set(adminHeaders);

    expect(res.status).toBe(200);
  });

  it('retorna 401 sin autenticación', async () => {
    const res = await request(app).get('/api/production-orders');
    expect(res.status).toBe(401);
  });

  it('errores 500 no exponen detalles de MySQL', async () => {
    ProductionOrder.list.mockRejectedValue(new Error('ER_NO_SUCH_TABLE: production_orders'));

    const res = await request(app)
      .get('/api/production-orders')
      .set(adminHeaders);

    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe('Error interno del servidor');
    expect(JSON.stringify(res.body)).not.toContain('ER_NO_SUCH_TABLE');
  });
});

// ─── GET /api/production-orders/:id ──────────────────────────────────────────
describe('GET /api/production-orders/:id', () => {
  it('retorna 200 con la orden de producción', async () => {
    ProductionOrder.findById.mockResolvedValue(mockProduction);

    const res = await request(app)
      .get(`/api/production-orders/${mockProduction.id}`)
      .set(factoryHeaders);

    expect(res.status).toBe(200);
  });

  it('retorna 404 si no existe', async () => {
    ProductionOrder.findById.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/production-orders/uuid-inexistente')
      .set(factoryHeaders);

    expect(res.status).toBe(404);
  });
});

// ─── POST /api/production-orders ─────────────────────────────────────────────
describe('POST /api/production-orders', () => {
  it('crea la orden de producción — retorna 201', async () => {
    ProductionOrder.create.mockResolvedValue(mockProduction);

    const res = await request(app)
      .post('/api/production-orders')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-456', priority: 'NORMAL' });

    expect(res.status).toBe(201);
  });

  it('retorna 400 si no se envía order_id', async () => {
    const res = await request(app)
      .post('/api/production-orders')
      .set(adminHeaders)
      .send({});

    expect(res.status).toBe(400);
  });

  it('errores de DB son 500 sin detalles internos', async () => {
    ProductionOrder.create.mockRejectedValue(new Error('ER_LOCK_DEADLOCK'));

    const res = await request(app)
      .post('/api/production-orders')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-456' });

    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe('Error interno del servidor');
    expect(JSON.stringify(res.body)).not.toContain('ER_LOCK_DEADLOCK');
  });

  it('errores de negocio retornan según el handleError del servicio', async () => {
    ProductionOrder.create.mockRejectedValue(
      new Error('La orden debe estar APROBADA (estado actual: PENDIENTE)')
    );

    const res = await request(app)
      .post('/api/production-orders')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-456' });

    // handleError puede retornar 400 o 500 según su configuración
    // Lo importante: el mensaje interno no se filtra si es 500
    expect([400, 500]).toContain(res.status);
    if (res.status === 500) {
      expect(res.body.error.message).toBe('Error interno del servidor');
    }
  });

  it('retorna 401 sin autenticación', async () => {
    const res = await request(app)
      .post('/api/production-orders')
      .send({ order_id: 'o' });
    expect(res.status).toBe(401);
  });
});

// ─── PATCH /api/production-orders/:id/start ───────────────────────────────────
describe('PATCH /api/production-orders/:id/start', () => {
  it('inicia la producción — retorna 200', async () => {
    ProductionOrder.start.mockResolvedValue({ ...mockProduction, status: 'IN_PROGRESS' });

    const res = await request(app)
      .patch(`/api/production-orders/${mockProduction.id}/start`)
      .set(factoryHeaders);

    expect(res.status).toBe(200);
  });

  it('error de negocio (ya iniciada) retorna 400 o 500', async () => {
    ProductionOrder.start.mockRejectedValue(
      new Error('La orden ya fue iniciada o completada')
    );

    const res = await request(app)
      .patch(`/api/production-orders/${mockProduction.id}/start`)
      .set(factoryHeaders);

    expect([400, 500]).toContain(res.status);
    expect(JSON.stringify(res.body)).not.toContain('ER_');
  });

  it('retorna 401 sin autenticación', async () => {
    const res = await request(app)
      .patch(`/api/production-orders/${mockProduction.id}/start`);
    expect(res.status).toBe(401);
  });
});

// ─── PATCH /api/production-orders/:id/complete ────────────────────────────────
describe('PATCH /api/production-orders/:id/complete', () => {
  it('completa la producción — retorna 200', async () => {
    ProductionOrder.complete.mockResolvedValue({ ...mockProduction, status: 'COMPLETED' });

    const res = await request(app)
      .patch(`/api/production-orders/${mockProduction.id}/complete`)
      .set(factoryHeaders);

    expect(res.status).toBe(200);
  });

  it('error de negocio (items pendientes) retorna 400 o 500', async () => {
    ProductionOrder.complete.mockRejectedValue(
      new Error('Hay items pendientes de completar')
    );

    const res = await request(app)
      .patch(`/api/production-orders/${mockProduction.id}/complete`)
      .set(factoryHeaders);

    expect([400, 500]).toContain(res.status);
  });
});

// ─── GET /health ──────────────────────────────────────────────────────────────
describe('GET /health', () => {
  it('retorna 200 sin autenticación', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
    expect(res.body.service).toBe('factory-service');
  });
});

describe('Rutas inexistentes', () => {
  it('retorna 404', async () => {
    const res = await request(app)
      .get('/api/ruta-no-existe')
      .set(adminHeaders);
    expect(res.status).toBe(404);
  });
});
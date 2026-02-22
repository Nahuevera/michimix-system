// services/order-service/tests/integration/production.test.js
'use strict';

const request = require('supertest');

jest.mock('../../src/models/Production');

const Production = require('../../src/models/Production');
const app        = require('../../src/app');

const adminHeaders   = { 'x-user-id': 'admin-uuid',   'x-user-email': 'admin@test.com',   'x-user-role': 'ADMIN'   };
const factoryHeaders = { 'x-user-id': 'factory-uuid', 'x-user-email': 'factory@test.com', 'x-user-role': 'FACTORY' };

const mockProduction = {
  id:       'prod-uuid-123',
  order_id: 'order-uuid-456',
  status:   'PENDING',
  priority: 'NORMAL',
};

// ─── POST /api/production-orders ─────────────────────────────────────────────
describe('POST /api/production-orders', () => {
  it('retorna 400 si no se pasa order_id', async () => {
    const res = await request(app)
      .post('/api/production-orders')
      .set(adminHeaders)
      .send({});

    expect(res.status).toBe(400);
  });

  it('crea la orden de producción correctamente', async () => {
    Production.create.mockResolvedValue(mockProduction);

    const res = await request(app)
      .post('/api/production-orders')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-456', priority: 'NORMAL' });

    expect(res.status).toBe(201);
    expect(res.body.id).toBe('prod-uuid-123');
  });

  it('retorna 400 si la orden no está APROBADA (error de negocio)', async () => {
    Production.create.mockRejectedValue(
      new Error('Solo se pueden crear órdenes de producción para órdenes APROBADAS')
    );

    const res = await request(app)
      .post('/api/production-orders')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-456' });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('APROBADAS');
  });

  it('retorna 400 si ya existe una orden de producción', async () => {
    Production.create.mockRejectedValue(
      new Error('Ya existe una orden de producción para esta orden')
    );

    const res = await request(app)
      .post('/api/production-orders')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-456' });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('Ya existe');
  });

  it('los 500 no exponen detalles internos', async () => {
    Production.create.mockRejectedValue(new Error('ER_LOCK_DEADLOCK: deadlock found'));

    const res = await request(app)
      .post('/api/production-orders')
      .set(adminHeaders)
      .send({ order_id: 'order-uuid-456' });

    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe('Error interno del servidor');
    expect(JSON.stringify(res.body)).not.toContain('DEADLOCK');
  });
});

// ─── GET /api/production-orders ───────────────────────────────────────────────
describe('GET /api/production-orders', () => {
  it('retorna lista de órdenes de producción', async () => {
    Production.list.mockResolvedValue({ productions: [mockProduction], total: 1 });

    const res = await request(app)
      .get('/api/production-orders')
      .set(factoryHeaders);

    expect(res.status).toBe(200);
  });

  it('retorna 401 sin autenticación', async () => {
    const res = await request(app).get('/api/production-orders');
    expect(res.status).toBe(401);
  });
});

// ─── PATCH /api/production-orders/:id/start ───────────────────────────────────
describe('PATCH /api/production-orders/:id/start', () => {
  it('inicia la producción correctamente', async () => {
    Production.startProduction.mockResolvedValue({ ...mockProduction, status: 'IN_PROGRESS' });

    const res = await request(app)
      .patch(`/api/production-orders/${mockProduction.id}/start`)
      .set(factoryHeaders);

    expect(res.status).toBe(200);
  });

  it('retorna 400 si la producción no está PENDING (error de negocio)', async () => {
    Production.startProduction.mockRejectedValue(
      new Error('Solo se pueden iniciar órdenes PENDIENTES')
    );

    const res = await request(app)
      .patch(`/api/production-orders/${mockProduction.id}/start`)
      .set(factoryHeaders);

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('PENDIENTES');
  });
});

// ─── PATCH /api/production-orders/:id/complete ────────────────────────────────
describe('PATCH /api/production-orders/:id/complete', () => {
  it('completa la producción correctamente', async () => {
    Production.completeProduction.mockResolvedValue({ ...mockProduction, status: 'COMPLETED' });

    const res = await request(app)
      .patch(`/api/production-orders/${mockProduction.id}/complete`)
      .set(factoryHeaders);

    expect(res.status).toBe(200);
  });

  it('retorna 400 si no está EN PROGRESO (error de negocio)', async () => {
    Production.completeProduction.mockRejectedValue(
      new Error('Solo se pueden completar órdenes EN PROGRESO')
    );

    const res = await request(app)
      .patch(`/api/production-orders/${mockProduction.id}/complete`)
      .set(factoryHeaders);

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('EN PROGRESO');
  });
});
// services/order-service/tests/integration/orders.test.js
'use strict';

const request = require('supertest');

jest.mock('../../src/models/Order');
jest.mock('../../src/models/Customer');
jest.mock('../../src/services/stockClient');
jest.mock('../../src/services/notificationClient');

const Order            = require('../../src/models/Order');
const Customer         = require('../../src/models/Customer');
const stockClient      = require('../../src/services/stockClient');
const notificationClient = require('../../src/services/notificationClient');
const app              = require('../../src/app');

// Headers del gateway para cada rol
const adminHeaders  = { 'x-user-id': 'admin-uuid',  'x-user-email': 'admin@test.com',  'x-user-role': 'ADMIN'  };
const sellerHeaders = { 'x-user-id': 'seller-uuid', 'x-user-email': 'seller@test.com', 'x-user-role': 'SELLER' };

const mockOrder = {
  id:           'order-uuid-123',
  order_number: 'ORD-2024-0001',
  customer_id:  'customer-uuid',
  seller_id:    'seller-uuid',
  status:       'PENDIENTE',
  subtotal:     1000,
  tax:          210,
  total:        1210,
  items:        [{ product_id: 'prod-1', quantity: 2, unit_price: 500 }],
};

// ─── POST /api/orders ─────────────────────────────────────────────────────────
describe('POST /api/orders', () => {
  beforeEach(() => {
    stockClient.checkAvailability.mockResolvedValue({ success: true, data: { all_available: true } });
    stockClient.reserveStock.mockResolvedValue({ success: true });
    Customer.findByEmailOrPhone.mockResolvedValue(null);
    Customer.create.mockResolvedValue({ id: 'customer-uuid' });
    Order.create.mockResolvedValue(mockOrder);
  });

  it('retorna 201 con la orden creada', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set(sellerHeaders)
      .send({
        customer_id: 'customer-uuid',
        items:       [{ product_id: 'prod-1', quantity: 2, unit_price: 500 }],
        subtotal:    1000,
        total:       1000,
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('order');
    expect(res.body.order.order_number).toBe('ORD-2024-0001');
  });

  it('retorna 400 si no hay items', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set(sellerHeaders)
      .send({ customer_id: 'c', items: [], subtotal: 0, total: 0 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('retorna 400 si falta subtotal o total', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set(sellerHeaders)
      .send({ customer_id: 'c', items: [{ product_id: 'p', quantity: 1, unit_price: 100 }] });

    expect(res.status).toBe(400);
  });

  it('retorna 400 si el stock no está disponible', async () => {
    stockClient.checkAvailability.mockResolvedValue({
      success: true,
      data: {
        all_available: false,
        items: [{ product_id: 'prod-1', available: false, requested: 2, available_stock: 0 }]
      }
    });

    const res = await request(app)
      .post('/api/orders')
      .set(sellerHeaders)
      .send({
        customer_id: 'customer-uuid',
        items:       [{ product_id: 'prod-1', quantity: 2, unit_price: 500 }],
        subtotal:    1000, total: 1000,
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Stock insuficiente');
  });

  it('crea la orden aunque el stock-service falle (fallo silencioso)', async () => {
    stockClient.checkAvailability.mockRejectedValue(new Error('stock-service timeout'));
    Order.create.mockResolvedValue(mockOrder);

    const res = await request(app)
      .post('/api/orders')
      .set(sellerHeaders)
      .send({
        customer_id: 'customer-uuid',
        items:       [{ product_id: 'prod-1', quantity: 2, unit_price: 500 }],
        subtotal:    1000, total: 1000,
      });

    expect(res.status).toBe(201);
  });

  it('retorna 401 sin headers de autenticación', async () => {
    const res = await request(app).post('/api/orders').send({});
    expect(res.status).toBe(401);
  });

  it('los errores 500 no exponen detalles internos', async () => {
    Order.create.mockRejectedValue(new Error('ER_NO_SUCH_TABLE: orders'));

    const res = await request(app)
      .post('/api/orders')
      .set(sellerHeaders)
      .send({
        customer_id: 'c',
        items:       [{ product_id: 'p', quantity: 1, unit_price: 100 }],
        subtotal:    100, total: 100,
      });

    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe('Error interno del servidor');
    expect(JSON.stringify(res.body)).not.toContain('ER_NO_SUCH_TABLE');
  });
});

// ─── GET /api/orders ──────────────────────────────────────────────────────────
describe('GET /api/orders', () => {
  it('retorna lista de órdenes', async () => {
    Order.list.mockResolvedValue({ orders: [mockOrder], total: 1, page: 1 });

    const res = await request(app)
      .get('/api/orders')
      .set(sellerHeaders);

    expect(res.status).toBe(200);
  });

  it('SELLER solo ve sus propias órdenes (seller_id filter aplicado en model)', async () => {
    Order.list.mockResolvedValue({ orders: [], total: 0 });

    await request(app).get('/api/orders').set(sellerHeaders);

    expect(Order.list).toHaveBeenCalledWith(
      expect.objectContaining({ seller_id: 'seller-uuid' })
    );
  });

  it('ADMIN ve todas las órdenes (sin seller_id filter)', async () => {
    Order.list.mockResolvedValue({ orders: [], total: 0 });

    await request(app).get('/api/orders').set(adminHeaders);

    const callArg = Order.list.mock.calls[0][0];
    expect(callArg.seller_id).toBeUndefined();
  });
});

// ─── GET /api/orders/:id ──────────────────────────────────────────────────────
describe('GET /api/orders/:id', () => {
  it('retorna la orden por ID', async () => {
    Order.findById.mockResolvedValue(mockOrder);

    const res = await request(app)
      .get(`/api/orders/${mockOrder.id}`)
      .set(adminHeaders);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(mockOrder.id);
  });

  it('retorna 404 si no existe', async () => {
    Order.findById.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/orders/uuid-inexistente')
      .set(adminHeaders);

    expect(res.status).toBe(404);
  });

  it('SELLER recibe 403 si intenta ver orden de otro vendedor', async () => {
    Order.findById.mockResolvedValue({ ...mockOrder, seller_id: 'otro-seller-uuid' });

    const res = await request(app)
      .get(`/api/orders/${mockOrder.id}`)
      .set(sellerHeaders); // seller-uuid ≠ otro-seller-uuid

    expect(res.status).toBe(403);
  });
});

// ─── PATCH /api/orders/:id/status ────────────────────────────────────────────
describe('PATCH /api/orders/:id/status', () => {
  beforeEach(() => {
    Order.findById.mockResolvedValue(mockOrder);
    Order.updateStatus.mockResolvedValue({ ...mockOrder, status: 'APROBADO' });
    stockClient.releaseStock.mockResolvedValue({ success: true });
    notificationClient.sendToRole.mockResolvedValue({ success: true });
  });

  it('retorna 403 si no es ADMIN', async () => {
    const res = await request(app)
      .patch(`/api/orders/${mockOrder.id}/status`)
      .set(sellerHeaders)
      .send({ status: 'APROBADO' });

    expect(res.status).toBe(403);
  });

  it('retorna 400 con estado inválido', async () => {
    const res = await request(app)
      .patch(`/api/orders/${mockOrder.id}/status`)
      .set(adminHeaders)
      .send({ status: 'ESTADO_INVALIDO' });

    expect(res.status).toBe(400);
  });

  it('retorna 404 si la orden no existe', async () => {
    Order.findById.mockResolvedValue(null);

    const res = await request(app)
      .patch(`/api/orders/uuid-no-existe/status`)
      .set(adminHeaders)
      .send({ status: 'APROBADO' });

    expect(res.status).toBe(404);
  });

  it('actualiza el estado correctamente', async () => {
    const axios = require('axios');
    axios.post.mockResolvedValue({ data: { id: 'prod-uuid' } });

    const res = await request(app)
      .patch(`/api/orders/${mockOrder.id}/status`)
      .set(adminHeaders)
      .send({ status: 'APROBADO' });

    expect(res.status).toBe(200);
    expect(res.body.order.status).toBe('APROBADO');
  });

  it('libera stock al rechazar una orden', async () => {
    const res = await request(app)
      .patch(`/api/orders/${mockOrder.id}/status`)
      .set(adminHeaders)
      .send({ status: 'RECHAZADO', notes: 'Sin motivo' });

    expect(res.status).toBe(200);
    expect(stockClient.releaseStock).toHaveBeenCalled();
  });
});

// ─── DELETE /api/orders/:id ───────────────────────────────────────────────────
describe('DELETE /api/orders/:id (cancel)', () => {
  it('cancela la orden y libera stock', async () => {
    Order.findById.mockResolvedValue({ ...mockOrder, seller_id: 'seller-uuid' });
    Order.delete.mockResolvedValue({ ...mockOrder, status: 'CANCELADO' });
    stockClient.releaseStock.mockResolvedValue({ success: true });

    const res = await request(app)
      .delete(`/api/orders/${mockOrder.id}`)
      .set(sellerHeaders);

    expect(res.status).toBe(200);
    expect(stockClient.releaseStock).toHaveBeenCalled();
  });

  it('retorna 400 si la orden está en producción', async () => {
    Order.findById.mockResolvedValue({ ...mockOrder, status: 'PRODUCCION', seller_id: 'seller-uuid' });

    const res = await request(app)
      .delete(`/api/orders/${mockOrder.id}`)
      .set(sellerHeaders);

    expect(res.status).toBe(400);
  });
});

// ─── GET /health ──────────────────────────────────────────────────────────────
describe('GET /health', () => {
  it('retorna 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
  });
});

describe('Rutas inexistentes', () => {
  it('retorna 404 con NOT_FOUND', async () => {
    const res = await request(app).get('/api/ruta-inexistente').set(adminHeaders);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
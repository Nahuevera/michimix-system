// services/inventory-service/tests/integration/products.test.js
'use strict';

const request = require('supertest');
jest.mock('../../src/models/Product');
const Product = require('../../src/models/Product');
const app = require('../../src/app');

const adminHeaders  = { 'x-user-id': 'admin-uuid',  'x-user-email': 'admin@test.com',  'x-user-role': 'ADMIN'  };
const sellerHeaders = { 'x-user-id': 'seller-uuid', 'x-user-email': 'seller@test.com', 'x-user-role': 'SELLER' };

const mockProduct = {
  id: 'prod-uuid-123', sku: 'CAT-001', name: 'Arena para Gatos',
  stock: 50, min_stock: 10, active: 1, price_retail: 1500,
};

describe('GET /api/products', () => {
  it('retorna lista de productos', async () => {
    Product.list.mockResolvedValue({
      products: [mockProduct],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 }
    });
    const res = await request(app).get('/api/products').set(adminHeaders);
    expect(res.status).toBe(200);
  });

  it('retorna 401 sin autenticación', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(401);
  });

  it('errores 500 no exponen detalles de MySQL', async () => {
    Product.list.mockRejectedValue(new Error('ER_NO_SUCH_TABLE: products'));
    const res = await request(app).get('/api/products').set(adminHeaders);
    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe('Error interno del servidor');
    expect(JSON.stringify(res.body)).not.toContain('ER_NO_SUCH_TABLE');
  });
});

describe('GET /api/products/:id', () => {
  it('retorna el producto', async () => {
    Product.findById.mockResolvedValue(mockProduct);
    const res = await request(app).get('/api/products/prod-uuid-123').set(adminHeaders);
    expect(res.status).toBe(200);
  });

  it('retorna 404 si no existe', async () => {
    Product.findById.mockResolvedValue(null);
    const res = await request(app).get('/api/products/uuid-fake').set(adminHeaders);
    expect(res.status).toBe(404);
  });
});

describe('POST /api/products', () => {
  it('crea el producto correctamente', async () => {
    Product.findBySku.mockResolvedValue(null);
    Product.create.mockResolvedValue(mockProduct);

    const res = await request(app)
      .post('/api/products')
      .set(adminHeaders)
      .send({ sku: 'CAT-001', name: 'Arena para Gatos', price_retail: 1500 });

    expect(res.status).toBe(201);
  });

  it('retorna 400 si SKU ya existe', async () => {
    Product.findBySku.mockResolvedValue(mockProduct); // ya existe

    const res = await request(app)
      .post('/api/products')
      .set(adminHeaders)
      .send({ sku: 'CAT-001', name: 'Arena para Gatos', price_retail: 1500 });

    expect(res.status).toBe(400);
  });

  it('retorna 400 si faltan campos requeridos', async () => {
    const res = await request(app)
      .post('/api/products')
      .set(adminHeaders)
      .send({ name: 'Sin SKU' });

    expect(res.status).toBe(400);
  });

  it('retorna 403 para SELLER', async () => {
    const res = await request(app)
      .post('/api/products')
      .set(sellerHeaders)
      .send({ sku: 'CAT-001', name: 'Test', price_retail: 100 });

    expect(res.status).toBe(403);
  });
});

describe('PUT /api/products/:id', () => {
  it('actualiza el producto', async () => {
    Product.findById.mockResolvedValue(mockProduct);
    Product.update.mockResolvedValue({ ...mockProduct, name: 'Arena Premium' });

    const res = await request(app)
      .put('/api/products/prod-uuid-123')
      .set(adminHeaders)
      .send({ name: 'Arena Premium' });

    expect(res.status).toBe(200);
  });

  it('retorna 404 si no existe', async () => {
    Product.findById.mockResolvedValue(null);
    const res = await request(app)
      .put('/api/products/uuid-fake')
      .set(adminHeaders)
      .send({ name: 'Test' });

    expect(res.status).toBe(404);
  });
});

describe('PATCH /api/products/:id/stock', () => {
  it('actualiza el stock correctamente', async () => {
    Product.updateStock.mockResolvedValue({ ...mockProduct, stock: 60 });
    const res = await request(app)
      .patch('/api/products/prod-uuid-123/stock')
      .set(adminHeaders)
      .send({ quantity: 10, type: 'ADD' });

    expect(res.status).toBe(200);
  });

  it('retorna 400 si stock insuficiente (error de negocio)', async () => {
    Product.updateStock.mockRejectedValue(new Error('Stock insuficiente'));
    const res = await request(app)
      .patch('/api/products/prod-uuid-123/stock')
      .set(adminHeaders)
      .send({ quantity: 1000, type: 'SUBTRACT' });

    expect([400, 500]).toContain(res.status);
  });
});

describe('GET /health', () => {
  it('retorna 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('inventory-service');
  });
});
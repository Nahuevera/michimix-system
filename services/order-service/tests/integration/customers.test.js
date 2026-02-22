// services/order-service/tests/integration/customers.test.js
'use strict';

const request = require('supertest');

jest.mock('../../src/models/Customer');
jest.mock('../../src/services/addressService', () => ({
  autocomplete:      jest.fn().mockResolvedValue([]),
  getPlaceDetails:   jest.fn().mockResolvedValue({}),
  validateAddress:   jest.fn().mockResolvedValue({ valid: true }),
}), { virtual: true });

const Customer = require('../../src/models/Customer');
const app      = require('../../src/app');

const adminHeaders  = { 'x-user-id': 'admin-uuid',  'x-user-email': 'admin@test.com',  'x-user-role': 'ADMIN'  };
const sellerHeaders = { 'x-user-id': 'seller-uuid', 'x-user-email': 'seller@test.com', 'x-user-role': 'SELLER' };

const mockCustomer = {
  id:        'customer-uuid-123',
  seller_id: 'seller-uuid',
  name:      'Juan Pérez',
  email:     'juan@test.com',
  phone:     '1234567890',
};

// ─── POST /api/customers ──────────────────────────────────────────────────────
describe('POST /api/customers', () => {
  it('retorna 400 si no se pasa nombre', async () => {
    const res = await request(app)
      .post('/api/customers')
      .set(sellerHeaders)
      .send({ email: 'test@test.com' });

    expect(res.status).toBe(400);
  });

  it('retorna 400 si el cliente ya existe para ese vendedor', async () => {
    Customer.findByEmailOrPhone.mockResolvedValue({ ...mockCustomer, seller_id: 'seller-uuid' });

    const res = await request(app)
      .post('/api/customers')
      .set(sellerHeaders)
      .send({ name: 'Juan', email: 'juan@test.com' });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Ya tienes un cliente');
  });

  it('crea el cliente correctamente', async () => {
    Customer.findByEmailOrPhone.mockResolvedValue(null);
    Customer.create.mockResolvedValue(mockCustomer);

    const res = await request(app)
      .post('/api/customers')
      .set(sellerHeaders)
      .send({ name: 'Juan Pérez', email: 'juan@test.com' });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Juan Pérez');
  });
});

// ─── GET /api/customers ───────────────────────────────────────────────────────
describe('GET /api/customers', () => {
  it('SELLER solo ve sus propios clientes', async () => {
    Customer.list.mockResolvedValue({ customers: [], total: 0 });

    await request(app).get('/api/customers').set(sellerHeaders);

    expect(Customer.list).toHaveBeenCalledWith(
      expect.objectContaining({ seller_id: 'seller-uuid' })
    );
  });

  it('ADMIN ve todos los clientes', async () => {
    Customer.list.mockResolvedValue({ customers: [], total: 0 });

    await request(app).get('/api/customers').set(adminHeaders);

    const callArg = Customer.list.mock.calls[0][0];
    expect(callArg.seller_id).toBeUndefined();
  });

  it('retorna 401 sin autenticación', async () => {
    const res = await request(app).get('/api/customers');
    expect(res.status).toBe(401);
  });
});

// ─── GET /api/customers/:id ───────────────────────────────────────────────────
describe('GET /api/customers/:id', () => {
  it('retorna 404 si no existe', async () => {
    Customer.findById.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/customers/uuid-inexistente')
      .set(adminHeaders);

    expect(res.status).toBe(404);
  });

  it('SELLER recibe 403 al acceder a cliente de otro vendedor', async () => {
    Customer.findById.mockResolvedValue({ ...mockCustomer, seller_id: 'otro-seller-uuid' });

    const res = await request(app)
      .get(`/api/customers/${mockCustomer.id}`)
      .set(sellerHeaders);

    expect(res.status).toBe(403);
  });

  it('retorna el cliente correctamente', async () => {
    Customer.findById.mockResolvedValue(mockCustomer);

    const res = await request(app)
      .get(`/api/customers/${mockCustomer.id}`)
      .set(sellerHeaders);

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Juan Pérez');
  });
});

// ─── GET /api/customers/search ────────────────────────────────────────────────
describe('GET /api/customers/search', () => {
  it('retorna 400 si no se pasa query', async () => {
    const res = await request(app)
      .get('/api/customers/search')
      .set(sellerHeaders);

    expect(res.status).toBe(400);
  });

  it('retorna resultados correctamente', async () => {
    Customer.search.mockResolvedValue([mockCustomer]);

    const res = await request(app)
      .get('/api/customers/search?q=Juan')
      .set(sellerHeaders);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
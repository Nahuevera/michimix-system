// tests/integration/gateway.test.js
// Prueba el gateway de extremo a extremo sin servicios reales
// (los servicios downstream se mockean con nock o no se usan)

process.env.JWT_SECRET        = 'test_secret_integration';
process.env.NODE_ENV          = 'test';
process.env.AUTH_SERVICE_URL  = 'http://localhost:3001';
process.env.ORDER_SERVICE_URL = 'http://localhost:3002';
process.env.ALLOWED_ORIGINS   = 'http://localhost:5173';

const request = require('supertest');
const jwt     = require('jsonwebtoken');
const app     = require('../../src/app');

// Tokens para distintos roles
const makeToken = (role, id = 'user-test') =>
  jwt.sign({ id, email: `${role.toLowerCase()}@test.com`, role }, process.env.JWT_SECRET, { expiresIn: '1h' });

const adminToken    = makeToken('ADMIN');
const sellerToken   = makeToken('SELLER');
const factoryToken  = makeToken('FACTORY');

describe('Gateway - Health Check', () => {
  it('GET /health debe responder 200 sin token', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('gateway');
  });
});

describe('Gateway - Rutas no existentes', () => {
  it('debe retornar 404 para rutas no registradas', async () => {
    const res = await request(app)
      .get('/api/ruta-que-no-existe')
      .set('Authorization', `Bearer ${adminToken}`);
    // 404 del gateway, o 503 si intenta hacer proxy (servicio no disponible en test)
    expect([404, 503]).toContain(res.status);
  });
});

describe('Gateway - Autenticación', () => {
  it('debe rechazar /api/orders sin token', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('debe rechazar token expirado', async () => {
    const expiredToken = jwt.sign(
      { id: 'u1', email: 'x@x.com', role: 'ADMIN' },
      process.env.JWT_SECRET,
      { expiresIn: '-1s' }
    );
    const res = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('debe rechazar token con firma incorrecta', async () => {
    const badToken = jwt.sign(
      { id: 'u1', email: 'x@x.com', role: 'ADMIN' },
      'clave_incorrecta'
    );
    const res = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${badToken}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('/api/auth/login debe ser accesible sin token', async () => {
    // El gateway deja pasar, el auth-service responde (en test devuelve 503 porque no está corriendo)
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: '12345678' });
    // 503 = gateway funcionó, microservicio no disponible en test environment
    expect([200, 401, 503]).toContain(res.status);
    expect(res.status).not.toBe(401); // No debe ser rechazado por falta de token
  });
});

describe('Gateway - Autorización por Roles', () => {
  it('SELLER no puede acceder a /api/users (solo ADMIN)', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${sellerToken}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('FACTORY no puede acceder a /api/orders (ADMIN y SELLER)', async () => {
    const res = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${factoryToken}`);
    expect(res.status).toBe(403);
  });

  it('ADMIN puede acceder a /api/users', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    // 503 = gateway autorizó, microservicio no está corriendo en tests
    expect([200, 503]).toContain(res.status);
    expect(res.status).not.toBe(403);
    expect(res.status).not.toBe(401);
  });

  it('SELLER puede acceder a /api/orders', async () => {
    const res = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${sellerToken}`);
    expect([200, 503]).toContain(res.status);
    expect(res.status).not.toBe(403);
  });
});

describe('Gateway - Headers de seguridad', () => {
  it('debe incluir headers de helmet', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
  });

  it('debe incluir x-request-id en la respuesta', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-request-id']).toBeDefined();
  });

  it('debe respetar el x-request-id enviado por el cliente', async () => {
    const myRequestId = 'mi-id-personalizado-123';
    const res = await request(app)
      .get('/health')
      .set('x-request-id', myRequestId);
    expect(res.headers['x-request-id']).toBe(myRequestId);
  });
});
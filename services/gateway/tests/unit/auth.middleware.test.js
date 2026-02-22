// tests/unit/auth.middleware.test.js
const jwt = require('jsonwebtoken');

// Setear variables de entorno ANTES de importar el middleware
process.env.JWT_SECRET = 'test_secret_key_para_unit_tests';
process.env.NODE_ENV   = 'test';

const { authenticate, authorizeRoles } = require('../../src/middlewares/auth');

// Helper para crear mocks de req/res/next
const mockReq = (overrides = {}) => ({
  path:    '/api/orders',
  ip:      '127.0.0.1',
  headers: {},
  ...overrides,
});

const mockRes = () => {
  const res = {};
  res.status  = jest.fn().mockReturnValue(res);
  res.json    = jest.fn().mockReturnValue(res);
  return res;
};

const mockNext = () => jest.fn();

// Token válido para tests
const validPayload = { id: 'user-123', email: 'admin@test.com', role: 'ADMIN' };
const validToken   = jwt.sign(validPayload, process.env.JWT_SECRET, { expiresIn: '1h' });

describe('Middleware: authenticate', () => {

  it('debe pasar sin token en rutas públicas', () => {
    const req  = mockReq({ path: '/api/auth/login' });
    const res  = mockRes();
    const next = mockNext();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('debe rechazar request sin header Authorization', () => {
    const req  = mockReq({ headers: {} });
    const res  = mockRes();
    const next = mockNext();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({ code: 'UNAUTHORIZED' })
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('debe rechazar header Authorization sin prefijo Bearer', () => {
    const req  = mockReq({ headers: { authorization: validToken } });
    const res  = mockRes();
    const next = mockNext();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('debe aceptar token válido y agregar headers x-user-*', () => {
    const req  = mockReq({ headers: { authorization: `Bearer ${validToken}` } });
    const res  = mockRes();
    const next = mockNext();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.headers['x-user-id']).toBe('user-123');
    expect(req.headers['x-user-email']).toBe('admin@test.com');
    expect(req.headers['x-user-role']).toBe('ADMIN');
  });

  it('debe rechazar token con firma incorrecta', () => {
    const fakeToken = jwt.sign(validPayload, 'clave_incorrecta', { expiresIn: '1h' });
    const req  = mockReq({ headers: { authorization: `Bearer ${fakeToken}` } });
    const res  = mockRes();
    const next = mockNext();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.objectContaining({ code: 'INVALID_TOKEN' }) })
    );
  });

  it('debe rechazar token expirado con código TOKEN_EXPIRED', () => {
    const expiredToken = jwt.sign(validPayload, process.env.JWT_SECRET, { expiresIn: '-1s' });
    const req  = mockReq({ headers: { authorization: `Bearer ${expiredToken}` } });
    const res  = mockRes();
    const next = mockNext();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.objectContaining({ code: 'TOKEN_EXPIRED' }) })
    );
  });

  it('debe rechazar payload manipulado (SQL injection en role)', () => {
    // Simula un atacante que intenta poner SQL en el role
    const maliciousPayload = { id: "'; DROP TABLE users; --", email: 'x@x.com', role: "ADMIN' OR '1'='1" };
    const maliciousToken   = jwt.sign(maliciousPayload, process.env.JWT_SECRET, { expiresIn: '1h' });
    const req  = mockReq({ headers: { authorization: `Bearer ${maliciousToken}` } });
    const res  = mockRes();
    const next = mockNext();

    // El token es técnicamente válido (misma firma), así que pasa
    // La protección aquí es que los servicios usan prepared statements
    authenticate(req, res, next);

    // Debe pasar pero con los valores tal como están (los servicios los sanitizan)
    expect(next).toHaveBeenCalled();
    // El x-user-role llega al authorizeRoles que lo compara con strings exactos
    expect(req.headers['x-user-role']).toBe("ADMIN' OR '1'='1");
  });
});

describe('Middleware: authorizeRoles', () => {

  const makeReqWithRole = (role) => mockReq({
    path:    '/api/orders',
    headers: { 'x-user-role': role }
  });

  it('debe permitir acceso con rol válido', () => {
    const req  = makeReqWithRole('ADMIN');
    const res  = mockRes();
    const next = mockNext();

    authorizeRoles(['ADMIN', 'SELLER'])(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('debe denegar acceso con rol no permitido', () => {
    const req  = makeReqWithRole('FACTORY');
    const res  = mockRes();
    const next = mockNext();

    authorizeRoles(['ADMIN', 'SELLER'])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.objectContaining({ code: 'FORBIDDEN' }) })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('debe denegar acceso si no hay header x-user-role', () => {
    const req  = mockReq({ path: '/api/orders', headers: {} });
    const res  = mockRes();
    const next = mockNext();

    authorizeRoles(['ADMIN'])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('el rol manipulado no coincide con ningún rol válido', () => {
    // Continúa el test del SQL injection: aunque el header llegue con valor raro,
    // la comparación exacta de strings no permite acceso
    const req  = makeReqWithRole("ADMIN' OR '1'='1");
    const res  = mockRes();
    const next = mockNext();

    authorizeRoles(['ADMIN', 'SELLER'])(req, res, next);

    // No coincide exactamente con 'ADMIN', entonces deniega
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
// services/auth-service/tests/setup.js
// Corre antes de cada archivo de test.
// Mockea la DB y Redis para que los tests unitarios no necesiten infraestructura real.

'use strict';

// ─── Variables de entorno para tests ──────────────────────────────────────────
process.env.NODE_ENV    = 'test';
process.env.JWT_SECRET  = 'test-jwt-secret-minimum-32-characters-long';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-minimum-32-characters';
process.env.JWT_EXPIRES_IN         = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.DB_HOST     = 'localhost';
process.env.DB_NAME     = 'michimix_test';
process.env.DB_USER     = 'root';
process.env.DB_PASSWORD = 'root';
process.env.REDIS_URL   = 'redis://localhost:6379';

// ─── Mock de mysql2/promise ───────────────────────────────────────────────────
// Los tests unitarios nunca tocan la DB real.
// Los tests de integración sobreescriben esto con una conexión real.
jest.mock('../src/config/database', () => {
  const mockExecute = jest.fn();
  const mockQuery   = jest.fn();
  const mockPool = {
    execute:          mockExecute,
    query:            mockQuery,
    getConnection:    jest.fn().mockResolvedValue({
      execute:        mockExecute,
      query:          mockQuery,
      beginTransaction: jest.fn().mockResolvedValue(undefined),
      commit:         jest.fn().mockResolvedValue(undefined),
      rollback:       jest.fn().mockResolvedValue(undefined),
      release:        jest.fn(),
    }),
  };
  return mockPool;
});

// ─── Mock de Redis ────────────────────────────────────────────────────────────
jest.mock('../src/config/redis', () => ({
  get:    jest.fn().mockResolvedValue(null),
  set:    jest.fn().mockResolvedValue('OK'),
  del:    jest.fn().mockResolvedValue(1),
  setex:  jest.fn().mockResolvedValue('OK'),
  exists: jest.fn().mockResolvedValue(0),
}));

// ─── Limpiar mocks entre tests ────────────────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
});
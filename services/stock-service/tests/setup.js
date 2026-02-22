'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-minimum-32-characters-long';
process.env.DB_NAME = 'michimix_test';

const mockConnection = {
  execute:          jest.fn(),
  query:            jest.fn(), // ← el modelo Stock.js usa connection.query en transacciones
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit:           jest.fn().mockResolvedValue(undefined),
  rollback:         jest.fn().mockResolvedValue(undefined),
  release:          jest.fn(),
};

jest.mock('../src/config/database', () => ({
  execute:       jest.fn(),
  query:         jest.fn(), // ← usado en getProductStock, getAllStockLevels, etc.
  getConnection: jest.fn().mockResolvedValue(mockConnection),
}));

global.__mockConnection = mockConnection;

beforeEach(() => {
  jest.clearAllMocks();
  // Defaults seguros que no rompen nada
  mockConnection.query.mockResolvedValue([[]]);
  mockConnection.execute.mockResolvedValue([[]]);
  mockConnection.beginTransaction.mockResolvedValue(undefined);
  mockConnection.commit.mockResolvedValue(undefined);
  mockConnection.rollback.mockResolvedValue(undefined);

  // Restaurar getConnection para que devuelva el mockConnection
  const db = require('../src/config/database');
  db.getConnection.mockResolvedValue(mockConnection);
  db.query.mockResolvedValue([[]]);
});
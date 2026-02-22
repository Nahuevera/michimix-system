'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-minimum-32-characters-long';
process.env.DB_NAME = 'michimix_test';

// ─── Mock connection (factory usa connection.execute en transacciones) ─────────
const mockConnection = {
  execute:          jest.fn(),
  query:            jest.fn(),
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit:           jest.fn().mockResolvedValue(undefined),
  rollback:         jest.fn().mockResolvedValue(undefined),
  release:          jest.fn(),
};

jest.mock('../src/config/database', () => ({
  execute:       jest.fn(),
  query:         jest.fn(),
  getConnection: jest.fn().mockResolvedValue(mockConnection),
}));

// Mock Redis para que no intente conectarse
jest.mock('../src/config/redis', () => ({
  get:    jest.fn().mockResolvedValue(null),
  set:    jest.fn().mockResolvedValue('OK'),
  del:    jest.fn().mockResolvedValue(1),
  setex:  jest.fn().mockResolvedValue('OK'),
  on:     jest.fn(),
  quit:   jest.fn(),
}));

global.__mockConnection = mockConnection;

beforeEach(() => {
  jest.clearAllMocks();
  mockConnection.execute.mockResolvedValue([[], []]);
  mockConnection.query.mockResolvedValue([[]]);
  mockConnection.beginTransaction.mockResolvedValue(undefined);
  mockConnection.commit.mockResolvedValue(undefined);
  mockConnection.rollback.mockResolvedValue(undefined);

  const db = require('../src/config/database');
  db.getConnection.mockResolvedValue(mockConnection);
  db.execute.mockResolvedValue([[], []]);
  db.query.mockResolvedValue([[]]);
});
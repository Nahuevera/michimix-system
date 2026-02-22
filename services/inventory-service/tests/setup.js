'use strict';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-minimum-32-characters-long';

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

jest.mock('../src/config/redis', () => ({
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue('OK'),
  del: jest.fn().mockResolvedValue(1),
  on:  jest.fn(),
  quit: jest.fn(),
}));

// Mock axios para que createStockAlert no llame al notification-service real
jest.mock('axios', () => ({
  post: jest.fn().mockResolvedValue({ data: { success: true } }),
  get:  jest.fn().mockResolvedValue({ data: {} }),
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
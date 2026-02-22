'use strict';

process.env.NODE_ENV                = 'test';
process.env.JWT_SECRET              = 'test-jwt-secret-minimum-32-characters-long';
process.env.STOCK_SERVICE_URL       = 'http://localhost:3009';
process.env.FACTORY_SERVICE_URL     = 'http://localhost:3004';
process.env.NOTIFICATION_SERVICE_URL = 'http://localhost:3010';

// ─── Mock de connection (para transacciones) ──────────────────────────────────
const mockConnection = {
  execute:          jest.fn(),
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit:           jest.fn().mockResolvedValue(undefined),
  rollback:         jest.fn().mockResolvedValue(undefined),
  release:          jest.fn(),
};

// ─── Mock de pool ─────────────────────────────────────────────────────────────
jest.mock('../src/config/database', () => ({
  execute:       jest.fn(),
  query:         jest.fn(),
  getConnection: jest.fn().mockResolvedValue(mockConnection),
}));

// ─── Mock de axios (llamadas a otros servicios) ───────────────────────────────
jest.mock('axios', () => ({
  post:   jest.fn(),
  get:    jest.fn(),
  patch:  jest.fn(),
  delete: jest.fn(),
}));

// ─── Mock de stockClient ──────────────────────────────────────────────────────
jest.mock('../src/services/stockClient', () => ({
  checkAvailability: jest.fn().mockResolvedValue({ success: true, data: { all_available: true, items: [] } }),
  reserveStock:      jest.fn().mockResolvedValue({ success: true }),
  releaseStock:      jest.fn().mockResolvedValue({ success: true }),
}));

// ─── Mock de notificationClient ───────────────────────────────────────────────
jest.mock('../src/services/notificationClient', () => ({
  sendToRole: jest.fn().mockResolvedValue({ success: true }),
}));

// ─── Mock de Redis ────────────────────────────────────────────────────────────
jest.mock('../src/config/redis', () => ({
  get:    jest.fn().mockResolvedValue(null),
  set:    jest.fn().mockResolvedValue('OK'),
  del:    jest.fn().mockResolvedValue(1),
  setex:  jest.fn().mockResolvedValue('OK'),
}));

// Exponer mockConnection para usarlo en los tests
global.__mockConnection = mockConnection;

beforeEach(() => {
  jest.clearAllMocks();
  // Restaurar comportamiento por defecto de la conexión después de cada test
  mockConnection.execute.mockResolvedValue([[], []]);
  mockConnection.beginTransaction.mockResolvedValue(undefined);
  mockConnection.commit.mockResolvedValue(undefined);
  mockConnection.rollback.mockResolvedValue(undefined);
});
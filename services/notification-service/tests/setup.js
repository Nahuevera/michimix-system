'use strict';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-minimum-32-characters-long';

// El controller importa: const { client: redisClient } = require('../config/redis')
// Hay que mockear con { client: { publish: jest.fn() } }
jest.mock('../src/config/redis', () => ({
  client: {
    publish:    jest.fn().mockResolvedValue(1),
    subscribe:  jest.fn(),
    on:         jest.fn(),
    get:        jest.fn().mockResolvedValue(null),
    set:        jest.fn().mockResolvedValue('OK'),
    quit:       jest.fn(),
  },
  // también default export por si acaso
  get:  jest.fn().mockResolvedValue(null),
  set:  jest.fn().mockResolvedValue('OK'),
  on:   jest.fn(),
  quit: jest.fn(),
}));

jest.mock('../src/config/database', () => ({
  execute:       jest.fn(),
  query:         jest.fn(),
  getConnection: jest.fn(),
}));

jest.mock('../src/services/socketService', () => ({
  initialize:  jest.fn(),
  io:          null,
  emitToUser:  jest.fn(),
  emitToRole:  jest.fn(),
  emitToAll:   jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  const db = require('../src/config/database');
  db.execute.mockResolvedValue([[], []]);
  db.query.mockResolvedValue([[]]);

  // Resetear el mock de publish
  const { client } = require('../src/config/redis');
  client.publish.mockResolvedValue(1);
});
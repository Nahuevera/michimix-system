'use strict';
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  moduleNameMapper: {
    '^@michimix/middlewares$': '<rootDir>/../../shared/middlewares/index.js',
    '^@michimix/types$':       '<rootDir>/../../shared/types/index.js',
  },
  globalSetup:        '<rootDir>/tests/globalSetup.js',
  globalTeardown:     '<rootDir>/tests/globalTeardown.js',
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/app.js',
    '!src/config/**/*.js',
    '!src/services/socketService.js', // WebSocket — no testeable con supertest
  ],
  coverageThreshold: {
    global: { branches: 40, functions: 50, lines: 55, statements: 55 },
  },
  coverageReporters: ['text', 'lcov', 'html'],
  testTimeout: 15000,
};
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
    '!src/server.js',
    '!src/config/**/*.js',
    '!src/middlewares/**/*.js',
    '!src/models/stock-service-Stock-model.js',
  ],
  coverageThreshold: {
    global: { branches: 35, functions: 40, lines: 38, statements: 38 },
  },
  coverageReporters: ['text', 'lcov', 'html'],
  testTimeout: 15000,
};
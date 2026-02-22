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
    '!src/models/StockReport.js',  // modelo secundario, cubierto via integración
    '!src/models/Product.js',      // createStockAlert usa axios externo — excluir esas líneas
  ],
  coverageThreshold: {
    global: { branches: 40, functions: 40, lines: 50, statements: 50 },
  },
  coverageReporters: ['text', 'lcov', 'html'],
  testTimeout: 15000,
};
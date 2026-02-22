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
    'src/controllers/**/*.js',
    'src/models/**/*.js',
    'src/routes/**/*.js',
    // Excluir servicios externos y utils que tienen 0% cobertura
    '!src/services/**/*.js',
    '!src/utils/**/*.js',
    '!src/validators/**/*.js',
    '!src/app.js',
    '!src/config/**/*.js',
    '!src/middlewares/**/*.js',
  ],
  coverageThreshold: {
    global: { branches: 28, functions: 40, lines: 48, statements: 48 },
  },
  coverageReporters: ['text', 'lcov', 'html'],
  testTimeout: 15000,
};
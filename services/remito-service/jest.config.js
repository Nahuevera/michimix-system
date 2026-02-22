'use strict';
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  moduleNameMapper: {
    '^@michimix/middlewares$': '<rootDir>/../../shared/middlewares/index.js',
    '^@michimix/types$':       '<rootDir>/../../shared/types/index.js',
  },
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  collectCoverageFrom: [
    'src/routes/**/*.js',  // solo rutas — lo único que se ejecuta realmente
  ],
  // Sin threshold — el controller está mockeado, la cobertura no es representativa
  coverageReporters: ['text', 'lcov', 'html'],
  testTimeout: 15000,
};
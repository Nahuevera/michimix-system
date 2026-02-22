// services/auth-service/jest.config.js

'use strict';

module.exports = {
  testEnvironment: 'node',

  testMatch: [
    '<rootDir>/tests/**/*.test.js'
  ],

  moduleNameMapper: {
    '^@michimix/middlewares$': '<rootDir>/../../shared/middlewares/index.js',
    '^@michimix/types$':       '<rootDir>/../../shared/types/index.js',
  },

  globalSetup:    '<rootDir>/tests/globalSetup.js',
  globalTeardown: '<rootDir>/tests/globalTeardown.js',

  // ✅ CORRECTO: setupFilesAfterEnv (no setupFiles)
  // Corre DESPUÉS de que el entorno Jest está inicializado → beforeEach disponible
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],

  collectCoverageFrom: [
    'src/**/*.js',
    '!src/app.js',
    '!src/config/**/*.js',
  ],
  coverageThreshold: {
    global: {
      branches:   60,
      functions:  70,
      lines:      70,
      statements: 70,
    },
  },
  coverageReporters: ['text', 'lcov', 'html'],

  testTimeout: 15000,
  // ✅ runInBand no va en el config, va en el script del package.json (ya está: jest --runInBand)
};
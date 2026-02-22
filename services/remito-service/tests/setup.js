'use strict';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-minimum-32-characters-long';

// Mock axios — orderClient llama al order-service real
jest.mock('axios', () => ({
  get:  jest.fn(),
  post: jest.fn().mockResolvedValue({ data: {} }),
}));

// Mock pdfkit — RemitoGenerator genera PDF binario
jest.mock('pdfkit', () => {
  const { EventEmitter } = require('events');
  return jest.fn().mockImplementation(() => {
    const emitter = new EventEmitter();
    emitter.fontSize  = jest.fn().mockReturnThis();
    emitter.font      = jest.fn().mockReturnThis();
    emitter.text      = jest.fn().mockReturnThis();
    emitter.rect      = jest.fn().mockReturnThis();
    emitter.fillColor = jest.fn().mockReturnThis();
    emitter.fillAndStroke = jest.fn().mockReturnThis();
    emitter.strokeColor   = jest.fn().mockReturnThis();
    emitter.stroke        = jest.fn().mockReturnThis();
    emitter.moveTo        = jest.fn().mockReturnThis();
    emitter.lineTo        = jest.fn().mockReturnThis();
    emitter.lineWidth     = jest.fn().mockReturnThis();
    emitter.addPage       = jest.fn().mockReturnThis();
    emitter.image         = jest.fn().mockReturnThis();
    emitter.end = jest.fn(() => {
      emitter.emit('data', Buffer.from('PDF-CONTENT'));
      emitter.emit('end');
    });
    return emitter;
  });
});

// Morgan — silenciar logs en tests
jest.mock('morgan', () => () => (req, res, next) => next());

beforeEach(() => {
  jest.clearAllMocks();
});
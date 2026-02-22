// services/auth-service/tests/integration/auth.test.js
//
// El auth-service tiene su PROPIO middleware JWT (no el del gateway).
// Los endpoints protegidos requieren Authorization: Bearer <token>, no x-user-* headers.
// Solo /api/auth/login, /register, /refresh son públicos.

'use strict';

const request = require('supertest');
const jwt     = require('jsonwebtoken');
const bcrypt  = require('bcryptjs');

jest.mock('../../src/models/User');
jest.mock('../../src/models/RefreshToken');

const User         = require('../../src/models/User');
const RefreshToken = require('../../src/models/RefreshToken');
const app          = require('../../src/app');

const hashedPassword = bcrypt.hashSync('password123', 10);

const mockUser = {
  id:            'user-uuid-123',
  email:         'test@michimix.com',
  password_hash: hashedPassword,
  role:          'SELLER',
  active:        1,
};

// Helper: generar accessToken válido para endpoints protegidos
const makeAccessToken = (payload = {}) =>
  jwt.sign(
    { id: 'user-uuid-123', email: 'test@michimix.com', role: 'SELLER', ...payload },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

// ─── POST /api/auth/register ──────────────────────────────────────────────────
describe('POST /api/auth/register', () => {
  it('retorna 201 con accessToken y refreshToken', async () => {
    User.findByEmail.mockResolvedValue(null);
    User.create.mockResolvedValue({ ...mockUser, password_hash: undefined });
    RefreshToken.create.mockResolvedValue({ token: 'refresh-mock' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'nuevo@michimix.com', password: 'password123', role: 'SELLER' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data).toHaveProperty('refreshToken');
  });

  it('retorna 400 si faltan campos requeridos', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'solo@email.com' }); // sin password

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('retorna 409 si el email ya existe', async () => {
    User.findByEmail.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: mockUser.email, password: 'password123' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USER_EXISTS');
  });

  it('nunca retorna la password en la respuesta', async () => {
    User.findByEmail.mockResolvedValue(null);
    User.create.mockResolvedValue({ ...mockUser, password_hash: undefined });
    RefreshToken.create.mockResolvedValue({ token: 'refresh-mock' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'check@test.com', password: 'password123' });

    const body = JSON.stringify(res.body);
    expect(body).not.toContain('password123');
    expect(body).not.toContain('$2b$');
  });
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
describe('POST /api/auth/login', () => {
  beforeEach(() => {
    User.verifyPassword  = jest.fn().mockResolvedValue(true);
    User.updateLastLogin = jest.fn().mockResolvedValue(undefined);
    RefreshToken.create.mockResolvedValue({ token: 'refresh-mock' });
  });

  it('retorna 200 con tokens cuando las credenciales son válidas', async () => {
    User.findByEmail.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: mockUser.email, password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data).toHaveProperty('refreshToken');
  });

  it('retorna 401 con credenciales inválidas', async () => {
    User.findByEmail.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'noexiste@test.com', password: 'cualquier' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    // Mensaje genérico — no revelar si el email existe o no
    expect(res.body.error.message).toBe('Email o contraseña incorrectos');
  });

  it('retorna 403 si el usuario está inactivo', async () => {
    User.findByEmail.mockResolvedValue({ ...mockUser, active: 0 });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: mockUser.email, password: 'password123' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('USER_INACTIVE');
  });

  it('los errores 500 nunca exponen error.message interno', async () => {
    User.findByEmail.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'));

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'any@test.com', password: 'any' });

    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe('Error interno del servidor');
    expect(JSON.stringify(res.body)).not.toContain('ECONNREFUSED');
    expect(JSON.stringify(res.body)).not.toContain('3306');
  });
});

// ─── POST /api/auth/refresh ───────────────────────────────────────────────────
describe('POST /api/auth/refresh', () => {
  it('retorna 400 o 401 si no se pasa refreshToken', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({});

    // Puede ser 400 (validación Joi: campo requerido) o 401 (token inválido)
    // ambos son correctos dependiendo del orden de validación
    expect([400, 401]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });

  it('retorna 401 con token JWT inválido', async () => {
    RefreshToken.findByToken.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: 'token-completamente-falso' });

    expect(res.status).toBe(401);
  });
});

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
describe('GET /api/auth/me', () => {
  it('retorna el usuario autenticado con token válido', async () => {
    User.findById.mockResolvedValue(mockUser);

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${makeAccessToken()}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(mockUser.email);
  });

  it('retorna 401 sin token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});

// ─── GET /health ──────────────────────────────────────────────────────────────
describe('GET /health', () => {
  it('retorna 200 sin autenticación', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('auth-service');
  });
});

// ─── Rutas inexistentes ───────────────────────────────────────────────────────
describe('Rutas inexistentes', () => {
  it('retorna 404 con código NOT_FOUND', async () => {
    const res = await request(app).get('/api/ruta-inexistente');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
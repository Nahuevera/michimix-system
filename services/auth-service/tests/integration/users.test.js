// services/auth-service/tests/integration/users.test.js
//
// El auth-service usa JWT propio (no x-user-* headers del gateway).
// Endpoints de /api/users requieren Authorization: Bearer <token> con rol ADMIN.

'use strict';

const request = require('supertest');
const jwt     = require('jsonwebtoken');

jest.mock('../../src/models/User');
jest.mock('../../src/models/RefreshToken');

const User = require('../../src/models/User');
const app  = require('../../src/app');

// ─── Helpers ──────────────────────────────────────────────────────────────────
const makeToken = (role = 'ADMIN', id = 'admin-uuid') =>
  `Bearer ${jwt.sign(
    { id, email: 'admin@michimix.com', role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  )}`;

const ADMIN_TOKEN  = makeToken('ADMIN', 'admin-uuid');
const SELLER_TOKEN = makeToken('SELLER', 'seller-uuid');

const mockUser = {
  id:         'user-uuid-456',
  email:      'usuario@michimix.com',
  role:       'SELLER',
  active:     1,
  first_name: 'Juan',
  last_name:  'Pérez',
};

// ─── GET /api/users ───────────────────────────────────────────────────────────
describe('GET /api/users', () => {
  it('retorna lista de usuarios para ADMIN', async () => {
    const db = require('../../src/config/database');
    db.execute.mockResolvedValue([[mockUser]]);

    const res = await request(app)
      .get('/api/users')
      .set('Authorization', ADMIN_TOKEN);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.users)).toBe(true);
  });

  it('retorna 401 sin token', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });

  it('retorna 403 para SELLER', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', SELLER_TOKEN);

    expect(res.status).toBe(403);
  });

  it('los errores 500 no exponen detalles internos de MySQL', async () => {
    const db = require('../../src/config/database');
    db.execute.mockRejectedValue(new Error('ER_ACCESS_DENIED_ERROR: Access denied'));

    const res = await request(app)
      .get('/api/users')
      .set('Authorization', ADMIN_TOKEN);

    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe('Error interno del servidor');
    expect(JSON.stringify(res.body)).not.toContain('ER_ACCESS_DENIED_ERROR');
    expect(JSON.stringify(res.body)).not.toContain('Access denied');
  });
});

// ─── GET /api/users/:id ───────────────────────────────────────────────────────
describe('GET /api/users/:id', () => {
  it('retorna el usuario por ID', async () => {
    User.findById.mockResolvedValue(mockUser);

    const res = await request(app)
      .get(`/api/users/${mockUser.id}`)
      .set('Authorization', ADMIN_TOKEN);

    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(mockUser.id);
  });

  it('retorna 404 si no existe', async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/users/uuid-inexistente')
      .set('Authorization', ADMIN_TOKEN);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('USER_NOT_FOUND');
  });
});

// ─── POST /api/users ──────────────────────────────────────────────────────────
describe('POST /api/users', () => {
  it('crea un usuario nuevo', async () => {
    User.findByEmail.mockResolvedValue(null);
    User.create.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/users')
      .set('Authorization', ADMIN_TOKEN)
      .send({ email: 'nuevo@michimix.com', password: 'password123', role: 'SELLER' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toBeDefined();
  });

  it('retorna 409 si el email ya existe', async () => {
    User.findByEmail.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/users')
      .set('Authorization', ADMIN_TOKEN)
      .send({ email: mockUser.email, password: 'any', role: 'SELLER' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USER_EXISTS');
  });
});

// ─── PUT /api/users/:id ───────────────────────────────────────────────────────
describe('PUT /api/users/:id', () => {
  it('actualiza el usuario correctamente', async () => {
    User.findById.mockResolvedValue(mockUser);
    User.update.mockResolvedValue({ ...mockUser, first_name: 'Actualizado' });

    const res = await request(app)
      .put(`/api/users/${mockUser.id}`)
      .set('Authorization', ADMIN_TOKEN)
      .send({ first_name: 'Actualizado' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('retorna 404 si el usuario no existe', async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app)
      .put('/api/users/uuid-no-existe')
      .set('Authorization', ADMIN_TOKEN)
      .send({ first_name: 'Test' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('USER_NOT_FOUND');
  });
});

// ─── DELETE /api/users/:id ────────────────────────────────────────────────────
describe('DELETE /api/users/:id', () => {
  it('desactiva el usuario correctamente', async () => {
    User.findById.mockResolvedValue({ ...mockUser, id: 'otro-usuario-uuid' });
    User.delete = jest.fn().mockResolvedValue(undefined);

    const res = await request(app)
      .delete('/api/users/otro-usuario-uuid')
      .set('Authorization', ADMIN_TOKEN);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain('desactivado');
  });

  it('retorna 400 si el admin intenta eliminarse a sí mismo', async () => {
    const res = await request(app)
      .delete('/api/users/admin-uuid')   // mismo id que el token
      .set('Authorization', ADMIN_TOKEN);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('CANNOT_DELETE_SELF');
  });

  it('retorna 404 si el usuario no existe', async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app)
      .delete('/api/users/uuid-inexistente')
      .set('Authorization', ADMIN_TOKEN);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('USER_NOT_FOUND');
  });
});
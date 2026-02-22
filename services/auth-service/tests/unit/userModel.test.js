// services/auth-service/tests/unit/userModel.test.js
// El modelo User.create recibe { email, password, role, ... } y hashea internamente.
'use strict';

const db   = require('../../src/config/database');
const User = require('../../src/models/User');

const mockUserRow = {
  id:            'uuid-123',
  email:         'test@michimix.com',
  password_hash: '$2b$10$hashedpassword',
  role:          'SELLER',
  active:        1,
  first_name:    'Test',
  last_name:     'User',
  created_at:    new Date('2024-01-01'),
};

// ─── findByEmail ──────────────────────────────────────────────────────────────
describe('User.findByEmail', () => {
  it('retorna el usuario cuando existe', async () => {
    db.execute.mockResolvedValue([[mockUserRow]]);

    const user = await User.findByEmail('test@michimix.com');

    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining('WHERE email = ?'),
      ['test@michimix.com']
    );
    expect(user.email).toBe('test@michimix.com');
  });

  it('retorna falsy cuando no existe', async () => {
    db.execute.mockResolvedValue([[]]);

    const user = await User.findByEmail('noexiste@test.com');

    expect(user).toBeFalsy();
  });

  it('usa prepared statement — input malicioso va como parámetro', async () => {
    db.execute.mockResolvedValue([[mockUserRow]]);

    const malicious = "'; DROP TABLE users; --";
    await User.findByEmail(malicious);

    const [query, params] = db.execute.mock.calls[0];
    expect(query).not.toContain('DROP TABLE');
    expect(params[0]).toBe(malicious);
  });
});

// ─── findById ─────────────────────────────────────────────────────────────────
describe('User.findById', () => {
  it('retorna el usuario por ID', async () => {
    db.execute.mockResolvedValue([[mockUserRow]]);

    const user = await User.findById('uuid-123');

    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining('WHERE id = ?'),
      ['uuid-123']
    );
    expect(user.id).toBe('uuid-123');
  });

  it('retorna falsy si no existe', async () => {
    db.execute.mockResolvedValue([[]]);
    const user = await User.findById('uuid-inexistente');
    expect(user).toBeFalsy();
  });

  it('usa prepared statement', async () => {
    db.execute.mockResolvedValue([[mockUserRow]]);
    await User.findById('uuid-123');

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/WHERE id = \?/i);
    expect(params).toContain('uuid-123');
  });
});

// ─── create ───────────────────────────────────────────────────────────────────
describe('User.create', () => {
  it('inserta el usuario con los campos correctos', async () => {
    db.execute
      .mockResolvedValueOnce([{ insertId: 1, affectedRows: 1 }])
      .mockResolvedValueOnce([[mockUserRow]]);

    // El modelo recibe 'password' en texto plano y lo hashea internamente
    const user = await User.create({
      email:    'nuevo@michimix.com',
      password: 'password123',   // ← texto plano, el modelo lo hashea
      role:     'SELLER',
    });

    expect(db.execute).toHaveBeenCalled();
    const [insertQuery, insertParams] = db.execute.mock.calls[0];
    expect(insertQuery).toMatch(/INSERT INTO users/i);
    expect(Array.isArray(insertParams)).toBe(true);
    // La password que llega a la DB nunca debe ser texto plano
    const passwordInDb = insertParams.find(p => typeof p === 'string' && p.startsWith('$2'));
    expect(passwordInDb).toBeDefined(); // es un hash bcrypt
    expect(user).toBeDefined();
  });

  it('el INSERT usa prepared statements (no interpolación)', async () => {
    db.execute
      .mockResolvedValueOnce([{ insertId: 1 }])
      .mockResolvedValueOnce([[mockUserRow]]);

    await User.create({ email: 'a@b.com', password: 'test123', role: 'SELLER' });

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/INSERT INTO users/i);
    expect(Array.isArray(params)).toBe(true);
    expect(params.length).toBeGreaterThan(0);
    // El email nunca interpolado en el SQL
    expect(query).not.toContain('a@b.com');
  });
});

// ─── update ───────────────────────────────────────────────────────────────────
describe('User.update', () => {
  it('actualiza los campos y usa prepared statement', async () => {
    db.execute
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([[mockUserRow]]);

    await User.update('uuid-123', { first_name: 'Nuevo Nombre' });

    const [updateQuery, updateParams] = db.execute.mock.calls[0];
    expect(updateQuery).toMatch(/UPDATE users/i);
    expect(updateParams).toContain('uuid-123');
  });
});

// ─── delete ───────────────────────────────────────────────────────────────────
describe('User.delete', () => {
  it('hace soft delete (UPDATE active=0) en lugar de DELETE FROM', async () => {
    db.execute.mockResolvedValue([{ affectedRows: 1 }]);

    await User.delete('uuid-123');

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/UPDATE users/i);
    expect(query).not.toMatch(/DELETE FROM/i);
    expect(params).toContain('uuid-123');
  });
});
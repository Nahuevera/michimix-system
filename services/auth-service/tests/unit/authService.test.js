// services/auth-service/tests/unit/authService.test.js
'use strict';

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');

jest.mock('../../src/models/User');
jest.mock('../../src/models/RefreshToken');

const User         = require('../../src/models/User');
const RefreshToken = require('../../src/models/RefreshToken');
const AuthService  = require('../../src/services/authService');

const hashedPassword = bcrypt.hashSync('password123', 10);

const mockUser = {
  id:            'user-uuid-123',
  email:         'test@michimix.com',
  password_hash: hashedPassword,
  role:          'SELLER',
  active:        1,
  first_name:    'Test',
  last_name:     'User',
};

// ─── register ─────────────────────────────────────────────────────────────────
describe('AuthService.register', () => {
  it('crea un usuario nuevo correctamente', async () => {
    User.findByEmail.mockResolvedValue(null);
    User.create.mockResolvedValue({ ...mockUser, password_hash: undefined });
    RefreshToken.create.mockResolvedValue({ token: 'refresh-token-mock' });

    const result = await AuthService.register({
      email:    'nuevo@michimix.com',
      password: 'password123',
      role:     'SELLER',
    });

    expect(User.findByEmail).toHaveBeenCalledWith('nuevo@michimix.com');
    expect(User.create).toHaveBeenCalled();
    expect(result).toHaveProperty('accessToken');
    expect(result).toHaveProperty('refreshToken');
    expect(result.user.password_hash).toBeUndefined();
  });

  it('lanza USER_ALREADY_EXISTS si el email ya está registrado', async () => {
    User.findByEmail.mockResolvedValue(mockUser);

    await expect(
      AuthService.register({ email: mockUser.email, password: 'any' })
    ).rejects.toThrow('USER_ALREADY_EXISTS');

    expect(User.create).not.toHaveBeenCalled();
  });

  it('pasa la password a User.create para que el modelo la hashee', async () => {
    // El modelo User.create es responsable de hashear — AuthService delega esto.
    // Este test verifica que AuthService llama a User.create con el email correcto.
    User.findByEmail.mockResolvedValue(null);
    RefreshToken.create.mockResolvedValue({ token: 'mock-token' });
    User.create.mockResolvedValue({ ...mockUser, password_hash: undefined });

    await AuthService.register({ email: 'nuevo@test.com', password: 'plaintext123' });

    expect(User.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'nuevo@test.com' })
    );
  });
});

// ─── login ────────────────────────────────────────────────────────────────────
describe('AuthService.login', () => {
  beforeEach(() => {
    User.verifyPassword  = jest.fn().mockResolvedValue(true);
    User.updateLastLogin = jest.fn().mockResolvedValue(undefined);
    RefreshToken.create.mockResolvedValue({ token: 'refresh-token-mock' });
  });

  it('retorna tokens cuando las credenciales son válidas', async () => {
    User.findByEmail.mockResolvedValue(mockUser);

    const result = await AuthService.login({ email: mockUser.email, password: 'password123' });

    expect(result).toHaveProperty('accessToken');
    expect(result).toHaveProperty('refreshToken');
    expect(result.user.email).toBe(mockUser.email);
  });

  it('lanza INVALID_CREDENTIALS si el usuario no existe', async () => {
    User.findByEmail.mockResolvedValue(null);

    await expect(
      AuthService.login({ email: 'noexiste@test.com', password: 'any' })
    ).rejects.toThrow('INVALID_CREDENTIALS');
  });

  it('lanza INVALID_CREDENTIALS si la password es incorrecta', async () => {
    User.findByEmail.mockResolvedValue(mockUser);
    User.verifyPassword = jest.fn().mockResolvedValue(false);

    await expect(
      AuthService.login({ email: mockUser.email, password: 'wrong' })
    ).rejects.toThrow('INVALID_CREDENTIALS');
  });

  it('lanza USER_INACTIVE si el usuario está desactivado', async () => {
    User.findByEmail.mockResolvedValue({ ...mockUser, active: 0 });

    await expect(
      AuthService.login({ email: mockUser.email, password: 'password123' })
    ).rejects.toThrow('USER_INACTIVE');
  });

  it('el accessToken contiene id, email y role correctos', async () => {
    User.findByEmail.mockResolvedValue(mockUser);

    const result = await AuthService.login({ email: mockUser.email, password: 'password123' });

    const decoded = jwt.verify(result.accessToken, process.env.JWT_SECRET);
    expect(decoded.id).toBe(mockUser.id);
    expect(decoded.email).toBe(mockUser.email);
    expect(decoded.role).toBe(mockUser.role);
  });
});

// ─── refreshAccessToken ───────────────────────────────────────────────────────
describe('AuthService.refreshAccessToken', () => {
  it('genera un nuevo accessToken con un refreshToken válido', async () => {
    const validRefreshToken = jwt.sign(
      { id: mockUser.id, email: mockUser.email, role: mockUser.role },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    RefreshToken.findByToken.mockResolvedValue({
      token:   validRefreshToken,
      user_id: mockUser.id,
      id:      mockUser.id,
      email:   mockUser.email,
      role:    mockUser.role,
      active:  1,
    });

    const result = await AuthService.refreshAccessToken(validRefreshToken);

    expect(result).toHaveProperty('accessToken');
    const decoded = jwt.verify(result.accessToken, process.env.JWT_SECRET);
    expect(decoded.id).toBe(mockUser.id);
  });

  it('lanza INVALID_REFRESH_TOKEN si el token no existe en DB', async () => {
    RefreshToken.findByToken.mockResolvedValue(null);

    await expect(
      AuthService.refreshAccessToken('token-inexistente')
    ).rejects.toThrow('INVALID_REFRESH_TOKEN');
  });

  it('lanza USER_INACTIVE si el usuario vinculado al token está inactivo', async () => {
    // Tu implementación verifica active en el registro de findByToken (JOIN con users)
    const validToken = jwt.sign(
      { id: mockUser.id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    RefreshToken.findByToken.mockResolvedValue({
      token:  validToken,
      active: 0,  // usuario inactivo
    });

    await expect(
      AuthService.refreshAccessToken(validToken)
    ).rejects.toThrow('USER_INACTIVE');
  });

  it('lanza INVALID_REFRESH_TOKEN si el token no existe en DB (string inválido)', async () => {
    // Con un string que no es JWT, findByToken retorna null → INVALID_REFRESH_TOKEN
    RefreshToken.findByToken.mockResolvedValue(null);

    await expect(
      AuthService.refreshAccessToken('esto-no-es-un-jwt')
    ).rejects.toThrow('INVALID_REFRESH_TOKEN');
  });
});

// ─── logout ───────────────────────────────────────────────────────────────────
describe('AuthService.logout', () => {
  it('elimina el refreshToken de la DB', async () => {
    RefreshToken.delete.mockResolvedValue({ deleted: true });

    await AuthService.logout(mockUser.id, 'some-refresh-token');

    expect(RefreshToken.delete).toHaveBeenCalled();
    const callArgs = RefreshToken.delete.mock.calls[0];
    expect(callArgs).toContain('some-refresh-token');
  });
});

describe('AuthService.logoutAll', () => {
  it('elimina todos los refreshTokens del usuario', async () => {
    RefreshToken.deleteAllForUser.mockResolvedValue({ deleted: 3 });

    await AuthService.logoutAll(mockUser.id);

    expect(RefreshToken.deleteAllForUser).toHaveBeenCalledWith(mockUser.id);
  });
});

// ─── changePassword ───────────────────────────────────────────────────────────
describe('AuthService.changePassword', () => {
  beforeEach(() => {
    User.verifyPassword = jest.fn().mockResolvedValue(true);
    User.update         = jest.fn().mockResolvedValue(mockUser);
    User.findById.mockResolvedValue(mockUser);
  });

  it('actualiza la password correctamente', async () => {
    await AuthService.changePassword(mockUser.id, 'password123', 'newPassword456');
    expect(User.update).toHaveBeenCalled();
  });

  it('lanza INVALID_PASSWORD si la password actual es incorrecta', async () => {
    User.verifyPassword = jest.fn().mockResolvedValue(false);

    await expect(
      AuthService.changePassword(mockUser.id, 'wrong-password', 'newPass')
    ).rejects.toThrow('INVALID_PASSWORD');
  });
});
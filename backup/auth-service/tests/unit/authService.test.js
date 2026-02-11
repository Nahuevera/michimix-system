const AuthService = require('../../src/services/authService');
const User = require('../../src/models/User');
const RefreshToken = require('../../src/models/RefreshToken');

jest.mock('../../src/models/User');
jest.mock('../../src/models/RefreshToken');
jest.mock('../../src/config/redis', () => ({
  setex: jest.fn(),
  del: jest.fn(),
  get: jest.fn()
}));

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        role: 'SELLER'
      };

      User.findByEmail.mockResolvedValue(null);
      User.create.mockResolvedValue({
        id: '123',
        email: userData.email,
        role: userData.role
      });
      RefreshToken.create.mockResolvedValue({ token: 'refresh-token-123' });

      const result = await AuthService.register(userData);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user.email).toBe(userData.email);
    });

    it('should throw error if user already exists', async () => {
      User.findByEmail.mockResolvedValue({ id: '123', email: 'test@example.com' });

      await expect(AuthService.register({
        email: 'test@example.com',
        password: 'password123'
      })).rejects.toThrow('USER_ALREADY_EXISTS');
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123'
      };

      User.findByEmail.mockResolvedValue({
        id: '123',
        email: credentials.email,
        password_hash: 'hashed',
        role: 'SELLER',
        active: true
      });
      User.verifyPassword.mockResolvedValue(true);
      User.updateLastLogin.mockResolvedValue();
      RefreshToken.create.mockResolvedValue({ token: 'refresh-token-123' });

      const result = await AuthService.login(credentials);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw error with invalid credentials', async () => {
      User.findByEmail.mockResolvedValue(null);

      await expect(AuthService.login({
        email: 'test@example.com',
        password: 'wrong'
      })).rejects.toThrow('INVALID_CREDENTIALS');
    });
  });

  describe('generateAccessToken', () => {
    it('should generate a valid JWT token', () => {
      const user = {
        id: '123',
        email: 'test@example.com',
        role: 'SELLER'
      };

      const token = AuthService.generateAccessToken(user);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
    });
  });
});
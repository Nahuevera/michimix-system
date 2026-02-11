const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const redis = require('../config/redis');

class AuthService {
  static async register({ email, password, role }) {
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      throw new Error('USER_ALREADY_EXISTS');
    }

    const user = await User.create({ email, password, role });

    const accessToken = this.generateAccessToken(user);
    const refreshToken = await RefreshToken.create(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      },
      accessToken,
      refreshToken: refreshToken.token
    };
  }

  static async login({ email, password }) {
    const user = await User.findByEmail(email);
    if (!user) {
      throw new Error('INVALID_CREDENTIALS');
    }

    if (!user.active) {
      throw new Error('USER_INACTIVE');
    }

    const isValid = await User.verifyPassword(password, user.password_hash);
    if (!isValid) {
      throw new Error('INVALID_CREDENTIALS');
    }

    await User.updateLastLogin(user.id);

    const accessToken = this.generateAccessToken(user);
    const refreshToken = await RefreshToken.create(user.id);

    await redis.setex(
      `session:${user.id}`,
      24 * 60 * 60,
      JSON.stringify({ userId: user.id, email: user.email, role: user.role })
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        lastLogin: user.last_login
      },
      accessToken,
      refreshToken: refreshToken.token
    };
  }

  static async refreshAccessToken(refreshTokenString) {
    const tokenData = await RefreshToken.findByToken(refreshTokenString);
    if (!tokenData) {
      throw new Error('INVALID_REFRESH_TOKEN');
    }

    if (!tokenData.active) {
      throw new Error('USER_INACTIVE');
    }

    const accessToken = this.generateAccessToken({
      id: tokenData.user_id,
      email: tokenData.email,
      role: tokenData.role
    });

    return { accessToken };
  }

  static async logout(userId, refreshTokenString) {
    if (refreshTokenString) {
      await RefreshToken.delete(refreshTokenString);
    }

    await redis.del(`session:${userId}`);
  }

  static async logoutAll(userId) {
    await RefreshToken.deleteAllForUser(userId);
    await redis.del(`session:${userId}`);
    await redis.setex(`blacklist:${userId}`, 24 * 60 * 60, 'true');
  }

  static generateAccessToken(user) {
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role
    };

    return jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '24h'
    });
  }

  static verifyAccessToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      throw new Error('INVALID_TOKEN');
    }
  }

  static async isBlacklisted(userId) {
    const result = await redis.get(`blacklist:${userId}`);
    return result !== null;
  }

  static async changePassword(userId, oldPassword, newPassword) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('USER_NOT_FOUND');
    }

    const userWithPassword = await User.findByEmail(user.email);
    const isValid = await User.verifyPassword(oldPassword, userWithPassword.password_hash);
    if (!isValid) {
      throw new Error('INVALID_PASSWORD');
    }

    await User.update(userId, { password: newPassword });
    await this.logoutAll(userId);
  }
}

module.exports = AuthService;
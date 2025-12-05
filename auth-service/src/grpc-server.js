const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const jwt = require('jsonwebtoken');
const UserRepository = require('./db/repositories/UserRepository');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_ACCESS_EXPIRY = process.env.JWT_ACCESS_EXPIRY || '1h';
const JWT_REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';

// Load proto file
const PROTO_PATH = path.join(__dirname, '../../proto/auth.proto');
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const authProto = grpc.loadPackageDefinition(packageDefinition);

/**
 * Generate JWT access token
 */
function generateAccessToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      first_name: user.first_name,
      last_name: user.last_name,
    },
    JWT_SECRET,
    { expiresIn: JWT_ACCESS_EXPIRY }
  );
}

/**
 * Generate JWT refresh token
 */
function generateRefreshToken(user) {
  return jwt.sign(
    {
      id: user.id,
      type: 'refresh',
    },
    JWT_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRY }
  );
}

/**
 * Calculate token expiration date
 */
function getExpirationDate(expiry) {
  const now = new Date();
  const match = expiry.match(/^(\d+)([dhm])$/);

  if (!match) {
    return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // Default 7 days
  }

  const value = parseInt(match[1]);
  const unit = match[2];

  switch (unit) {
    case 'd':
      return new Date(now.getTime() + value * 24 * 60 * 60 * 1000);
    case 'h':
      return new Date(now.getTime() + value * 60 * 60 * 1000);
    case 'm':
      return new Date(now.getTime() + value * 60 * 1000);
    default:
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  }
}

/**
 * gRPC Service Implementation
 */
const authServiceImpl = {
  /**
   * Login - Authenticate user and return tokens
   */
  async Login(call, callback) {
    try {
      const { username, password } = call.request;

      console.log(`[Auth] Login attempt for username: ${username}`);

      // Validate input
      if (!username || !password) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Username and password are required',
        });
      }

      // Authenticate user
      const user = await UserRepository.authenticate(username, password);

      if (!user) {
        console.log(`[Auth] Login failed for username: ${username}`);
        return callback({
          code: grpc.status.UNAUTHENTICATED,
          message: 'Invalid username or password',
        });
      }

      // Generate tokens
      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      // Store refresh token
      const expiresAt = getExpirationDate(JWT_REFRESH_EXPIRY);
      await UserRepository.storeRefreshToken(user.id, refreshToken, expiresAt);

      console.log(`[Auth] Login successful for user: ${username} (ID: ${user.id})`);

      callback(null, {
        access_token: accessToken,
        refresh_token: refreshToken,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          first_name: user.first_name || '',
          last_name: user.last_name || '',
          email: user.email || '',
        },
      });
    } catch (error) {
      console.error('[Auth] Login error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * ValidateToken - Verify JWT token and return user info
   */
  async ValidateToken(call, callback) {
    try {
      const { token } = call.request;

      if (!token) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Token is required',
        });
      }

      // Verify token
      const decoded = jwt.verify(token, JWT_SECRET);

      // Check if user still exists
      const user = await UserRepository.findById(decoded.id);

      if (!user) {
        return callback({
          code: grpc.status.UNAUTHENTICATED,
          message: 'User not found',
        });
      }

      callback(null, {
        valid: true,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          first_name: user.first_name || '',
          last_name: user.last_name || '',
          email: user.email || '',
        },
      });
    } catch (error) {
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        return callback(null, {
          valid: false,
          user: null,
        });
      }

      console.error('[Auth] ValidateToken error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * RefreshToken - Generate new access token using refresh token
   */
  async RefreshToken(call, callback) {
    try {
      const { refresh_token } = call.request;

      if (!refresh_token) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Refresh token is required',
        });
      }

      // Verify refresh token
      const decoded = jwt.verify(refresh_token, JWT_SECRET);

      if (decoded.type !== 'refresh') {
        return callback({
          code: grpc.status.UNAUTHENTICATED,
          message: 'Invalid refresh token',
        });
      }

      // Validate refresh token in database
      const isValid = await UserRepository.validateRefreshToken(decoded.id, refresh_token);

      if (!isValid) {
        return callback({
          code: grpc.status.UNAUTHENTICATED,
          message: 'Refresh token is invalid or expired',
        });
      }

      // Get user
      const user = await UserRepository.findById(decoded.id);

      if (!user) {
        return callback({
          code: grpc.status.UNAUTHENTICATED,
          message: 'User not found',
        });
      }

      // Generate new access token
      const accessToken = generateAccessToken(user);

      console.log(`[Auth] Token refreshed for user: ${user.username}`);

      callback(null, {
        access_token: accessToken,
        refresh_token: refresh_token, // Return same refresh token
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          first_name: user.first_name || '',
          last_name: user.last_name || '',
          email: user.email || '',
        },
      });
    } catch (error) {
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        return callback({
          code: grpc.status.UNAUTHENTICATED,
          message: 'Invalid or expired refresh token',
        });
      }

      console.error('[Auth] RefreshToken error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * Logout - Revoke refresh token
   */
  async Logout(call, callback) {
    try {
      const { refresh_token } = call.request;

      if (!refresh_token) {
        return callback(null, { success: true }); // Already logged out
      }

      // Verify and decode token
      try {
        const decoded = jwt.verify(refresh_token, JWT_SECRET);

        // Revoke the refresh token
        await UserRepository.revokeRefreshToken(decoded.id, refresh_token);

        console.log(`[Auth] Logout successful for user ID: ${decoded.id}`);
      } catch (error) {
        // Token invalid or expired, but logout is still successful
        console.log('[Auth] Logout with invalid/expired token');
      }

      callback(null, { success: true });
    } catch (error) {
      console.error('[Auth] Logout error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * GetUserById - Get user information by ID
   */
  async GetUserById(call, callback) {
    try {
      const { user_id } = call.request;

      if (!user_id) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'User ID is required',
        });
      }

      const user = await UserRepository.findById(user_id);

      if (!user) {
        return callback({
          code: grpc.status.NOT_FOUND,
          message: 'User not found',
        });
      }

      callback(null, {
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          first_name: user.first_name || '',
          last_name: user.last_name || '',
          email: user.email || '',
        },
      });
    } catch (error) {
      console.error('[Auth] GetUserById error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },
};

/**
 * Create and return gRPC server
 */
function createServer() {
  const server = new grpc.Server();

  server.addService(authProto.AuthService.service, authServiceImpl);

  return server;
}

module.exports = { createServer, authServiceImpl };

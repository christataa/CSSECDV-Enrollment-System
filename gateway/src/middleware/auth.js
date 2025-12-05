const jwt = require('jsonwebtoken');
const { authService } = require('../grpc-clients');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

/**
 * Extract token from Authorization header
 */
function extractToken(req) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return null;
  }

  // Check for Bearer token format
  const parts = authHeader.split(' ');
  if (parts.length === 2 && parts[0] === 'Bearer') {
    return parts[1];
  }

  return null;
}

/**
 * Middleware to authenticate requests using JWT
 * Validates the token and attaches user info to req.user
 */
async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'No authentication token provided',
      });
    }

    // Verify token locally first (faster than gRPC call)
    try {
      const decoded = jwt.verify(token, JWT_SECRET);

      // Attach user info to request
      req.user = {
        id: decoded.id,
        username: decoded.username,
        role: decoded.role,
        first_name: decoded.first_name,
        last_name: decoded.last_name,
      };

      next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Token has expired',
          code: 'TOKEN_EXPIRED',
        });
      }

      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          error: 'Invalid authentication token',
        });
      }

      throw error;
    }
  } catch (error) {
    console.error('[Gateway] Authentication error:', error);
    return res.status(500).json({
      success: false,
      error: 'Authentication failed',
    });
  }
}

/**
 * Middleware to check if user has a specific role
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions',
        required_role: allowedRoles.join(' or '),
        user_role: req.user.role,
      });
    }

    next();
  };
}

/**
 * Optional authentication - doesn't fail if no token
 * Used for endpoints that work differently for authenticated vs anonymous users
 */
async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);

    if (!token) {
      req.user = null;
      return next();
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET);

      req.user = {
        id: decoded.id,
        username: decoded.username,
        role: decoded.role,
        first_name: decoded.first_name,
        last_name: decoded.last_name,
      };
    } catch (error) {
      // Invalid token, but continue as anonymous
      req.user = null;
    }

    next();
  } catch (error) {
    console.error('[Gateway] Optional auth error:', error);
    req.user = null;
    next();
  }
}

module.exports = {
  authenticate,
  requireRole,
  optionalAuth,
  extractToken,
};

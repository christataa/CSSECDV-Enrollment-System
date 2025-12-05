const express = require('express');
const { authService } = require('../grpc-clients');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/auth/login
 * Authenticate user and return JWT tokens
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    console.log(`[Gateway] Login request for username: ${username}`);

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: 'Username and password are required',
      });
    }

    // Call auth service
    const response = await authService.login(username, password);

    console.log(`[Gateway] Login successful for user: ${username}`);

    res.json({
      success: true,
      accessToken: response.access_token,
      refreshToken: response.refresh_token,
      user: response.user,
    });
  } catch (error) {
    console.error('[Gateway] Login error:', error);

    if (error.code === 2) { // gRPC UNKNOWN status
      return res.status(401).json({
        success: false,
        error: 'Invalid username or password',
      });
    }

    if (error.code === 3) { // gRPC INVALID_ARGUMENT
      return res.status(400).json({
        success: false,
        error: error.details || 'Invalid request',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Login failed',
    });
  }
});

/**
 * POST /api/auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    console.log('[Gateway] Token refresh request');

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required',
      });
    }

    // Call auth service
    const response = await authService.refreshToken(refreshToken);

    console.log('[Gateway] Token refresh successful');

    res.json({
      success: true,
      accessToken: response.access_token,
      refreshToken: response.refresh_token,
      user: response.user,
    });
  } catch (error) {
    console.error('[Gateway] Token refresh error:', error);

    if (error.code === 16) { // gRPC UNAUTHENTICATED
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired refresh token',
        code: 'REFRESH_TOKEN_INVALID',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Token refresh failed',
    });
  }
});

/**
 * GET /api/auth/verify
 * Verify current authentication status
 */
router.get('/verify', authenticate, async (req, res) => {
  try {
    console.log(`[Gateway] Token verification for user: ${req.user.username}`);

    res.json({
      success: true,
      valid: true,
      user: req.user,
    });
  } catch (error) {
    console.error('[Gateway] Token verification error:', error);

    res.status(500).json({
      success: false,
      error: 'Verification failed',
    });
  }
});

/**
 * POST /api/auth/logout
 * Logout user and revoke refresh token
 */
router.post('/logout', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    console.log('[Gateway] Logout request');

    // Call auth service (will revoke refresh token if provided)
    await authService.logout(refreshToken || '');

    console.log('[Gateway] Logout successful');

    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    console.error('[Gateway] Logout error:', error);

    // Even if logout fails on backend, consider it successful for client
    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  }
});

/**
 * GET /api/auth/me
 * Get current user information
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    console.log(`[Gateway] Get user info for: ${req.user.username}`);

    res.json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    console.error('[Gateway] Get user info error:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to get user information',
    });
  }
});

module.exports = router;

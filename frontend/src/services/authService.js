/**
 * Authentication Service
 * Handles user authentication via API Gateway
 */

import api from '../lib/api';
import TokenManager from '../lib/TokenManager';

class AuthService {
  /**
   * Login user
   */
  async login(username, password) {
    try {
      const response = await api.post('/auth/login', { username, password });

      if (response.success) {
        // Store tokens and user info
        TokenManager.setTokens(response.accessToken, response.refreshToken, response.user);

        return {
          success: true,
          user: response.user,
        };
      }

      return {
        success: false,
        error: 'Login failed',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Login failed',
      };
    }
  }

  /**
   * Logout user
   */
  async logout() {
    try {
      const refreshToken = TokenManager.getRefreshToken();

      // Call logout endpoint (revokes refresh token)
      await api.post('/auth/logout', { refreshToken });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Always clear local tokens
      TokenManager.clearTokens();
    }
  }

  /**
   * Verify current session
   */
  async verifySession() {
    try {
      const response = await api.get('/auth/verify');

      return {
        valid: response.success && response.valid,
        user: response.user,
      };
    } catch (error) {
      return {
        valid: false,
        error: error.message,
      };
    }
  }

  /**
   * Get current user info
   */
  async getCurrentUser() {
    try {
      const response = await api.get('/auth/me');

      if (response.success) {
        return {
          success: true,
          user: response.user,
        };
      }

      return {
        success: false,
        error: 'Failed to get user info',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken() {
    try {
      const refreshToken = TokenManager.getRefreshToken();

      if (!refreshToken) {
        return { success: false, error: 'No refresh token' };
      }

      const response = await api.post('/auth/refresh', { refreshToken });

      if (response.success) {
        TokenManager.setTokens(response.accessToken, response.refreshToken);
        TokenManager.setUser(response.user);

        return {
          success: true,
          user: response.user,
        };
      }

      return {
        success: false,
        error: 'Token refresh failed',
      };
    } catch (error) {
      TokenManager.clearTokens();

      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export default new AuthService();

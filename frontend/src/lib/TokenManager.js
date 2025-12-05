/**
 * Token management utility for distributed session handling
 * Handles JWT token storage, refresh, and validation across nodes
 */

const TOKEN_KEY = 'authToken';
const REFRESH_TOKEN_KEY = 'refreshToken';
const USER_KEY = 'authUser';
const API_BASE = '/api/auth';

class TokenManager {
  /**
   * Store tokens in localStorage for persistence across page reloads
   * and session sharing across distributed nodes
   */
  static setTokens(accessToken, refreshToken, user) {
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  /**
   * Retrieve stored access token
   */
  static getAccessToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  /**
   * Retrieve stored refresh token
   */
  static getRefreshToken() {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  /**
   * Retrieve stored user information
   */
  static getUser() {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  }

  /**
   * Clear all tokens and user data
   */
  static clearTokens() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  /**
   * Check if token is expired by parsing JWT payload
   */
  static isTokenExpired(token) {
    try {
      if (!token) return true;
      
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  /**
   * Refresh the access token using refresh token
   * Supports distributed nodes through API endpoint
   */
  static async refreshAccessToken() {
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) {
        return { success: false, error: 'No refresh token' };
      }

      const response = await fetch(`${API_BASE}/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await response.json();

      if (!data.success) {
        return { success: false, error: data.error };
      }

      // Update access token
      localStorage.setItem(TOKEN_KEY, data.accessToken);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));

      return { success: true, accessToken: data.accessToken, user: data.user };
    } catch (error) {
      console.error('Token refresh failed:', error);
      return { success: false, error: 'Token refresh failed' };
    }
  }

  /**
   * Check if session is valid by verifying token with server
   * Validates across all nodes
   */
  static async validateSession() {
    try {
      const token = this.getAccessToken();
      if (!token) {
        return { valid: false, reason: 'No token' };
      }

      const response = await fetch(`${API_BASE}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (!data.success) {
        // Try to refresh if token expired
        if (data.error === 'Token expired') {
          const refreshResult = await this.refreshAccessToken();
          return { valid: refreshResult.success, reason: refreshResult.error };
        }
        return { valid: false, reason: data.error };
      }

      return { valid: true, user: data.user };
    } catch (error) {
      console.error('Session validation failed:', error);
      return { valid: false, reason: 'Session validation failed' };
    }
  }

  /**
   * Get authorization header for API requests
   */
  static getAuthHeader() {
    const token = this.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}

export default TokenManager;

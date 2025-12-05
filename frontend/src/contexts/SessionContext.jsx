import React, { createContext, useContext, useEffect, useState } from 'react';
import AuthController from '../controllers/AuthController';
import TokenManager from '../lib/TokenManager';

/**
 * SessionContext for global session management
 * Provides session state and auth methods throughout the app
 */
const SessionContext = createContext();

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return context;
}

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isValidating, setIsValidating] = useState(false);

  // Check session on mount
  useEffect(() => {
    const initSession = async () => {
      try {
        const user = TokenManager.getUser();
        if (user) {
          // Validate with server
          const validation = await AuthController.verifySession();
          if (validation.valid) {
            setSession(user);
          } else {
            TokenManager.clearTokens();
          }
        }
      } catch (error) {
        console.error('Session init error:', error);
      } finally {
        setLoading(false);
      }
    };

    initSession();
  }, []);

  // Auto-refresh token before expiry
  useEffect(() => {
    if (!session) return;

    const checkTokenExpiry = async () => {
      const token = TokenManager.getAccessToken();
      if (token && TokenManager.isTokenExpired(token)) {
        setIsValidating(true);
        const result = await AuthController.refreshToken();
        if (!result.success) {
          // Refresh failed, logout
          await handleLogout();
        } else {
          setSession(result.user);
        }
        setIsValidating(false);
      }
    };

    // Check token every minute
    const interval = setInterval(checkTokenExpiry, 60000);
    return () => clearInterval(interval);
  }, [session]);

  const handleLogin = async (username, password) => {
    try {
      const result = await AuthController.login(username, password);
      if (result.success) {
        setSession(result.user);
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const handleLogout = async () => {
    try {
      await AuthController.logout();
      setSession(null);
    } catch (error) {
      console.error('Logout error:', error);
      // Force local logout even if server call fails
      setSession(null);
      TokenManager.clearTokens();
    }
  };

  const refreshSession = async () => {
    setIsValidating(true);
    try {
      const validation = await AuthController.verifySession();
      if (validation.valid) {
        setSession(validation.user);
        return { success: true };
      } else {
        TokenManager.clearTokens();
        setSession(null);
        return { success: false, error: validation.reason };
      }
    } catch (error) {
      return { success: false, error: error.message };
    } finally {
      setIsValidating(false);
    }
  };

  const value = {
    session,
    loading,
    isValidating,
    login: handleLogin,
    logout: handleLogout,
    refreshSession,
    isAuthenticated: !!session,
    getToken: TokenManager.getAccessToken,
  };

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
}

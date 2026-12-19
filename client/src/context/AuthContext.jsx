import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';
import {
  clearStoredAuthToken,
  registerUnauthorizedHandler,
  setStoredAuthToken,
} from '../services/api';

const AuthContext = createContext(null);

export function getRoleHomePath(role) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'DRIVER') return '/driver';
  if (role === 'STUDENT') return '/student';
  return '/';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authService.me();
      setUser(data.user || null);
      return data.user || null;
    } catch {
      clearStoredAuthToken();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    registerUnauthorizedHandler((message) => {
      clearStoredAuthToken();
      setUser((prev) => {
        if (prev) {
          toast.error(message || 'Your session expired. Please sign in again.');
        }
        return null;
      });
    });
  }, []);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    if (data.token) setStoredAuthToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    if (data.token) setStoredAuthToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      clearStoredAuthToken();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

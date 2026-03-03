import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { getDeviceId, getScreenResolution, getUserAgent } from '../lib/fingerprint';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  const buildContextHeaders = useCallback(() => {
    const deviceId = localStorage.getItem('deviceId') || '';
    const screenResolution = localStorage.getItem('screenResolution') || '';
    const userAgent = getUserAgent();
    return {
      'X-Device-Id': deviceId,
      'X-Screen-Resolution': screenResolution,
      'User-Agent': userAgent,
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const emailNorm = String(email || '').trim().toLowerCase();
    const deviceId = await getDeviceId();
    const screenResolution = getScreenResolution();
    localStorage.setItem('deviceId', deviceId);
    localStorage.setItem('screenResolution', screenResolution);
    const headers = {
      'X-Device-Id': deviceId,
      'X-Screen-Resolution': screenResolution,
    };
    const { ok, data } = await api.login(emailNorm, password, headers);
    if (!ok) throw new Error(data?.error || 'Login failed');
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (email, password, fullName) => {
    const emailNorm = String(email || '').trim().toLowerCase();
    const deviceId = await getDeviceId();
    const screenResolution = getScreenResolution();
    localStorage.setItem('deviceId', deviceId);
    localStorage.setItem('screenResolution', screenResolution);
    const headers = {
      'X-Device-Id': deviceId,
      'X-Screen-Resolution': screenResolution,
    };
    const { ok, data } = await api.register(emailNorm, password, fullName, headers);
    if (!ok) throw new Error(data?.error || 'Registration failed');
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('deviceId');
    localStorage.removeItem('screenResolution');
    localStorage.removeItem('simulateAttackActive');
    localStorage.removeItem('simulateAttackDeviceId');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    api.profile()
      .then(({ ok, data }) => {
        if (ok && data) setUser((u) => ({ ...u, fullName: data.fullName, email: data.email }));
        else logout();
      })
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [token, logout]);

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    buildContextHeaders,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);
const USER_KEY = 'crop-sathi-farmer';

const readCachedUser = () => {
  try {
    return getToken() ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [farmer, setFarmer] = useState(readCachedUser);

  const cache = (user) => {
    try {
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
      else localStorage.removeItem(USER_KEY);
    } catch { /* ignore */ }
  };

  const logout = useCallback(() => {
    setToken(null);
    cache(null);
    setFarmer(null);
  }, []);

  const login = (token, user) => {
    setToken(token);
    cache(user);
    setFarmer(user);
  };

  const updateFarmer = (user) => {
    cache(user);
    setFarmer(user);
  };

  useEffect(() => {
    if (!getToken()) return;
    api.me().then((r) => updateFarmer(r.data)).catch(() => { /* 401 is handled by auth-expired */ });
  }, []);

  useEffect(() => {
    window.addEventListener('auth-expired', logout);
    return () => window.removeEventListener('auth-expired', logout);
  }, [logout]);

  return (
    <AuthContext.Provider value={{ farmer, login, logout, updateFarmer, loading: false, isLoggedIn: !!farmer }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

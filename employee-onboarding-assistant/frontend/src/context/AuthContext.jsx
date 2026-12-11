import { createContext, useContext, useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('onboarding_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('onboarding_token');
    if (!token) {
      setLoading(false);
      return;
    }

    axiosClient
      .get('/auth/me')
      .then((res) => {
        const freshUser = res.data.data;
        setUser(freshUser);
        localStorage.setItem('onboarding_user', JSON.stringify(freshUser));
      })
      .catch(() => {
        localStorage.removeItem('onboarding_token');
        localStorage.removeItem('onboarding_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await axiosClient.post('/auth/login', { email, password });
    const { token, user: loggedInUser } = res.data.data;
    localStorage.setItem('onboarding_token', token);
    localStorage.setItem('onboarding_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (payload) => {
    const res = await axiosClient.post('/auth/register', payload);
    const { token, user: registeredUser } = res.data.data;
    localStorage.setItem('onboarding_token', token);
    localStorage.setItem('onboarding_user', JSON.stringify(registeredUser));
    setUser(registeredUser);
    return registeredUser;
  };

  const logout = () => {
    localStorage.removeItem('onboarding_token');
    localStorage.removeItem('onboarding_user');
    setUser(null);
  };

  const refreshProfile = async () => {
    const res = await axiosClient.get('/auth/me');
    const freshUser = res.data.data;
    setUser(freshUser);
    localStorage.setItem('onboarding_user', JSON.stringify(freshUser));
    return freshUser;
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('lifelink_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('lifelink_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
        localStorage.setItem('lifelink_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        localStorage.removeItem('lifelink_token');
        localStorage.removeItem('lifelink_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login({ email, password, expectedRole }) {
    const res = await api.post('/auth/login', { email, password, expectedRole });
    localStorage.setItem('lifelink_token', res.data.token);
    localStorage.setItem('lifelink_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  }

  async function registerDonor(payload) {
    const res = await api.post('/auth/register/donor', payload);
    localStorage.setItem('lifelink_token', res.data.token);
    localStorage.setItem('lifelink_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  }

  async function registerRequester(payload) {
    const res = await api.post('/auth/register/requester', payload);
    localStorage.setItem('lifelink_token', res.data.token);
    localStorage.setItem('lifelink_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  }

  function logout() {
    localStorage.removeItem('lifelink_token');
    localStorage.removeItem('lifelink_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, registerDonor, registerRequester, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

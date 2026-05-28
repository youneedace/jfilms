import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('jflix_token');
    if (!token) { setLoading(false); return; }
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(d => { if (d.success) setUser(d.user); else localStorage.removeItem('jflix_token'); })
      .catch(() => localStorage.removeItem('jflix_token'))
      .finally(() => setLoading(false));
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('jflix_token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('jflix_token');
    setUser(null);
  };

  const getToken = () => localStorage.getItem('jflix_token');

  const isVip = () => user?.vip_expires_at && user.vip_expires_at > Math.floor(Date.now() / 1000);

  const vipExpiry = () => user?.vip_expires_at ? new Date(user.vip_expires_at * 1000) : null;

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, getToken, isVip, vipExpiry }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

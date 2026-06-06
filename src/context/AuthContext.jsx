import { createContext, useContext, useState, useEffect } from 'react';

const _d = s => s.replace(/./g, (c, i) => String.fromCharCode(c.charCodeAt(0) - (i % 3 ? (i % 3 === 1 ? 1 : 4) : 3)));
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [watchHistory, setWatchHistory] = useState([]);

  const [showDeletedPrompt, setShowDeletedPrompt] = useState(false);

  const refreshHistory = () => {
    const token = localStorage.getItem('jflix_token');
    if (!token) return;
    fetch(_d("2btl0lltxrs}2bpo"), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(d => setWatchHistory(d.items || []))
      .catch(() => {});
  };

  useEffect(() => {
    fetch(_d("2btl0exul2ni")) // /api/auth/me
      .then(r => r.json())
      .then(async (d) => { 
        if (d.success) {
          setUser(d.user);
          localStorage.setItem('jflix_token', 'logged-in');
          try {
            const res = await fetch(_d("2btl0lltxrs}2bpo")); // /api/history/continue
            if (res.ok) {
              const data = await res.json();
              setWatchHistory(data.items || []);
            }
          } catch (e) {
            console.error('Error pre-loading history:', e);
          }
        } else {
          localStorage.removeItem('jflix_token'); 
          setUser(null);
          if (d.error === 'account_deleted') {
            if (localStorage.getItem('jfilms_deleted_prompt_shown') !== 'true') {
              setShowDeletedPrompt(true);
            }
          }
        }
      })
      .catch(() => {
        if (window.navigator.onLine !== false) {
          localStorage.removeItem('jflix_token');
          setUser(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('jflix_token', token); // Will store 'logged-in' dummy token returned by backend
    setUser(userData);
    refreshHistory();
  };

  const logout = () => {
    fetch('/api/auth/logout', { method: 'POST' }).finally(() => {
      localStorage.removeItem('jflix_token');
      setUser(null);
      setWatchHistory([]);
    });
  };

  const getToken = () => localStorage.getItem('jflix_token');

  const isVip = () => user?.vip_expires_at && user.vip_expires_at > Math.floor(Date.now() / 1000);

  const vipExpiry = () => user?.vip_expires_at ? new Date(user.vip_expires_at * 1000) : null;

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, getToken, isVip, vipExpiry, watchHistory, refreshHistory, showDeletedPrompt, setShowDeletedPrompt }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

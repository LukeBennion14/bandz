import { createContext, useContext, useState, useEffect } from 'react';
import { login as apiLogin } from '../data/api.js';

const AUTH_KEY = 'bandz_ortho';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem(AUTH_KEY);
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch (_) {}
    }
  }, []);

  const login = async (email, password) => {
    const result = await apiLogin(email, password);
    if (result.ok) {
      setUser(result.orthodontist);
      localStorage.setItem(AUTH_KEY, JSON.stringify(result.orthodontist));
      return true;
    }
    return false;
  };

  const setUserFromSignup = (orthodontist) => {
    setUser(orthodontist);
    localStorage.setItem(AUTH_KEY, JSON.stringify(orthodontist));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(AUTH_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, setUserFromSignup }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

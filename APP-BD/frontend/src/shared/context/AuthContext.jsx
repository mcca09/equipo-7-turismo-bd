import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'rutas_venezuela_session_v4';
const LEGACY_KEYS = ['rutas_venezuela_session_v1', 'rutas_venezuela_session_v2', 'rutas_venezuela_session_v3'];
const AuthContext = createContext(null);

function clearLegacyKeys() {
  for (const key of LEGACY_KEYS) {
    localStorage.removeItem(key);
  }
}

function readInitialSession() {
  try {
    clearLegacyKeys();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { user: null, token: null };
    const parsed = JSON.parse(raw);
    if (!parsed?.user || !parsed?.token) return { user: null, token: null };
    return { user: parsed.user, token: parsed.token };
  } catch {
    return { user: null, token: null };
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readInitialSession);

  const loginUser = useCallback((userData, token = null) => {
    setSession((prev) => {
      const nextToken = token || prev.token;
      if (!nextToken) {
        return { user: null, token: null };
      }
      const next = { user: userData, token: nextToken };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const logoutUser = useCallback(() => {
    setSession({ user: null, token: null });
    try {
      localStorage.removeItem(STORAGE_KEY);
      clearLegacyKeys();
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const onExpired = () => logoutUser();
    window.addEventListener('rutas-auth-expired', onExpired);
    return () => window.removeEventListener('rutas-auth-expired', onExpired);
  }, [logoutUser]);

  return (
    <AuthContext.Provider value={{ user: session.user, token: session.token, loginUser, logoutUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}

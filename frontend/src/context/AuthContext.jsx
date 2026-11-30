import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from 'notistack';
import { setUnauthorizedHandler } from '../api/client';
import { clearSession, getStoredUser, getToken, getTokenExpiry, isTokenExpired, saveSession } from '../utils/session';

const AuthContext = createContext(null);

// Initial state is read from localStorage, so a page refresh keeps the user logged in.
function readInitialSession() {
  const token = getToken();
  if (!token || isTokenExpired(token)) {
    clearSession();
    return { token: null, user: null };
  }
  return { token, user: getStoredUser() };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readInitialSession);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { enqueueSnackbar, closeSnackbar } = useSnackbar();

  const login = useCallback((token, user) => {
    saveSession(token, user);
    closeSnackbar(); // drop old "session expired" messages
    setSession({ token, user });
  }, [closeSnackbar]);

  // Clears token + user + cached employee data, then replaces history with /login
  // so the browser Back button cannot show protected pages afterwards.
  const logout = useCallback(
    (message) => {
      clearSession();
      setSession({ token: null, user: null });
      queryClient.clear();
      navigate('/login', { replace: true, state: message ? { message } : undefined });
    },
    [navigate, queryClient]
  );

  // Axios calls this on any 401 from a protected endpoint (invalid/expired token).
  useEffect(() => {
    setUnauthorizedHandler((message) => {
      if (!getToken()) return; // already logged out
      enqueueSnackbar(message, { variant: 'warning' });
      logout(message);
    });
  }, [logout, enqueueSnackbar]);

  // Automatically log out the moment the JWT expires.
  useEffect(() => {
    if (!session.token) return undefined;
    const exp = getTokenExpiry(session.token);
    if (!exp) return undefined;
    const id = setTimeout(() => {
      enqueueSnackbar('Your session has expired. Please log in again.', { variant: 'warning' });
      logout('Your session has expired. Please log in again.');
    }, Math.max(0, exp - Date.now()));
    return () => clearTimeout(id);
  }, [session.token, logout, enqueueSnackbar]);

  // Logging out in one tab logs out every open tab.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'token' && !e.newValue) logout();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [logout]);

  const value = useMemo(
    () => ({ ...session, isAuthenticated: Boolean(session.token), login, logout }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

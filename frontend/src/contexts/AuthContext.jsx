
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import api, { initializeCsrf } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const response = await api.get('/auth/me');
      const authenticatedUser = response.data.data.user;

      setUser(authenticatedUser);

      return authenticatedUser;
    } catch (error) {
      if (error.response?.status === 401) {
        setUser(null);
        return null;
      }

      throw error;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const initializeAuth = async () => {
      try {
        const response = await api.get('/auth/me');

        if (active) {
          setUser(response.data.data.user);
        }
      } catch (error) {
        if (active) {
          if (error.response?.status === 401) {
            setUser(null);
          } else {
            console.error(
              'Gagal memeriksa autentikasi:',
              error,
            );
          }
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    await initializeCsrf();

    const response = await api.post(
      '/auth/login',
      credentials,
    );

    const authenticatedUser = response.data.data.user;

    setUser(authenticatedUser);

    return authenticatedUser;
  }, []);

  const register = useCallback(async (formData) => {
    await initializeCsrf();

    const response = await api.post(
      '/auth/register',
      formData,
    );

    const authenticatedUser = response.data.data.user;

    setUser(authenticatedUser);

    return authenticatedUser;
  }, []);

  const logout = useCallback(async () => {
  try {
    await api.post('/auth/logout');
  } finally {
    setUser(null);
  }
}, []);
  const value = useMemo(() => ({
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    refreshUser,
  }), [
    user,
    loading,
    login,
    register,
    logout,
    refreshUser,
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth harus digunakan di dalam AuthProvider.',
    );
  }

  return context;
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, session, setUnauthorizedHandler } from '../lib/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(session.token ? session.user : null);
  const [loading, setLoading] = useState(!!session.token);

  const clear = useCallback(() => {
    session.clear();
    setUser(null);
  }, []);

  // Verify the stored token on start-up and refresh the cached user
  useEffect(() => {
    setUnauthorizedHandler(clear);
    if (!session.token) return;
    authApi
      .me()
      .then((res) => {
        session.save(null, res.user);
        setUser(res.user);
      })
      .catch((err) => {
        if (err.status === 401 || err.status === 403) clear();
      })
      .finally(() => setLoading(false));
  }, [clear]);

  const handleAuth = (res) => {
    session.save(res.token, res.user);
    setUser(res.user);
    return res.user;
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: !!user,
      login: async (data) => handleAuth(await authApi.login(data)),
      register: async (data) => handleAuth(await authApi.register(data)),
      logout: async () => {
        clear();
        await authApi.logout().catch(() => {});
      },
      updateUser: (u) => {
        session.save(null, u);
        setUser(u);
      },
      hasRole: (...roles) => !!user && roles.includes(user.role),
    }),
    [user, loading, clear]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

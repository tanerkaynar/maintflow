import { createContext, useContext, useState, type ReactNode } from 'react';
import { loginRequest } from '../api/maintflowApi';
import type { UserInfo } from '../types';

interface AuthContextType {
  user: UserInfo | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem('maintflow_token')
  );
  const [user, setUser] = useState<UserInfo | null>(() => {
    const saved = localStorage.getItem('maintflow_user');
    return saved ? (JSON.parse(saved) as UserInfo) : null;
  });

  const login = async (email: string, password: string) => {
    const data = await loginRequest(email, password);
    localStorage.setItem('maintflow_token', data.token);
    localStorage.setItem('maintflow_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem('maintflow_token');
    localStorage.removeItem('maintflow_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth sadece AuthProvider içinde kullanılabilir.');
  }
  return ctx;
}
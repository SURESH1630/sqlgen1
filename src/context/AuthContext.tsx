import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { apiClient } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  login: (email: string, pass: string) => Promise<void>;
  register: (name: string, email: string, pass: string) => Promise<void>;
  loginAsDemoUser: () => void;
  loginAsDemoAdmin: () => void;
  logout: () => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  authModalMode: 'login' | 'register';
  setAuthModalMode: (mode: 'login' | 'register') => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Default to demo student user for instant interactivity
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('sqlgen_user');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { }
    }
    return {
      id: 'usr-demo-1',
      name: 'Alex Mercer',
      email: 'demo@sqlgen.io',
      role: 'user',
      created_at: new Date().toISOString()
    };
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('sqlgen_token') || 'demo-token';
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('sqlgen_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('sqlgen_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const login = async (email: string, pass: string) => {
    const res = await apiClient.login(email, pass);
    setUser(res.user);
    setToken(res.token);
    localStorage.setItem('sqlgen_user', JSON.stringify(res.user));
    localStorage.setItem('sqlgen_token', res.token);
    setAuthModalOpen(false);
  };

  const register = async (name: string, email: string, pass: string) => {
    const res = await apiClient.register(name, email, pass);
    setUser(res.user);
    setToken(res.token);
    localStorage.setItem('sqlgen_user', JSON.stringify(res.user));
    localStorage.setItem('sqlgen_token', res.token);
    setAuthModalOpen(false);
  };

  const loginAsDemoUser = () => {
    const demoUser: User = {
      id: 'usr-demo-1',
      name: 'Alex Mercer (Student)',
      email: 'demo@sqlgen.io',
      role: 'user',
      created_at: new Date().toISOString()
    };
    setUser(demoUser);
    setToken('demo-user-token');
    localStorage.setItem('sqlgen_user', JSON.stringify(demoUser));
    setAuthModalOpen(false);
  };

  const loginAsDemoAdmin = () => {
    const adminUser: User = {
      id: 'usr-admin-1',
      name: 'System Administrator',
      email: 'admin@sqlgen.io',
      role: 'admin',
      created_at: new Date().toISOString()
    };
    setUser(adminUser);
    setToken('demo-admin-token');
    localStorage.setItem('sqlgen_user', JSON.stringify(adminUser));
    setAuthModalOpen(false);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('sqlgen_user');
    localStorage.removeItem('sqlgen_token');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        theme,
        toggleTheme,
        login,
        register,
        loginAsDemoUser,
        loginAsDemoAdmin,
        logout,
        authModalOpen,
        setAuthModalOpen,
        authModalMode,
        setAuthModalMode
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}

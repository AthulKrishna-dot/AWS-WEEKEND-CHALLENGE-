import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

interface User {
  id: number;
  email: string;
  full_name: string | null;
  settings: Record<string, any>;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, full_name: string) => Promise<void>;
  logout: () => void;
  updateSettings: (settings: Record<string, any>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchProfile = async () => {
    try {
      const data = await api.get<User>('/api/auth/me');
      setUser(data);
    } catch (e) {
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('username', email);
      formData.append('password', password);

      const tokenData = await api.post<{ access_token: string; token_type: string }>(
        '/api/auth/login',
        formData
      );
      localStorage.setItem('token', tokenData.access_token);
      await fetchProfile();
    } catch (e) {
      setLoading(false);
      throw e;
    }
  };

  const register = async (email: string, password: string, full_name: string) => {
    setLoading(true);
    try {
      await api.post('/api/auth/register', { email, password, full_name });
      // Automate login immediately
      await login(email, password);
    } catch (e) {
      setLoading(false);
      throw e;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const updateSettings = async (newSettings: Record<string, any>) => {
    try {
      const updatedUser = await api.put<User>('/api/auth/me/settings', { settings: newSettings });
      setUser(updatedUser);
    } catch (e) {
      console.error('Failed to update settings', e);
      throw e;
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateSettings }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

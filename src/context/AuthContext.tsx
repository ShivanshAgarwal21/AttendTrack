import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserSession } from '../types.js';

interface AuthContextType {
  session: UserSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<UserSession | null>(() => {
    const saved = localStorage.getItem('attendtrack_session') || localStorage.getItem('sams_session');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return null; }
    }
    return {
      username: 'admin',
      name: 'School Administrator',
      role: 'admin',
      token: 'admin_token_default_session_123'
    };
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (session) {
      localStorage.setItem('attendtrack_session', JSON.stringify(session));
    } else {
      localStorage.removeItem('attendtrack_session');
      localStorage.removeItem('sams_session');
    }
  }, [session]);

  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      setIsLoading(false);

      if (data.success && data.session) {
        setSession(data.session);
        return { success: true, message: data.message };
      } else {
        return { success: false, message: data.message || 'Login failed' };
      }
    } catch (err: any) {
      setIsLoading(false);
      return { success: false, message: 'Server connection error.' };
    }
  };

  const logout = async () => {
    if (session?.token) {
      try {
        await fetch('/api/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.token}` }
        });
      } catch (e) {
        // silent fail
      }
    }
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{
      session,
      isAuthenticated: !!session,
      isLoading,
      login,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

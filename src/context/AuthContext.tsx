import React, { createContext, useContext, useState } from 'react';
import {
  getStoredSession,
  loginUser,
  logoutUser,
  registerStaff,
  registerStudent,
} from '../services/dataService';
import type { AuthSession, UserRole } from '../types';

interface AuthContextValue {
  session: AuthSession | null;
  login: (input: {
    role: UserRole;
    identifier: string;
    password: string;
    messId?: string;
  }) => AuthSession;
  registerNewStudent: (input: {
    registrationNumber: string;
    fullName: string;
    password: string;
    confirmPassword: string;
    hostel: string;
    email?: string;
  }) => AuthSession;
  registerNewStaff: (input: {
    staffId: string;
    fullName: string;
    password: string;
    confirmPassword: string;
  }) => AuthSession;
  logout: () => void;
  refreshTrigger: number;
  notifyDataChanged: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(() => getStoredSession());
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const notifyDataChanged = () => setRefreshTrigger((n) => n + 1);

  const login = (input: {
    role: UserRole;
    identifier: string;
    password: string;
    messId?: string;
  }) => {
    const next = loginUser(input);
    setSession(next);
    notifyDataChanged();
    return next;
  };

  const registerNewStudent = (input: {
    registrationNumber: string;
    fullName: string;
    password: string;
    confirmPassword: string;
    hostel: string;
    email?: string;
  }) => {
    const next = registerStudent(input);
    setSession(next);
    notifyDataChanged();
    return next;
  };

  const registerNewStaff = (input: {
    staffId: string;
    fullName: string;
    password: string;
    confirmPassword: string;
  }) => {
    const next = registerStaff(input);
    setSession(next);
    notifyDataChanged();
    return next;
  };

  const logout = () => {
    logoutUser();
    setSession(null);
    notifyDataChanged();
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        login,
        registerNewStudent,
        registerNewStaff,
        logout,
        refreshTrigger,
        notifyDataChanged,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

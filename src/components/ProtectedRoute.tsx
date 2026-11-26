import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles, children }) => {
  const { session } = useAuth();

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(session.role)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-[#0F172A]">Access Restricted</h2>
          <p className="mt-2 text-sm text-slate-600">
            Your current role (<span className="font-semibold capitalize">{session.role}</span>)
            does not have permission to view this page.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to={
                session.role === 'manager'
                  ? '/manager'
                  : session.role === 'admin'
                    ? '/admin'
                    : '/dashboard'
              }
              className="rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
            >
              Go to My Workspace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

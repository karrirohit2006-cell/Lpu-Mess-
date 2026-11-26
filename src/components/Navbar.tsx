import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  UserPlus,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { session, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = (path: string) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive(path)
        ? 'bg-[#DCFCE7] text-[#14532D]'
        : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-[#0F172A]">
              LPU Mess Connect
            </span>
            <span className="hidden text-[11px] font-medium text-[#15803D] sm:block">
              Beat the Mess Rush. Eat Smart.
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          <Link to="/dashboard" className={navLinkClass('/dashboard')}>
            <LayoutDashboard className="h-4 w-4" />
            Explore Messes
          </Link>

          {session && (session.role === 'student' || session.role === 'staff') && (
            <Link to="/my-bookings" className={navLinkClass('/my-bookings')}>
              <CalendarCheck className="h-4 w-4" />
              My Bookings
            </Link>
          )}

          {session?.role === 'manager' && (
            <Link to="/manager" className={navLinkClass('/manager')}>
              <UtensilsCrossed className="h-4 w-4" />
              Manager Console ({session.assignedMessId})
            </Link>
          )}

          {session?.role === 'admin' && (
            <Link to="/admin" className={navLinkClass('/admin')}>
              <ShieldCheck className="h-4 w-4" />
              Admin Console
            </Link>
          )}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {session ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                <span className="inline-block h-2 w-2 rounded-full bg-[#15803D]" />
                <span className="text-xs font-semibold text-[#0F172A]">{session.fullName}</span>
                <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#14532D]">
                  {session.role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <LogIn className="h-4 w-4" />
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14532D]"
              >
                <UserPlus className="h-4 w-4" />
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          onClick={() => setMobileOpen((o) => !o)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass('/dashboard')}
            >
              <LayoutDashboard className="h-4 w-4" />
              Explore Messes
            </Link>
            {session && (session.role === 'student' || session.role === 'staff') && (
              <Link
                to="/my-bookings"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass('/my-bookings')}
              >
                <CalendarCheck className="h-4 w-4" />
                My Bookings
              </Link>
            )}
            {session?.role === 'manager' && (
              <Link
                to="/manager"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass('/manager')}
              >
                <UtensilsCrossed className="h-4 w-4" />
                Manager Console ({session.assignedMessId})
              </Link>
            )}
            {session?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass('/admin')}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Console
              </Link>
            )}
          </div>
          <div className="mt-4 border-t border-slate-100 pt-4">
            {session ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">{session.fullName}</p>
                  <p className="text-xs uppercase text-[#15803D]">
                    {session.role} • {session.identifier}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700"
                >
                  <LogIn className="h-4 w-4" />
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2 text-sm font-semibold text-white"
                >
                  <UserPlus className="h-4 w-4" />
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

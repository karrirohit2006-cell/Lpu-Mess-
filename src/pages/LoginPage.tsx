import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, Lock, Shield, User, Utensils } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ALL_MESS_IDS } from '../data/seedData';
import type { UserRole } from '../types';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>('student');
  const [identifier, setIdentifier] = useState('');
  const [messId, setMessId] = useState('BH1');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const session = login({
        role,
        identifier,
        password,
        messId: role === 'manager' ? messId : undefined,
      });
      if (session.role === 'manager') navigate('/manager');
      else if (session.role === 'admin') navigate('/admin');
      else navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    }
  };

  const quickFill = (
    targetRole: UserRole,
    id: string,
    pass: string,
    targetMess?: string
  ) => {
    setError(null);
    setRole(targetRole);
    setIdentifier(id);
    setPassword(pass);
    if (targetMess) setMessId(targetMess);
  };

  const roleTabs: { id: UserRole; label: string }[] = [
    { id: 'student', label: 'Student' },
    { id: 'staff', label: 'University Staff' },
    { id: 'manager', label: 'Mess Manager' },
    { id: 'admin', label: 'Admin' },
  ];

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12">
      {/* Login Form */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
        <h1 className="text-2xl font-extrabold text-[#0F172A]">Sign in to LPU Mess Connect</h1>
        <p className="mt-1 text-sm text-slate-600">
          Prototype authentication using local demo storage (not connected to official LPU
          systems).
        </p>

        {/* Role Tabs */}
        <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 sm:grid-cols-4">
          {roleTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setRole(t.id);
                setError(null);
              }}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                role === t.id
                  ? 'bg-white text-[#14532D] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700">
              {role === 'student'
                ? 'University Registration Number'
                : role === 'staff'
                  ? 'Staff ID'
                  : role === 'manager'
                    ? 'Manager ID'
                    : 'Admin ID'}
            </label>
            <div className="relative mt-1.5">
              <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={
                  role === 'student'
                    ? 'e.g. 12511838'
                    : role === 'staff'
                      ? 'e.g. STF-101'
                      : role === 'manager'
                        ? 'e.g. MGR-BH1'
                        : 'e.g. ADMIN-01'
                }
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>
          </div>

          {role === 'manager' && (
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Assigned Mess ID
              </label>
              <div className="relative mt-1.5">
                <Utensils className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <select
                  value={messId}
                  onChange={(e) => setMessId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                >
                  {ALL_MESS_IDS.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Managers can only access and update their assigned mess.
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700">Password</label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#15803D] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#14532D]"
          >
            Sign In as {roleTabs.find((t) => t.id === role)?.label}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          New student or staff member?{' '}
          <Link to="/register" className="font-semibold text-[#15803D] hover:underline">
            Create a prototype account
          </Link>
        </p>
      </div>

      {/* Demo Login Panel */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 lg:col-span-5">
        <div className="flex items-center gap-2 text-[#14532D]">
          <KeyRound className="h-5 w-5" />
          <h2 className="text-lg font-bold">Demo Login Panel</h2>
        </div>
        <p className="mt-1 text-xs text-emerald-900">
          Click any preset below to auto-fill credentials for faculty demonstration. All demo
          passwords are <code className="rounded bg-white px-1.5 py-0.5 font-bold">Demo@123</code>.
        </p>

        <div className="mt-5 space-y-3">
          <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#15803D]">Student Demo</span>
              <button
                type="button"
                onClick={() => quickFill('student', '12511838', 'Demo@123')}
                className="rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-xs font-bold text-[#14532D] hover:bg-emerald-200"
              >
                Use Credentials
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Reg No: <strong>12511838</strong> • Pass: <strong>Demo@123</strong>
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#15803D]">Staff Demo</span>
              <button
                type="button"
                onClick={() => quickFill('staff', 'STF-101', 'Demo@123')}
                className="rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-xs font-bold text-[#14532D] hover:bg-emerald-200"
              >
                Use Credentials
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Staff ID: <strong>STF-101</strong> • Pass: <strong>Demo@123</strong>
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#15803D]">
                Mess Manager (15 Accounts)
              </span>
              <button
                type="button"
                onClick={() => quickFill('manager', `MGR-${messId}`, 'Demo@123', messId)}
                className="rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-xs font-bold text-[#14532D] hover:bg-emerald-200"
              >
                Use {messId}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              ID format: <strong>MGR-BH1</strong> … <strong>MGR-CENTRAL2</strong>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {['BH1', 'BH5', 'CENTRAL1'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => quickFill('manager', `MGR-${m}`, 'Demo@123', m)}
                  className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:border-emerald-300 hover:bg-[#DCFCE7]"
                >
                  MGR-{m}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-xs font-bold uppercase text-[#15803D]">
                <Shield className="h-3.5 w-3.5" />
                University Admin
              </span>
              <button
                type="button"
                onClick={() => quickFill('admin', 'ADMIN-01', 'Demo@123')}
                className="rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-xs font-bold text-[#14532D] hover:bg-emerald-200"
              >
                Use Credentials
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Admin ID: <strong>ADMIN-01</strong> • Pass: <strong>Demo@123</strong>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2 rounded-xl bg-white/80 p-3 text-xs text-slate-600">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
          <span>
            Prototype notice: localStorage authentication is for academic demonstration only and is
            not production-grade security.
          </span>
        </div>
      </div>
    </div>
  );
};

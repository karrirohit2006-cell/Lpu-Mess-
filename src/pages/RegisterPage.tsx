import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Info, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HOSTEL_OPTIONS = [
  'BH1',
  'BH2',
  'BH3',
  'BH4',
  'BH5',
  'BH6',
  'BH7',
  'BH8',
  'BH9',
  'BH10',
  'BH11',
  'BH12',
  'BH13',
  'Day Scholar (Central Mess)',
];

export const RegisterPage: React.FC = () => {
  const { registerNewStudent, registerNewStaff } = useAuth();
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState<'student' | 'staff'>('student');
  const [identifier, setIdentifier] = useState('');
  const [fullName, setFullName] = useState('');
  const [hostel, setHostel] = useState('BH1');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (accountType === 'student') {
        registerNewStudent({
          registrationNumber: identifier,
          fullName,
          password,
          confirmPassword,
          hostel,
          email: email || undefined,
        });
      } else {
        registerNewStaff({
          staffId: identifier,
          fullName,
          password,
          confirmPassword,
        });
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">Prototype Registration</h1>
            <p className="text-xs text-slate-500">
              Demo account creation — not connected to official LPU authentication.
            </p>
          </div>
        </div>

        {/* Account Type Switch */}
        <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setAccountType('student');
              setError(null);
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              accountType === 'student'
                ? 'bg-white text-[#14532D] shadow-sm'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            Student Account
          </button>
          <button
            type="button"
            onClick={() => {
              setAccountType('staff');
              setError(null);
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              accountType === 'staff'
                ? 'bg-white text-[#14532D] shadow-sm'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            University Staff
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
          <span>
            Mess managers cannot self-register. Predefined manager accounts (e.g.,{' '}
            <strong>MGR-BH1</strong>) are available on the Login page.
          </span>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700">
              {accountType === 'student' ? 'University Registration Number *' : 'Staff ID *'}
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={accountType === 'student' ? 'e.g. 12511838' : 'e.g. STF-204'}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
            />
          </div>

          {accountType === 'student' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  Hostel Selection *
                </label>
                <select
                  value={hostel}
                  onChange={(e) => setHostel(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                >
                  {HOSTEL_OPTIONS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                />
              </div>
            </>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-700">Password *</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Confirm Password *
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#15803D] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#14532D]"
          >
            Create {accountType === 'student' ? 'Student' : 'Staff'} Account
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#15803D] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

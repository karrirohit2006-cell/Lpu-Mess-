import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Leaf,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CrowdBadge } from '../components/CrowdBadge';
import { useAuth } from '../context/AuthContext';
import { ALL_MESS_IDS } from '../data/seedData';
import {
  assignManagerToMess,
  getActivityLogs,
  getAllBookings,
  getAllFeedback,
  getAllFoodWaste,
  getAllMesses,
  getManagerAccounts,
  resetDemoDatabase,
} from '../services/dataService';
import type { MealPeriod } from '../types';
import {
  calculateFoodWasteMetrics,
  calculateWaitingTimeMinutes,
  formatRelativeTime,
  getEffectiveCrowdLevel,
} from '../utils/calculations';

type AdminTab = 'overview' | 'waste' | 'bookings' | 'managers' | 'feedback' | 'logs';

export const AdminDashboardPage: React.FC = () => {
  const { session, refreshTrigger, notifyDataChanged } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [typeFilter, setTypeFilter] = useState<'all' | 'hostel' | 'central'>('all');
  const [mealFilter, setMealFilter] = useState<'all' | MealPeriod>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [banner, setBanner] = useState<string | null>(null);

  const messes = useMemo(() => getAllMesses(), [refreshTrigger]);
  const allWaste = useMemo(() => getAllFoodWaste(), [refreshTrigger]);
  const allBookings = useMemo(() => getAllBookings(), [refreshTrigger]);
  const allFeedback = useMemo(() => getAllFeedback(), [refreshTrigger]);
  const managers = useMemo(() => getManagerAccounts(), [refreshTrigger]);
  const logs = useMemo(() => getActivityLogs(), [refreshTrigger]);

  const filteredMesses = messes.filter(
    (m) => typeFilter === 'all' || m.type === typeFilter
  );

  const filteredWaste = allWaste.filter((w) => {
    const messObj = messes.find((m) => m.id === w.messId);
    if (typeFilter !== 'all' && messObj?.type !== typeFilter) return false;
    if (mealFilter !== 'all' && w.meal !== mealFilter) return false;
    if (dateFilter && w.date !== dateFilter) return false;
    return true;
  });

  const wasteMetrics = calculateFoodWasteMetrics(filteredWaste);

  const comparisonData = filteredMesses.map((m) => ({
    id: m.id,
    waitMin: calculateWaitingTimeMinutes(
      m.queueCount,
      m.servingCounters,
      m.servingRatePerCounter
    ),
    queue: m.queueCount,
  }));

  const handleResetDemo = () => {
    resetDemoDatabase(session);
    setBanner('All 15 messes and demo records have been reset to the initial academic dataset.');
    notifyDataChanged();
  };

  const handleReassignManager = (mgrId: string, newMessId: string) => {
    try {
      assignManagerToMess(session, mgrId, newMessId);
      setBanner(`Reassigned manager to ${newMessId}.`);
      notifyDataChanged();
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Assignment failed.');
    }
  };

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'All 15 Messes' },
    { id: 'waste', label: 'Food-Waste Reports' },
    { id: 'bookings', label: 'All Bookings' },
    { id: 'managers', label: 'Manage Managers' },
    { id: 'feedback', label: 'All Feedback' },
    { id: 'logs', label: 'Activity Logs' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-xs font-bold text-[#14532D]">
            <ShieldCheck className="h-3.5 w-3.5" />
            University Admin Console
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Campus Dining &amp; Sustainability Oversight
          </h1>
        </div>
        <button
          onClick={handleResetDemo}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Demo Data
        </button>
      </div>

      {banner && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
          {banner}
        </div>
      )}

      {/* Global Filters */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-[#15803D] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | 'hostel' | 'central')}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="all">All Messes (15)</option>
            <option value="hostel">Hostel Messes (13)</option>
            <option value="central">Central Messes (2)</option>
          </select>
          <select
            value={mealFilter}
            onChange={(e) => setMealFilter(e.target.value as 'all' | MealPeriod)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="all">All Meals</option>
            <option value="Breakfast">Breakfast</option>
            <option value="Lunch">Lunch</option>
            <option value="Dinner">Dinner</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
          />
          {dateFilter && (
            <button
              onClick={() => setDateFilter('')}
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              Clear Date
            </button>
          )}
        </div>
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <BarChart3 className="h-5 w-5 text-[#15803D]" />
              Estimated Waiting Time Comparison (Minutes)
            </h2>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="id" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="m" />
                  <Tooltip />
                  <Bar
                    dataKey="waitMin"
                    name="Est. Wait (min)"
                    fill="#15803D"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mess</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Manager</th>
                  <th className="px-4 py-3">Queue / Cap</th>
                  <th className="px-4 py-3">Wait Time</th>
                  <th className="px-4 py-3">Crowd</th>
                  <th className="px-4 py-3">Food Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMesses.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-[#0F172A]">
                      <Link to={`/mess/${m.id}`} className="text-[#15803D] hover:underline">
                        {m.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 capitalize">{m.type}</td>
                    <td className="px-4 py-3">{m.managerName}</td>
                    <td className="px-4 py-3">
                      {m.queueCount} / {m.capacity}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      ~
                      {calculateWaitingTimeMinutes(
                        m.queueCount,
                        m.servingCounters,
                        m.servingRatePerCounter
                      )}{' '}
                      min
                    </td>
                    <td className="px-4 py-3">
                      <CrowdBadge level={getEffectiveCrowdLevel(m)} />
                    </td>
                    <td className="px-4 py-3">{m.foodAvailability}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: FOOD WASTE */}
      {tab === 'waste' && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs text-slate-500">Total Prepared</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
                {wasteMetrics.preparedKg} kg
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs text-slate-500">Total Served</p>
              <p className="mt-1 text-2xl font-extrabold text-[#15803D]">
                {wasteMetrics.servedKg} kg
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs text-slate-500">Total Leftover</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">
                {wasteMetrics.leftoverKg} kg
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs text-slate-500">Avg. Waste Percentage</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
                {wasteMetrics.wastePct}%
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <Leaf className="h-5 w-5 text-[#15803D]" />
              Recent Waste Entries ({filteredWaste.length})
            </h2>
            <div className="mt-4 max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Mess</th>
                    <th className="px-3 py-2">Meal</th>
                    <th className="px-3 py-2">Prepared</th>
                    <th className="px-3 py-2">Served</th>
                    <th className="px-3 py-2">Leftover</th>
                    <th className="px-3 py-2">Waste %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredWaste.slice(0, 40).map((w) => (
                    <tr key={w.id}>
                      <td className="px-3 py-2">{w.date}</td>
                      <td className="px-3 py-2 font-bold">{w.messId}</td>
                      <td className="px-3 py-2">{w.meal}</td>
                      <td className="px-3 py-2">{w.preparedKg} kg</td>
                      <td className="px-3 py-2 text-[#15803D]">{w.servedKg} kg</td>
                      <td className="px-3 py-2 text-amber-700">{w.leftoverKg} kg</td>
                      <td className="px-3 py-2 font-semibold">
                        {w.preparedKg > 0 ? ((w.leftoverKg / w.preparedKg) * 100).toFixed(1) : 0}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: BOOKINGS */}
      {tab === 'bookings' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
            <CalendarCheck className="h-5 w-5 text-[#15803D]" />
            All Meal Bookings ({allBookings.length})
          </h2>
          <div className="mt-4 space-y-2.5">
            {allBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-slate-700">{b.id}</span> •{' '}
                  <strong>{b.userName}</strong> ({b.userIdentifier}) →{' '}
                  <strong>{b.messName}</strong> ({b.meal}, {b.date}, {b.timeLabel})
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-bold ${
                    b.status === 'Confirmed'
                      ? 'bg-[#DCFCE7] text-[#14532D]'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: MANAGERS */}
      {tab === 'managers' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
            <Users className="h-5 w-5 text-[#15803D]" />
            Mess Manager Accounts ({managers.length})
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {managers.map((m) => (
              <div key={m.id} className="rounded-xl border border-slate-200 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#14532D]">{m.identifier}</span>
                  <Building2 className="h-4 w-4 text-slate-400" />
                </div>
                <p className="mt-1 text-sm font-bold text-[#0F172A]">{m.fullName}</p>
                <div className="mt-3">
                  <label className="block text-[11px] text-slate-500">Assigned Mess</label>
                  <select
                    value={m.assignedMessId}
                    onChange={(e) => handleReassignManager(m.id, e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold"
                  >
                    {ALL_MESS_IDS.map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: FEEDBACK */}
      {tab === 'feedback' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
            <MessageSquare className="h-5 w-5 text-[#15803D]" />
            Campus-Wide Feedback ({allFeedback.length})
          </h2>
          <div className="mt-4 space-y-2.5">
            {allFeedback.slice(0, 30).map((f) => (
              <div key={f.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                <div className="flex justify-between font-bold">
                  <span>
                    {f.messId} • {f.meal} • {f.userName}
                  </span>
                  <span className="text-amber-600">{f.rating} / 5 ★</span>
                </div>
                <p className="mt-1 text-slate-600">{f.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: LOGS */}
      {tab === 'logs' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
            <Activity className="h-5 w-5 text-[#15803D]" />
            System Activity Logs
          </h2>
          <div className="mt-4 space-y-2">
            {logs.map((l) => (
              <div
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700 ring-1 ring-slate-200">
                    {l.action}
                  </span>{' '}
                  <span className="font-medium text-slate-800">{l.details}</span>
                </div>
                <span className="text-slate-400">{formatRelativeTime(l.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

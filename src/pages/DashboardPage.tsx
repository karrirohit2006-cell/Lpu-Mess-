import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpDown,
  Building2,
  CalendarCheck,
  Clock,
  Filter,
  Search,
  Users,
  Utensils,
} from 'lucide-react';
import { CrowdBadge } from '../components/CrowdBadge';
import { useAuth } from '../context/AuthContext';
import { getAllBookings, getAllMesses } from '../services/dataService';
import type { CrowdLevel } from '../types';
import {
  calculateUtilizationPct,
  calculateWaitingTimeMinutes,
  formatRelativeTime,
  getCrowdBadgeStyles,
  getEffectiveCrowdLevel,
  getTodayDateString,
} from '../utils/calculations';

const CROWD_ORDER: Record<CrowdLevel, number> = {
  Low: 1,
  Moderate: 2,
  High: 3,
  'Very High': 4,
  'Over Capacity': 5,
};

export const DashboardPage: React.FC = () => {
  const { session, refreshTrigger } = useAuth();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'hostel' | 'central'>('all');
  const [crowdFilter, setCrowdFilter] = useState<'all' | CrowdLevel>('all');
  const [sortBy, setSortBy] = useState<'name' | 'wait' | 'crowd'>('wait');

  const messes = useMemo(() => getAllMesses(), [refreshTrigger]);
  const bookings = useMemo(() => getAllBookings(), [refreshTrigger]);

  const today = getTodayDateString();
  const todayConfirmedBookings = bookings.filter(
    (b) => b.date === today && b.status === 'Confirmed'
  ).length;

  const avgWait = Math.round(
    messes.reduce(
      (sum, m) =>
        sum + calculateWaitingTimeMinutes(m.queueCount, m.servingCounters, m.servingRatePerCounter),
      0
    ) / Math.max(1, messes.length)
  );

  const lowOrModCount = messes.filter((m) => {
    const lvl = getEffectiveCrowdLevel(m);
    return lvl === 'Low' || lvl === 'Moderate';
  }).length;

  const plentifulOrAvailCount = messes.filter(
    (m) => m.foodAvailability === 'Plentiful' || m.foodAvailability === 'Available'
  ).length;

  const filteredMesses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messes
      .filter((m) => {
        if (typeFilter !== 'all' && m.type !== typeFilter) return false;
        if (crowdFilter !== 'all' && getEffectiveCrowdLevel(m) !== crowdFilter) return false;
        if (
          q &&
          !m.name.toLowerCase().includes(q) &&
          !m.id.toLowerCase().includes(q) &&
          !m.locationLabel.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'wait') {
          const wa = calculateWaitingTimeMinutes(
            a.queueCount,
            a.servingCounters,
            a.servingRatePerCounter
          );
          const wb = calculateWaitingTimeMinutes(
            b.queueCount,
            b.servingCounters,
            b.servingRatePerCounter
          );
          return wa - wb;
        }
        if (sortBy === 'crowd') {
          return (
            CROWD_ORDER[getEffectiveCrowdLevel(a)] - CROWD_ORDER[getEffectiveCrowdLevel(b)]
          );
        }
        return a.name.localeCompare(b.name);
      });
  }, [messes, search, typeFilter, crowdFilter, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Campus Mess Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {session
              ? `Welcome, ${session.fullName}${session.hostel ? ` (${session.hostel})` : ''}. Compare simulated crowd levels across all 15 independent messes.`
              : 'Browse all 15 hostel and central messes. Log in to book meal slots or submit feedback.'}
          </p>
        </div>
        {session && (session.role === 'student' || session.role === 'staff') && (
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 self-start rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14532D]"
          >
            <CalendarCheck className="h-4 w-4" />
            My Meal Bookings
          </Link>
        )}
      </div>

      {/* Overview Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Available Messes</span>
            <Building2 className="h-4 w-4 text-[#15803D]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A]">{messes.length}</p>
          <p className="mt-0.5 text-xs text-slate-500">13 Hostel + 2 Central</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Low / Moderate Crowd</span>
            <Users className="h-4 w-4 text-[#15803D]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#15803D]">
            {lowOrModCount} / {messes.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Recommended right now</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Avg. Waiting Time</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A]">{avgWait} min</p>
          <p className="mt-0.5 text-xs text-slate-500">Simulated prototype avg</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Today&apos;s Bookings</span>
            <CalendarCheck className="h-4 w-4 text-[#15803D]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A]">{todayConfirmedBookings}</p>
          <p className="mt-0.5 text-xs text-slate-500">Confirmed meal slots</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Food Availability</span>
            <Utensils className="h-4 w-4 text-[#15803D]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A]">
            {plentifulOrAvailCount} / {messes.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Plentiful or Available</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by mess name, ID (e.g. BH5, CENTRAL1)..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter className="h-3.5 w-3.5" />
            Type:
          </div>
          {(['all', 'hostel', 'central'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                typeFilter === t
                  ? 'bg-[#15803D] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t === 'all' ? 'All (15)' : t === 'hostel' ? 'Hostel (13)' : 'Central (2)'}
            </button>
          ))}

          <select
            value={crowdFilter}
            onChange={(e) => setCrowdFilter(e.target.value as 'all' | CrowdLevel)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Crowd Levels</option>
            <option value="Low">Low</option>
            <option value="Moderate">Moderate</option>
            <option value="High">High</option>
            <option value="Very High">Very High</option>
            <option value="Over Capacity">Over Capacity</option>
          </select>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'wait' | 'crowd')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="wait">Sort: Lowest Wait Time</option>
              <option value="crowd">Sort: Lowest Crowd</option>
              <option value="name">Sort: Mess Name</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mess Cards Grid */}
      {filteredMesses.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">No messes match your filters.</p>
          <button
            onClick={() => {
              setSearch('');
              setTypeFilter('all');
              setCrowdFilter('all');
            }}
            className="mt-3 rounded-lg bg-[#DCFCE7] px-4 py-2 text-xs font-bold text-[#14532D]"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMesses.map((mess) => {
            const level = getEffectiveCrowdLevel(mess);
            const styles = getCrowdBadgeStyles(level);
            const utilPct = calculateUtilizationPct(mess.queueCount, mess.capacity);
            const waitMin = calculateWaitingTimeMinutes(
              mess.queueCount,
              mess.servingCounters,
              mess.servingRatePerCounter
            );

            return (
              <div
                key={mess.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {mess.type === 'central' ? 'Central Mess' : 'Hostel Mess'} • {mess.id}
                      </span>
                      <h2 className="text-lg font-extrabold text-[#0F172A]">{mess.name}</h2>
                    </div>
                    <CrowdBadge level={level} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">Queue Waiting</p>
                      <p className="text-base font-bold text-[#0F172A]">
                        {mess.queueCount} students
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">Est. Wait Time</p>
                      <p className="text-base font-bold text-[#15803D]">~{waitMin} min</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">Current Meal</p>
                      <p className="text-xs font-semibold text-slate-700">{mess.currentMeal}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">Food Status</p>
                      <p className="text-xs font-semibold text-slate-700">
                        {mess.foodAvailability}
                      </p>
                    </div>
                  </div>

                  {/* Utilization Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-500">Capacity Utilisation</span>
                      <span className="font-bold text-slate-700">
                        {utilPct}% ({mess.queueCount}/{mess.capacity})
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${styles.bar}`}
                        style={{ width: `${Math.min(100, utilPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <span className="text-[11px] text-slate-500">
                    Updated {formatRelativeTime(mess.lastUpdatedAt)}
                  </span>
                  <Link
                    to={`/mess/${mess.id}`}
                    className="rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#14532D]"
                  >
                    View Details &amp; Book
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

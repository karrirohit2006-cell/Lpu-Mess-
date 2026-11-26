import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  Leaf,
  LogIn,
  Scale,
  Sparkles,
  TrendingDown,
  UserPlus,
  Users,
  Utensils,
} from 'lucide-react';
import { CrowdBadge } from '../components/CrowdBadge';
import { getAllFoodWaste, getAllMesses } from '../services/dataService';
import {
  calculateFoodWasteMetrics,
  calculateWaitingTimeMinutes,
  getEffectiveCrowdLevel,
} from '../utils/calculations';

export const LandingPage: React.FC = () => {
  const messes = getAllMesses();
  const wasteMetrics = calculateFoodWasteMetrics(getAllFoodWaste());

  const avgWait = Math.round(
    messes.reduce(
      (sum, m) =>
        sum + calculateWaitingTimeMinutes(m.queueCount, m.servingCounters, m.servingRatePerCounter),
      0
    ) / messes.length
  );
  const lowCrowdCount = messes.filter((m) => getEffectiveCrowdLevel(m) === 'Low').length;
  const previewMesses = messes.slice(0, 6);

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-emerald-100 bg-gradient-to-br from-[#DCFCE7]/70 via-white to-[#F8FAFC]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#14532D] shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#15803D]" />
              INT335 Design Thinking • P01 — Beat the Mess Rush
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl">
              LPU Mess Connect
            </h1>
            <p className="mt-3 text-xl font-bold text-[#15803D] sm:text-2xl">
              Know the crowd. Save your time. Reduce food waste.
            </p>
            <p className="mt-3 max-w-2xl text-base text-slate-600">
              A smarter way to experience campus dining. Check simulated crowd levels across all 15
              hostel and central messes, estimate waiting times, book meal slots, and help dining
              teams minimize food waste.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14532D]"
              >
                Explore Messes
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-5 py-3 text-sm font-semibold text-[#14532D] shadow-sm transition hover:bg-[#DCFCE7]/50"
              >
                <Users className="h-4 w-4" />
                View Crowd
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <LogIn className="h-4 w-4" />
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <UserPlus className="h-4 w-4" />
                Register
              </Link>
            </div>
          </div>

          {/* Visual Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-emerald-200/80 bg-white/90 p-6 shadow-lg backdrop-blur">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                    Simulated Campus Overview
                  </p>
                  <h2 className="text-lg font-bold text-[#0F172A]">15 Independent Messes</h2>
                </div>
                <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#14532D]">
                  Demo Snapshot
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-slate-200/70">
                  <p className="text-xs text-slate-500">Avg. Wait Time</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">{avgWait} min</p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-slate-200/70">
                  <p className="text-xs text-slate-500">Low-Crowd Messes</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#15803D]">
                    {lowCrowdCount} / 15
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-slate-200/70">
                  <p className="text-xs text-slate-500">Food Utilisation</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
                    {wasteMetrics.utilizationPct}%
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-slate-200/70">
                  <p className="text-xs text-slate-500">Avg. Waste Rate</p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-600">
                    {wasteMetrics.wastePct}%
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                {previewMesses.map((mess) => {
                  const level = getEffectiveCrowdLevel(mess);
                  const wait = calculateWaitingTimeMinutes(
                    mess.queueCount,
                    mess.servingCounters,
                    mess.servingRatePerCounter
                  );
                  return (
                    <Link
                      key={mess.id}
                      to={`/mess/${mess.id}`}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-emerald-200 hover:bg-[#DCFCE7]/30"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">{mess.name}</p>
                        <p className="text-xs text-slate-500">
                          {mess.queueCount} waiting • ~{wait} min • {mess.foodAvailability}
                        </p>
                      </div>
                      <CrowdBadge level={level} />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
            The Problem (P01)
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Why campus dining feels unpredictable during peak hours
          </h2>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Users,
              title: 'Unpredictable Queues',
              desc: 'Students arrive at hostel or central messes without knowing if lines stretch outside the hall.',
            },
            {
              icon: Clock,
              title: 'Limited Meal Breaks',
              desc: 'Short 30–45 minute gaps between lectures make 25-minute queues stressful and disruptive.',
            },
            {
              icon: Scale,
              title: 'Uneven Demand',
              desc: 'Everyone rushes during the middle 30 minutes of lunch while early and late slots stay underused.',
            },
            {
              icon: TrendingDown,
              title: 'Food Waste',
              desc: 'Without demand visibility, kitchens over-prepare or run short, increasing daily leftover waste.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0F172A]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Solution Section */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
              Our Design-Thinking Solution
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
              Coordinated dining for students, managers, and sustainability
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Utensils,
                title: 'Crowd Visibility',
                desc: 'Separate dashboards for BH1–BH13 and Central Mess 1 & 2 with clear Low-to-Very-High badges.',
              },
              {
                icon: CalendarClock,
                title: 'Smart Meal-Slot Booking',
                desc: 'Reserve 30-minute Breakfast, Lunch, or Dinner slots with capacity caps to flatten peak rushes.',
              },
              {
                icon: CheckCircle2,
                title: 'Waiting-Time Estimation',
                desc: 'Transparent queue-to-counter serving rate formula plus rule-based upcoming meal predictions.',
              },
              {
                icon: BarChart3,
                title: 'Food-Waste Monitoring',
                desc: 'Managers log prepared, served, and leftover kg per meal to surface sustainability insights.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-emerald-100 bg-[#F8FAFC] p-6 transition hover:border-emerald-300 hover:bg-[#DCFCE7]/30"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#0F172A]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#14532D] p-6 text-white sm:p-8">
            <div className="flex items-start gap-3">
              <Leaf className="mt-1 h-6 w-6 shrink-0 text-[#DCFCE7]" />
              <div>
                <h3 className="text-lg font-bold">Ready to test the interactive prototype?</h3>
                <p className="mt-1 text-sm text-emerald-100">
                  Log in with one-click demo credentials for Student, Staff, Mess Manager, or
                  University Admin.
                </p>
              </div>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#14532D] transition hover:bg-[#DCFCE7]"
            >
              Open Demo Login
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

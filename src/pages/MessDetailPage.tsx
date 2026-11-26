import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Leaf,
  MessageSquare,
  Star,
  TrendingUp,
  Users,
  Utensils,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CrowdBadge } from '../components/CrowdBadge';
import { useAuth } from '../context/AuthContext';
import {
  bookMealSlot,
  getCrowdHistoryForMess,
  getFeedbackForMess,
  getFoodWasteForMess,
  getMealSlotsForMess,
  getMenuForMess,
  getMessById,
  submitFeedback,
} from '../services/dataService';
import type { FeedbackEntry, MealBooking, MealPeriod } from '../types';
import {
  calculateFoodWasteMetrics,
  calculateUtilizationPct,
  calculateWaitingTimeMinutes,
  formatRelativeTime,
  getCrowdBadgeStyles,
  getEffectiveCrowdLevel,
  getTodayDateString,
  predictMealCrowd,
} from '../utils/calculations';

export const MessDetailPage: React.FC = () => {
  const { messId } = useParams<{ messId: string }>();
  const { session, refreshTrigger, notifyDataChanged } = useAuth();

  const [selectedMeal, setSelectedMeal] = useState<MealPeriod>('Lunch');
  const [bookingDate, setBookingDate] = useState<string>(getTodayDateString());
  const [bookingConfirmation, setBookingConfirmation] = useState<MealBooking | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Feedback form state
  const [fbMeal, setFbMeal] = useState<MealPeriod>('Lunch');
  const [fbRating, setFbRating] = useState<number>(5);
  const [fbQuality, setFbQuality] = useState<FeedbackEntry['foodQuality']>('Good');
  const [fbWaitExp, setFbWaitExp] = useState<FeedbackEntry['waitingExperience']>('Fast');
  const [fbComment, setFbComment] = useState('');
  const [fbDuplicateReason, setFbDuplicateReason] = useState('');
  const [fbStatus, setFbStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const mess = useMemo(() => (messId ? getMessById(messId) : undefined), [messId, refreshTrigger]);
  const menu = useMemo(() => (messId ? getMenuForMess(messId) : []), [messId, refreshTrigger]);
  const slots = useMemo(() => (messId ? getMealSlotsForMess(messId) : []), [messId, refreshTrigger]);
  const history = useMemo(
    () => (messId ? getCrowdHistoryForMess(messId) : []),
    [messId, refreshTrigger]
  );
  const wasteRecords = useMemo(
    () => (messId ? getFoodWasteForMess(messId) : []),
    [messId, refreshTrigger]
  );
  const feedbackList = useMemo(
    () => (messId ? getFeedbackForMess(messId) : []),
    [messId, refreshTrigger]
  );

  if (!mess) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#0F172A]">Mess Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The requested mess ID ({messId}) does not exist.
        </p>
        <Link
          to="/dashboard"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const level = getEffectiveCrowdLevel(mess);
  const styles = getCrowdBadgeStyles(level);
  const utilPct = calculateUtilizationPct(mess.queueCount, mess.capacity);
  const waitMin = calculateWaitingTimeMinutes(
    mess.queueCount,
    mess.servingCounters,
    mess.servingRatePerCounter
  );
  const wasteMetrics = calculateFoodWasteMetrics(wasteRecords);

  const predictions = (['Breakfast', 'Lunch', 'Dinner'] as MealPeriod[]).map((meal) =>
    predictMealCrowd(mess, meal, history, slots)
  );

  const chartData = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
    const pt = history.find((h) => h.dayOfWeek === day && h.meal === selectedMeal);
    return {
      day,
      utilization: pt?.utilizationPct ?? 40,
      waitMin: pt?.waitMinutes ?? 8,
    };
  });

  const filteredMenu = menu.filter((item) => item.meal === selectedMeal);
  const filteredSlots = slots.filter((s) => s.meal === selectedMeal);

  const avgRating =
    feedbackList.length > 0
      ? (feedbackList.reduce((s, f) => s + f.rating, 0) / feedbackList.length).toFixed(1)
      : 'N/A';

  const handleBookSlot = (slotId: string) => {
    setBookingError(null);
    setBookingConfirmation(null);
    try {
      const result = bookMealSlot(session, {
        messId: mess.id,
        slotId,
        date: bookingDate,
      });
      setBookingConfirmation(result);
      notifyDataChanged();
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Booking failed.');
    }
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFbStatus(null);
    try {
      submitFeedback(session, {
        messId: mess.id,
        meal: fbMeal,
        rating: fbRating,
        foodQuality: fbQuality,
        waitingExperience: fbWaitExp,
        comment: fbComment,
        duplicateReason: fbDuplicateReason || undefined,
      });
      setFbComment('');
      setFbDuplicateReason('');
      setFbStatus({ type: 'ok', msg: 'Thank you! Your feedback has been recorded.' });
      notifyDataChanged();
    } catch (err) {
      setFbStatus({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Unable to submit feedback.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All 15 Messes
      </Link>

      {/* Top Hero Header */}
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-xs font-bold text-[#14532D]">
                {mess.id}
              </span>
              <span className="text-xs font-medium text-slate-500">{mess.locationLabel}</span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
              {mess.name}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Last updated by mess manager ({mess.lastUpdatedBy}) at{' '}
              {formatRelativeTime(mess.lastUpdatedAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <CrowdBadge level={level} size="md" />
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-right">
              <p className="text-[11px] font-medium text-slate-500">Current Meal</p>
              <p className="text-sm font-bold text-[#0F172A]">{mess.currentMeal}</p>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-slate-200/70">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Current Queue</span>
              <Users className="h-4 w-4 text-[#15803D]" />
            </div>
            <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
              {mess.queueCount} students
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Capacity: {mess.capacity} seats</p>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-slate-200/70">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Estimated Waiting Time</span>
              <Clock className="h-4 w-4 text-[#15803D]" />
            </div>
            <p className="mt-1 text-2xl font-extrabold text-[#15803D]">~{waitMin} min</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {mess.servingCounters} counters @ {mess.servingRatePerCounter}/min each
            </p>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-slate-200/70">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Food Availability</span>
              <Utensils className="h-4 w-4 text-[#15803D]" />
            </div>
            <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">{mess.foodAvailability}</p>
            <p className="mt-0.5 text-xs text-slate-500">Updated by manager</p>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-slate-200/70">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Student Rating</span>
              <Star className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">{avgRating} / 5</p>
            <p className="mt-0.5 text-xs text-slate-500">{feedbackList.length} reviews</p>
          </div>
        </div>

        {/* Capacity Progress Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-600">Capacity Utilisation</span>
            <span className="text-[#0F172A]">{utilPct}%</span>
          </div>
          <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${styles.bar}`}
              style={{ width: `${Math.min(100, utilPct)}%` }}
            />
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <Info className="h-3.5 w-3.5 text-slate-400" />
            Estimated waiting time is based on prototype data and may differ from actual
            conditions.
          </p>
        </div>
      </div>

      {/* Meal Period Selector */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200">
          {(['Breakfast', 'Lunch', 'Dinner'] as MealPeriod[]).map((meal) => (
            <button
              key={meal}
              onClick={() => setSelectedMeal(meal)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                selectedMeal === meal
                  ? 'bg-[#15803D] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {meal}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-slate-600">
          {mess.mealTimings.map((t) => (
            <span
              key={t.meal}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium"
            >
              <strong>{t.meal}:</strong> {t.start} – {t.end}
            </span>
          ))}
        </div>
      </div>

      {/* Meal-Slot Booking & Menu Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Meal-Slot Booking */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#0F172A]">
              Book {selectedMeal} Slot
            </h2>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#15803D]" />
              <input
                type="date"
                min={getTodayDateString()}
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
              />
            </div>
          </div>

          {!session && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Please{' '}
              <Link to="/login" className="font-bold underline">
                log in
              </Link>{' '}
              as a student or staff member to reserve a meal slot.
            </div>
          )}

          {bookingError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{bookingError}</span>
            </div>
          )}

          {bookingConfirmation && (
            <div className="mt-4 rounded-xl border border-emerald-300 bg-[#DCFCE7]/70 p-4 text-xs text-[#14532D]">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
                Booking Confirmed!
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <p>
                  <strong>Booking ID:</strong> {bookingConfirmation.id}
                </p>
                <p>
                  <strong>Mess:</strong> {bookingConfirmation.messName}
                </p>
                <p>
                  <strong>Meal:</strong> {bookingConfirmation.meal}
                </p>
                <p>
                  <strong>Date:</strong> {bookingConfirmation.date}
                </p>
                <p className="col-span-2">
                  <strong>Time Slot:</strong> {bookingConfirmation.timeLabel}
                </p>
              </div>
            </div>
          )}

          <div className="mt-4 space-y-3">
            {filteredSlots.map((slot) => {
              const remaining = Math.max(0, slot.maxCapacity - slot.bookedCount);
              const pct = Math.round((slot.bookedCount / Math.max(1, slot.maxCapacity)) * 100);
              const isFull = remaining === 0;
              return (
                <div
                  key={slot.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex-1">
                    <p className="text-sm font-bold text-[#0F172A]">{slot.timeLabel}</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Booked: {slot.bookedCount}/{slot.maxCapacity} •{' '}
                      <span className={isFull ? 'font-bold text-red-600' : 'font-semibold text-[#15803D]'}>
                        {remaining} slots left
                      </span>
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${pct > 85 ? 'bg-red-500' : pct > 60 ? 'bg-amber-500' : 'bg-[#15803D]'}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                  <button
                    disabled={isFull || !session}
                    onClick={() => handleBookSlot(slot.id)}
                    className="rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#14532D] disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {isFull ? 'Slot Full' : 'Book Slot'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Menu & Food Availability */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#0F172A]">{selectedMeal} Menu</h2>
            <span className="text-xs font-semibold text-slate-500">
              {filteredMenu.filter((i) => i.available).length} of {filteredMenu.length} available
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {filteredMenu.length === 0 ? (
              <p className="text-sm text-slate-500">No menu items listed for {selectedMeal}.</p>
            ) : (
              filteredMenu.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full ${
                          item.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                        }`}
                        title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                      />
                      <p className="text-sm font-bold text-[#0F172A]">{item.name}</p>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      item.available
                        ? 'bg-[#DCFCE7] text-[#14532D]'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {item.available ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Crowd Prediction & Weekly Trend */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0F172A]">
                <TrendingUp className="h-5 w-5 text-[#15803D]" />
                {selectedMeal} Crowd Trend &amp; Prediction
              </h2>
              <p className="text-xs text-slate-500">
                Prototype prediction based on simulated historical data.
              </p>
            </div>
          </div>

          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} unit="%" />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="utilization"
                  name="Utilization %"
                  stroke="#15803D"
                  fill="#DCFCE7"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="text-lg font-extrabold text-[#0F172A]">Upcoming Meal Predictions</h2>
          <p className="text-xs text-slate-500">
            Transparent rule-based forecast using history + slot bookings.
          </p>
          <div className="mt-4 space-y-3">
            {predictions.map((p) => (
              <div key={p.meal} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#0F172A]">{p.meal}</span>
                  <CrowdBadge level={p.predictedLevel} />
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Est. Wait: <strong>~{p.predictedWaitMinutes} min</strong> • Best slot:{' '}
                  <strong className="text-[#15803D]">{p.recommendedSlot}</strong>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Food Waste Stats & Feedback */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Food Waste Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0F172A]">
            <Leaf className="h-5 w-5 text-[#15803D]" />
            Food-Waste Statistics (7 Days)
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Total Prepared</p>
              <p className="mt-1 text-xl font-extrabold text-[#0F172A]">
                {wasteMetrics.preparedKg} kg
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Total Served</p>
              <p className="mt-1 text-xl font-extrabold text-[#15803D]">
                {wasteMetrics.servedKg} kg
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Total Leftover</p>
              <p className="mt-1 text-xl font-extrabold text-amber-600">
                {wasteMetrics.leftoverKg} kg
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Waste Rate</p>
              <p className="mt-1 text-xl font-extrabold text-[#0F172A]">
                {wasteMetrics.wastePct}%
              </p>
            </div>
          </div>
        </div>

        {/* Feedback Section */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0F172A]">
            <MessageSquare className="h-5 w-5 text-[#15803D]" />
            Student &amp; Staff Feedback
          </h2>

          {session && (session.role === 'student' || session.role === 'staff' || session.role === 'admin') && (
            <form onSubmit={handleFeedbackSubmit} className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4">
              {fbStatus && (
                <div
                  className={`rounded-lg p-2.5 text-xs font-medium ${
                    fbStatus.type === 'ok'
                      ? 'bg-[#DCFCE7] text-[#14532D]'
                      : 'bg-red-50 text-red-800'
                  }`}
                >
                  {fbStatus.msg}
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-4">
                <select
                  value={fbMeal}
                  onChange={(e) => setFbMeal(e.target.value as MealPeriod)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                </select>
                <select
                  value={fbRating}
                  onChange={(e) => setFbRating(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Stars
                    </option>
                  ))}
                </select>
                <select
                  value={fbQuality}
                  onChange={(e) => setFbQuality(e.target.value as FeedbackEntry['foodQuality'])}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="Excellent">Food: Excellent</option>
                  <option value="Good">Food: Good</option>
                  <option value="Average">Food: Average</option>
                  <option value="Needs Improvement">Needs Improvement</option>
                </select>
                <select
                  value={fbWaitExp}
                  onChange={(e) =>
                    setFbWaitExp(e.target.value as FeedbackEntry['waitingExperience'])
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="Fast">Wait: Fast</option>
                  <option value="Reasonable">Wait: Reasonable</option>
                  <option value="Slow">Wait: Slow</option>
                  <option value="Very Slow">Wait: Very Slow</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={fbComment}
                onChange={(e) => setFbComment(e.target.value)}
                placeholder="Share your dining or queue experience..."
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs focus:border-[#15803D] focus:outline-none"
              />
              {fbStatus?.type === 'err' && fbStatus.msg.includes('already submitted') && (
                <input
                  type="text"
                  value={fbDuplicateReason}
                  onChange={(e) => setFbDuplicateReason(e.target.value)}
                  placeholder="Reason for additional feedback on same meal today..."
                  className="w-full rounded-lg border border-amber-300 bg-white p-2 text-xs"
                />
              )}
              <button
                type="submit"
                className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532D]"
              >
                Submit Feedback
              </button>
            </form>
          )}

          <div className="mt-4 space-y-2.5">
            {feedbackList.slice(0, 4).map((fb) => (
              <div key={fb.id} className="rounded-xl border border-slate-100 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0F172A]">
                    {fb.userName} ({fb.meal})
                  </span>
                  <span className="font-bold text-amber-600">{fb.rating} / 5 ★</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{fb.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

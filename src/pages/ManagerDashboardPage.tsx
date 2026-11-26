import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Leaf,
  MessageSquare,
  Plus,
  Settings2,
  Trash2,
  Users,
  Utensils,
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
import {
  addFoodWasteRecord,
  deleteMenuItem,
  getActivityLogs,
  getBookingsForMess,
  getFeedbackForMess,
  getFoodWasteForMess,
  getMealSlotsForMess,
  getMenuForMess,
  getMessById,
  updateMealSlotCapacity,
  updateMessCrowd,
  upsertMenuItem,
} from '../services/dataService';
import type {
  CrowdLevel,
  FoodAvailabilityStatus,
  MealPeriod,
} from '../types';
import {
  calculateFoodWasteMetrics,
  calculateUtilizationPct,
  calculateWaitingTimeMinutes,
  classifyCrowdLevel,
  formatRelativeTime,
  getEffectiveCrowdLevel,
  getTodayDateString,
} from '../utils/calculations';

type ManagerTab = 'overview' | 'crowd' | 'menu' | 'slots' | 'waste' | 'feedback';

export const ManagerDashboardPage: React.FC = () => {
  const { session, refreshTrigger, notifyDataChanged } = useAuth();
  const messId = session?.assignedMessId ?? '';

  const [activeTab, setActiveTab] = useState<ManagerTab>('overview');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const mess = useMemo(() => getMessById(messId), [messId, refreshTrigger]);
  const menu = useMemo(() => getMenuForMess(messId), [messId, refreshTrigger]);
  const slots = useMemo(() => getMealSlotsForMess(messId), [messId, refreshTrigger]);
  const bookings = useMemo(() => getBookingsForMess(messId), [messId, refreshTrigger]);
  const wasteRecords = useMemo(() => getFoodWasteForMess(messId), [messId, refreshTrigger]);
  const feedbackList = useMemo(() => getFeedbackForMess(messId), [messId, refreshTrigger]);
  const logs = useMemo(
    () => getActivityLogs().filter((l) => l.messId === messId).slice(0, 8),
    [messId, refreshTrigger]
  );

  // Crowd form state
  const [queueCount, setQueueCount] = useState<number>(mess?.queueCount ?? 40);
  const [servingCounters, setServingCounters] = useState<number>(mess?.servingCounters ?? 3);
  const [servingRate, setServingRate] = useState<number>(mess?.servingRatePerCounter ?? 3);
  const [capacity, setCapacity] = useState<number>(mess?.capacity ?? 300);
  const [currentMeal, setCurrentMeal] = useState<MealPeriod>(mess?.currentMeal ?? 'Lunch');
  const [foodAvail, setFoodAvail] = useState<FoodAvailabilityStatus>(
    mess?.foodAvailability ?? 'Available'
  );
  const [crowdOverride, setCrowdOverride] = useState<CrowdLevel | 'AUTO'>(
    mess?.crowdOverride ?? 'AUTO'
  );
  const [lowMax, setLowMax] = useState<number>(mess?.thresholds.lowMax ?? 25);
  const [modMax, setModMax] = useState<number>(mess?.thresholds.moderateMax ?? 50);
  const [highMax, setHighMax] = useState<number>(mess?.thresholds.highMax ?? 75);

  // Menu form state
  const [newItemMeal, setNewItemMeal] = useState<MealPeriod>('Lunch');
  const [newItemName, setNewItemName] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemCat, setNewItemCat] = useState('Main Course');
  const [newItemVeg, setNewItemVeg] = useState(true);

  // Food waste form state
  const [wasteDate, setWasteDate] = useState(getTodayDateString());
  const [wasteMeal, setWasteMeal] = useState<MealPeriod>('Lunch');
  const [preparedKg, setPreparedKg] = useState('120');
  const [servedKg, setServedKg] = useState('108');
  const [leftoverKg, setLeftoverKg] = useState('12');
  const [studentsServed, setStudentsServed] = useState('240');
  const [adjustmentNote, setAdjustmentNote] = useState('');

  if (!mess) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-[#0F172A]">No Assigned Mess Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your manager account is not linked to a valid mess ID.
        </p>
      </div>
    );
  }

  const level = getEffectiveCrowdLevel(mess);
  const waitMin = calculateWaitingTimeMinutes(
    mess.queueCount,
    mess.servingCounters,
    mess.servingRatePerCounter
  );
  const previewLevel = classifyCrowdLevel(queueCount, capacity, {
    lowMax,
    moderateMax: modMax,
    highMax,
    veryHighMax: 100,
  });
  const previewWait = calculateWaitingTimeMinutes(queueCount, servingCounters, servingRate);
  const wasteMetrics = calculateFoodWasteMetrics(wasteRecords);

  const wasteChartData = [...wasteRecords]
    .slice(0, 9)
    .reverse()
    .map((w) => ({
      label: `${w.date.slice(5)} ${w.meal[0]}`,
      served: w.servedKg,
      leftover: w.leftoverKg,
    }));

  const handleCrowdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      updateMessCrowd(session, mess.id, {
        queueCount,
        servingCounters,
        servingRatePerCounter: servingRate,
        capacity,
        currentMeal,
        foodAvailability: foodAvail,
        crowdOverride: crowdOverride === 'AUTO' ? null : crowdOverride,
        thresholds: { lowMax, moderateMax: modMax, highMax, veryHighMax: 100 },
      });
      setBanner({ type: 'ok', msg: `Updated crowd and waiting-time status for ${mess.name}.` });
      notifyDataChanged();
    } catch (err) {
      setBanner({ type: 'err', msg: err instanceof Error ? err.message : 'Update failed.' });
    }
  };

  const handleAddMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      upsertMenuItem(session, mess.id, {
        meal: newItemMeal,
        name: newItemName,
        description: newItemDesc,
        category: newItemCat,
        isVeg: newItemVeg,
        available: true,
      });
      setNewItemName('');
      setNewItemDesc('');
      setBanner({ type: 'ok', msg: `Added menu item to ${mess.name} (${newItemMeal}).` });
      notifyDataChanged();
    } catch (err) {
      setBanner({ type: 'err', msg: err instanceof Error ? err.message : 'Failed to add item.' });
    }
  };

  const handleToggleItem = (item: (typeof menu)[number]) => {
    try {
      upsertMenuItem(session, mess.id, { ...item, available: !item.available });
      notifyDataChanged();
    } catch (err) {
      setBanner({ type: 'err', msg: err instanceof Error ? err.message : 'Update failed.' });
    }
  };

  const handleDeleteItem = (itemId: string) => {
    try {
      deleteMenuItem(session, mess.id, itemId);
      setBanner({ type: 'ok', msg: 'Menu item removed.' });
      notifyDataChanged();
    } catch (err) {
      setBanner({ type: 'err', msg: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  const handleSlotCapChange = (slotId: string, newCap: number) => {
    try {
      updateMealSlotCapacity(session, mess.id, slotId, newCap);
      setBanner({ type: 'ok', msg: 'Meal-slot capacity updated.' });
      notifyDataChanged();
    } catch (err) {
      setBanner({ type: 'err', msg: err instanceof Error ? err.message : 'Slot update failed.' });
    }
  };

  const handleWasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      addFoodWasteRecord(session, mess.id, {
        date: wasteDate,
        meal: wasteMeal,
        preparedKg: Number(preparedKg),
        servedKg: Number(servedKg),
        leftoverKg: Number(leftoverKg),
        studentsServed: Number(studentsServed),
        adjustmentNote: adjustmentNote || undefined,
      });
      setAdjustmentNote('');
      setBanner({ type: 'ok', msg: `Recorded ${wasteMeal} food-waste entry for ${mess.name}.` });
      notifyDataChanged();
    } catch (err) {
      setBanner({ type: 'err', msg: err instanceof Error ? err.message : 'Invalid waste entry.' });
    }
  };

  const tabs: { id: ManagerTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'crowd', label: 'Crowd & Wait Time' },
    { id: 'menu', label: 'Menu & Availability' },
    { id: 'slots', label: 'Meal Slots & Bookings' },
    { id: 'waste', label: 'Food Waste Analytics' },
    { id: 'feedback', label: 'Student Feedback' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-xs font-bold text-[#14532D]">
            Assigned Mess: {mess.id} • Manager: {session?.identifier}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            {mess.name} — Manager Console
          </h1>
          <p className="text-xs text-slate-500">
            Strict mess isolation active: you can only view and modify {mess.name}.
          </p>
        </div>
        <CrowdBadge level={level} size="md" />
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === t.id
                ? 'bg-[#15803D] text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {banner && (
        <div
          className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-sm font-medium ${
            banner.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {banner.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600" />
          )}
          {banner.msg}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Current Queue</span>
                <Users className="h-4 w-4 text-[#15803D]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#0F172A]">
                {mess.queueCount} students
              </p>
              <p className="text-xs text-slate-500">
                {calculateUtilizationPct(mess.queueCount, mess.capacity)}% of {mess.capacity} seats
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Est. Wait Time</span>
                <Clock className="h-4 w-4 text-[#15803D]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#15803D]">~{waitMin} min</p>
              <p className="text-xs text-slate-500">{mess.servingCounters} counters active</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Confirmed Bookings</span>
                <CalendarCheck className="h-4 w-4 text-[#15803D]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#0F172A]">
                {bookings.filter((b) => b.status === 'Confirmed').length}
              </p>
              <p className="text-xs text-slate-500">For {mess.name}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>7-Day Waste Rate</span>
                <Leaf className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#0F172A]">
                {wasteMetrics.wastePct}%
              </p>
              <p className="text-xs text-slate-500">{wasteMetrics.leftoverKg} kg leftover</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#0F172A]">Recent Mess Activity</h2>
            <div className="mt-3 space-y-2">
              {logs.length === 0 ? (
                <p className="text-xs text-slate-500">No recent updates logged yet.</p>
              ) : (
                logs.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium text-slate-700">{l.details}</span>
                    <span className="shrink-0 text-slate-400">
                      {formatRelativeTime(l.timestamp)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CROWD & WAITING TIME */}
      {activeTab === 'crowd' && (
        <form
          onSubmit={handleCrowdSubmit}
          className="mt-6 grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-12"
        >
          <div className="space-y-4 lg:col-span-7">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0F172A]">
              <Settings2 className="h-5 w-5 text-[#15803D]" />
              Update Crowd &amp; Serving Parameters
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Current Queue Count (students)
                </label>
                <input
                  type="number"
                  min={0}
                  value={queueCount}
                  onChange={(e) => setQueueCount(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Mess Capacity</label>
                <input
                  type="number"
                  min={10}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Active Serving Counters
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={servingCounters}
                  onChange={(e) => setServingCounters(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Serving Rate / Counter (students/min)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  value={servingRate}
                  onChange={(e) => setServingRate(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Current Meal</label>
                <select
                  value={currentMeal}
                  onChange={(e) => setCurrentMeal(e.target.value as MealPeriod)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Food Availability</label>
                <select
                  value={foodAvail}
                  onChange={(e) => setFoodAvail(e.target.value as FoodAvailabilityStatus)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Plentiful">Plentiful</option>
                  <option value="Available">Available</option>
                  <option value="Limited">Limited</option>
                  <option value="Running Low">Running Low</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-700">
                Configurable Crowd Thresholds (% of capacity) &amp; Manual Override
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] text-slate-500">Low Max %</label>
                  <input
                    type="number"
                    value={lowMax}
                    onChange={(e) => setLowMax(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Moderate Max %</label>
                  <input
                    type="number"
                    value={modMax}
                    onChange={(e) => setModMax(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">High Max %</label>
                  <input
                    type="number"
                    value={highMax}
                    onChange={(e) => setHighMax(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Override Status</label>
                  <select
                    value={crowdOverride}
                    onChange={(e) => setCrowdOverride(e.target.value as CrowdLevel | 'AUTO')}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  >
                    <option value="AUTO">Auto-Calculate</option>
                    <option value="Low">Low</option>
                    <option value="Moderate">Moderate</option>
                    <option value="High">High</option>
                    <option value="Very High">Very High</option>
                    <option value="Over Capacity">Over Capacity</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#15803D] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#14532D]"
            >
              Publish Crowd Update
            </button>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 lg:col-span-5">
            <h3 className="text-sm font-bold text-[#14532D]">Live Calculation Preview</h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Calculated Crowd Level:</span>
                <CrowdBadge level={crowdOverride === 'AUTO' ? previewLevel : crowdOverride} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Capacity Utilisation:</span>
                <strong>{calculateUtilizationPct(queueCount, capacity)}%</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Total Serving Rate:</span>
                <strong>{(servingCounters * servingRate).toFixed(1)} students/min</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Estimated Wait Time:</span>
                <strong className="text-[#15803D]">~{previewWait} minutes</strong>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: MENU & AVAILABILITY */}
      {activeTab === 'menu' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddMenuItem}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4"
          >
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <Plus className="h-4 w-4 text-[#15803D]" />
              Add Menu Item
            </h2>
            <select
              value={newItemMeal}
              onChange={(e) => setNewItemMeal(e.target.value as MealPeriod)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="Breakfast">Breakfast</option>
              <option value="Lunch">Lunch</option>
              <option value="Dinner">Dinner</option>
            </select>
            <input
              type="text"
              required
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="Food item name (e.g. Chole Bhature)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={newItemCat}
              onChange={(e) => setNewItemCat(e.target.value)}
              placeholder="Category (Main Course, Sides, Dessert)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              value={newItemDesc}
              onChange={(e) => setNewItemDesc(e.target.value)}
              placeholder="Short description..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={newItemVeg}
                onChange={(e) => setNewItemVeg(e.target.checked)}
              />
              Vegetarian Item
            </label>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#15803D] py-2.5 text-sm font-bold text-white hover:bg-[#14532D]"
            >
              Add to {mess.id} Menu
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <Utensils className="h-4 w-4 text-[#15803D]" />
              Current Menu Items ({menu.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {menu.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                        {item.meal}
                      </span>
                      <span className="text-sm font-bold text-[#0F172A]">{item.name}</span>
                      <span className="text-[11px] text-slate-500">
                        ({item.isVeg ? 'Veg' : 'Non-Veg'})
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleItem(item)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        item.available
                          ? 'bg-[#DCFCE7] text-[#14532D]'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {item.available ? 'Available' : 'Unavailable'}
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MEAL SLOTS & BOOKINGS */}
      {activeTab === 'slots' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="text-base font-extrabold text-[#0F172A]">Configure Meal Slots</h2>
            <div className="mt-4 space-y-2.5">
              {slots.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      {s.meal} — {s.timeLabel}
                    </p>
                    <p className="text-xs text-slate-500">
                      Booked: {s.bookedCount} / {s.maxCapacity}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSlotCapChange(s.id, s.maxCapacity + 10)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
                    >
                      +10 Cap
                    </button>
                    <button
                      onClick={() => handleSlotCapChange(s.id, Math.max(s.bookedCount, s.maxCapacity - 10))}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
                    >
                      -10 Cap
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <h2 className="text-base font-extrabold text-[#0F172A]">
              Recent Bookings ({bookings.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {bookings.length === 0 ? (
                <p className="text-xs text-slate-500">No student bookings for this mess yet.</p>
              ) : (
                bookings.slice(0, 10).map((b) => (
                  <div key={b.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex justify-between font-bold text-[#0F172A]">
                      <span>
                        {b.userName} ({b.userIdentifier})
                      </span>
                      <span className="text-[#15803D]">{b.status}</span>
                    </div>
                    <p className="mt-0.5 text-slate-600">
                      {b.meal} • {b.date} • {b.timeLabel}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FOOD WASTE */}
      {activeTab === 'waste' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleWasteSubmit}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <h2 className="text-base font-extrabold text-[#0F172A]">Log Meal Food Waste</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600">Date</label>
                <input
                  type="date"
                  value={wasteDate}
                  onChange={(e) => setWasteDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Meal</label>
                <select
                  value={wasteMeal}
                  onChange={(e) => setWasteMeal(e.target.value as MealPeriod)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Food Prepared (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={preparedKg}
                  onChange={(e) => setPreparedKg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Food Served (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={servedKg}
                  onChange={(e) => setServedKg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Food Leftover (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={leftoverKg}
                  onChange={(e) => setLeftoverKg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Students Served
                </label>
                <input
                  type="number"
                  min={0}
                  value={studentsServed}
                  onChange={(e) => setStudentsServed(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <input
              type="text"
              value={adjustmentNote}
              onChange={(e) => setAdjustmentNote(e.target.value)}
              placeholder="Optional adjustment note (required if served+leftover > prepared)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#15803D] py-2.5 text-sm font-bold text-white hover:bg-[#14532D]"
            >
              Save Waste Record
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <BarChart3 className="h-4 w-4 text-[#15803D]" />
              Served vs Leftover Trend (kg)
            </h2>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={wasteChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="served" name="Served (kg)" fill="#15803D" radius={[4, 4, 0, 0]} />
                  <Bar
                    dataKey="leftover"
                    name="Leftover (kg)"
                    fill="#F59E0B"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: FEEDBACK */}
      {activeTab === 'feedback' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
            <MessageSquare className="h-4 w-4 text-[#15803D]" />
            Feedback for {mess.name} ({feedbackList.length})
          </h2>
          <div className="mt-4 space-y-3">
            {feedbackList.map((fb) => (
              <div key={fb.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#0F172A]">
                    {fb.userName} • {fb.meal} • {fb.date}
                  </span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-bold text-amber-700">
                    {fb.rating} / 5 ★
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{fb.comment}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Quality: {fb.foodQuality} • Wait: {fb.waitingExperience}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

import type {
  CrowdHistoryPoint,
  CrowdLevel,
  CrowdPrediction,
  CrowdThresholds,
  FoodWasteRecord,
  MealPeriod,
  MealSlot,
  MessLocation,
} from '../types';

export const DEFAULT_THRESHOLDS: CrowdThresholds = {
  lowMax: 25,
  moderateMax: 50,
  highMax: 75,
  veryHighMax: 100,
};

/**
 * Deterministic demo password hash for prototype localStorage auth.
 * Note: Not for production use; production should use Supabase Auth / bcrypt / Argon2.
 */
export function hashDemoPassword(password: string): string {
  let hash = 5381;
  const salted = `lpu_mess_proto::${password}`;
  for (let i = 0; i < salted.length; i++) {
    hash = ((hash << 5) + hash + salted.charCodeAt(i)) >>> 0;
  }
  return `demo_h_${hash.toString(16)}`;
}

export function calculateUtilizationPct(queueCount: number, capacity: number): number {
  if (capacity <= 0) return 0;
  return Math.max(0, Math.round((queueCount / capacity) * 100));
}

export function classifyCrowdLevel(
  queueCount: number,
  capacity: number,
  thresholds: CrowdThresholds = DEFAULT_THRESHOLDS
): CrowdLevel {
  const pct = calculateUtilizationPct(queueCount, capacity);
  if (pct <= thresholds.lowMax) return 'Low';
  if (pct <= thresholds.moderateMax) return 'Moderate';
  if (pct <= thresholds.highMax) return 'High';
  if (pct <= thresholds.veryHighMax) return 'Very High';
  return 'Over Capacity';
}

export function getEffectiveCrowdLevel(mess: MessLocation): CrowdLevel {
  return mess.crowdOverride ?? mess.crowdLevel;
}

/**
 * Estimated waiting time in minutes:
 * Total serving rate = servingCounters * servingRatePerCounter
 * Estimated wait = queueCount / totalServingRate
 * Clamped to non-negative, rounded to 1 decimal or nearest integer for display.
 */
export function calculateWaitingTimeMinutes(
  queueCount: number,
  servingCounters: number,
  servingRatePerCounter: number
): number {
  const safeQueue = Math.max(0, queueCount);
  const safeCounters = Math.max(1, servingCounters);
  const safeRate = Math.max(0.5, servingRatePerCounter);
  const totalRate = safeCounters * safeRate;
  const wait = safeQueue / totalRate;
  return Math.max(0, Math.round(wait));
}

export function getCrowdBadgeStyles(level: CrowdLevel): {
  bg: string;
  text: string;
  border: string;
  dot: string;
  bar: string;
} {
  switch (level) {
    case 'Low':
      return {
        bg: 'bg-emerald-50',
        text: 'text-emerald-800',
        border: 'border-emerald-200',
        dot: 'bg-emerald-500',
        bar: 'bg-emerald-500',
      };
    case 'Moderate':
      return {
        bg: 'bg-amber-50',
        text: 'text-amber-800',
        border: 'border-amber-200',
        dot: 'bg-amber-500',
        bar: 'bg-amber-500',
      };
    case 'High':
      return {
        bg: 'bg-orange-50',
        text: 'text-orange-800',
        border: 'border-orange-200',
        dot: 'bg-orange-500',
        bar: 'bg-orange-500',
      };
    case 'Very High':
      return {
        bg: 'bg-red-50',
        text: 'text-red-800',
        border: 'border-red-200',
        dot: 'bg-red-500',
        bar: 'bg-red-500',
      };
    case 'Over Capacity':
      return {
        bg: 'bg-rose-100',
        text: 'text-rose-900',
        border: 'border-rose-300',
        dot: 'bg-rose-600',
        bar: 'bg-rose-600',
      };
  }
}

export function calculateFoodWasteMetrics(records: FoodWasteRecord[]) {
  const totals = records.reduce(
    (acc, r) => {
      acc.preparedKg += r.preparedKg;
      acc.servedKg += r.servedKg;
      acc.leftoverKg += r.leftoverKg;
      acc.studentsServed += r.studentsServed;
      return acc;
    },
    { preparedKg: 0, servedKg: 0, leftoverKg: 0, studentsServed: 0 }
  );

  const wastePct =
    totals.preparedKg > 0 ? Number(((totals.leftoverKg / totals.preparedKg) * 100).toFixed(1)) : 0;
  const utilizationPct =
    totals.preparedKg > 0 ? Number(((totals.servedKg / totals.preparedKg) * 100).toFixed(1)) : 0;

  return {
    ...totals,
    preparedKg: Number(totals.preparedKg.toFixed(1)),
    servedKg: Number(totals.servedKg.toFixed(1)),
    leftoverKg: Number(totals.leftoverKg.toFixed(1)),
    wastePct,
    utilizationPct,
  };
}

/**
 * Transparent rule-based crowd prediction using:
 * - Historical crowd records for this mess & meal
 * - Current queue momentum
 * - Meal-slot booking load
 * - Mess capacity & serving rate
 */
export function predictMealCrowd(
  mess: MessLocation,
  meal: MealPeriod,
  history: CrowdHistoryPoint[],
  slots: MealSlot[]
): CrowdPrediction {
  const mealHistory = history.filter((h) => h.messId === mess.id && h.meal === meal);
  const mealSlots = slots.filter((s) => s.messId === mess.id && s.meal === meal);

  const avgHistUtil =
    mealHistory.length > 0
      ? mealHistory.reduce((sum, h) => sum + h.utilizationPct, 0) / mealHistory.length
      : 45;

  const totalSlotCap = mealSlots.reduce((sum, s) => sum + s.maxCapacity, 0);
  const totalSlotBooked = mealSlots.reduce((sum, s) => sum + s.bookedCount, 0);
  const bookingLoadPct = totalSlotCap > 0 ? (totalSlotBooked / totalSlotCap) * 100 : 35;

  const currentUtil = calculateUtilizationPct(mess.queueCount, mess.capacity);
  const currentWeight = mess.currentMeal === meal ? 0.35 : 0.15;
  const histWeight = 0.45;
  const bookingWeight = mess.currentMeal === meal ? 0.2 : 0.4;

  const predictedUtil = Math.round(
    avgHistUtil * histWeight + bookingLoadPct * bookingWeight + currentUtil * currentWeight
  );
  const predictedQueue = Math.round((predictedUtil / 100) * mess.capacity);
  const predictedLevel = classifyCrowdLevel(predictedQueue, mess.capacity, mess.thresholds);
  const predictedWaitMinutes = calculateWaitingTimeMinutes(
    predictedQueue,
    mess.servingCounters,
    mess.servingRatePerCounter
  );

  // Recommend the least-booked slot for this meal
  const sortedSlots = [...mealSlots].sort(
    (a, b) => a.bookedCount / Math.max(1, a.maxCapacity) - b.bookedCount / Math.max(1, b.maxCapacity)
  );
  const recommendedSlot = sortedSlots[0]?.timeLabel ?? 'Early slot (first 30 mins)';

  return {
    meal,
    predictedLevel,
    predictedWaitMinutes,
    predictedUtilizationPct: Math.min(130, Math.max(5, predictedUtil)),
    recommendedSlot,
    reason: `Rule-based estimate combining ${Math.round(avgHistUtil)}% historical ${meal.toLowerCase()} average and ${Math.round(bookingLoadPct)}% slot booking load.`,
  };
}

export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDateString(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

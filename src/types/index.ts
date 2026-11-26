export type UserRole = 'student' | 'staff' | 'manager' | 'admin';

export type MessType = 'hostel' | 'central';

export type CrowdLevel = 'Low' | 'Moderate' | 'High' | 'Very High' | 'Over Capacity';

export type MealPeriod = 'Breakfast' | 'Lunch' | 'Dinner';

export type FoodAvailabilityStatus = 'Plentiful' | 'Available' | 'Limited' | 'Running Low';

export interface CrowdThresholds {
  lowMax: number;       // default 25
  moderateMax: number;  // default 50
  highMax: number;      // default 75
  veryHighMax: number;  // default 100
}

export interface UserAccount {
  id: string;
  role: UserRole;
  identifier: string; // Reg No (e.g. 12511838), Staff ID (STF-101), Manager ID (MGR-BH1), Admin ID (ADMIN-01)
  fullName: string;
  passwordHash: string; // Demo salted hash for localStorage prototype
  hostel?: string;
  email?: string;
  assignedMessId?: string; // Mandatory for role === 'manager'
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  role: UserRole;
  identifier: string;
  fullName: string;
  assignedMessId?: string;
  hostel?: string;
  token: string;
  issuedAt: string;
}

export interface MealTiming {
  meal: MealPeriod;
  start: string; // e.g. "07:30 AM"
  end: string;   // e.g. "09:30 AM"
}

export interface MessLocation {
  id: string; // BH1..BH13, CENTRAL1, CENTRAL2
  name: string;
  type: MessType;
  locationLabel: string;
  managerId: string;
  managerName: string;
  capacity: number;
  queueCount: number;
  servingCounters: number;
  servingRatePerCounter: number; // students per minute per counter
  crowdLevel: CrowdLevel;
  crowdOverride: CrowdLevel | null;
  thresholds: CrowdThresholds;
  currentMeal: MealPeriod;
  foodAvailability: FoodAvailabilityStatus;
  mealTimings: MealTiming[];
  lastUpdatedAt: string;
  lastUpdatedBy: string;
}

export interface CrowdHistoryPoint {
  id: string;
  messId: string;
  dayOfWeek: string; // Mon, Tue, ...
  meal: MealPeriod;
  hourLabel: string; // e.g. "12:30 PM"
  queueCount: number;
  utilizationPct: number;
  waitMinutes: number;
}

export interface MenuItem {
  id: string;
  messId: string;
  meal: MealPeriod;
  name: string;
  description: string;
  category: string; // Main Course, Breads, Rice, Sides, Dessert, Beverage
  isVeg: boolean;
  available: boolean;
  imageUrl?: string;
  updatedAt: string;
}

export interface MealSlot {
  id: string;
  messId: string;
  meal: MealPeriod;
  timeLabel: string; // e.g. "12:00 PM – 12:30 PM"
  maxCapacity: number;
  bookedCount: number;
}

export interface MealBooking {
  id: string; // e.g. BK-10023
  messId: string;
  messName: string;
  slotId: string;
  timeLabel: string;
  meal: MealPeriod;
  date: string; // YYYY-MM-DD
  userId: string;
  userIdentifier: string;
  userName: string;
  status: 'Confirmed' | 'Cancelled';
  createdAt: string;
}

export interface FoodWasteRecord {
  id: string;
  messId: string;
  date: string; // YYYY-MM-DD
  meal: MealPeriod;
  preparedKg: number;
  servedKg: number;
  leftoverKg: number;
  studentsServed: number;
  adjustmentNote?: string;
  recordedBy: string;
  createdAt: string;
}

export interface FeedbackEntry {
  id: string;
  messId: string;
  meal: MealPeriod;
  date: string; // YYYY-MM-DD
  userId: string;
  userIdentifier: string;
  userName: string;
  rating: number; // 1 to 5
  foodQuality: 'Excellent' | 'Good' | 'Average' | 'Needs Improvement';
  waitingExperience: 'Fast' | 'Reasonable' | 'Slow' | 'Very Slow';
  comment: string;
  duplicateReason?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  messId?: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface CrowdPrediction {
  meal: MealPeriod;
  predictedLevel: CrowdLevel;
  predictedWaitMinutes: number;
  predictedUtilizationPct: number;
  recommendedSlot: string;
  reason: string;
}

export interface DatabaseState {
  version: number;
  users: UserAccount[];
  messes: MessLocation[];
  crowdHistory: CrowdHistoryPoint[];
  menuItems: MenuItem[];
  mealSlots: MealSlot[];
  bookings: MealBooking[];
  foodWaste: FoodWasteRecord[];
  feedback: FeedbackEntry[];
  activityLogs: ActivityLog[];
}

import { createInitialSeedData } from '../data/seedData';
import type {
  ActivityLog,
  AuthSession,
  CrowdLevel,
  CrowdThresholds,
  DatabaseState,
  FeedbackEntry,
  FoodAvailabilityStatus,
  FoodWasteRecord,
  MealBooking,
  MealPeriod,
  MealSlot,
  MenuItem,
  MessLocation,
  UserAccount,
} from '../types';
import {
  classifyCrowdLevel,
  getTodayDateString,
  hashDemoPassword,
} from '../utils/calculations';

const DB_STORAGE_KEY = 'lpu_mess_connect_db_v1';
const SESSION_STORAGE_KEY = 'lpu_mess_connect_session_v1';

// In-memory fallback for environments without window.localStorage (e.g., unit test runner)
let memoryDbFallback: DatabaseState | null = null;
let memorySessionFallback: AuthSession | null = null;

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadDatabase(): DatabaseState {
  if (!hasLocalStorage()) {
    if (!memoryDbFallback) {
      memoryDbFallback = createInitialSeedData();
    }
    return memoryDbFallback;
  }

  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedData();
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as DatabaseState;
    if (!parsed || !Array.isArray(parsed.messes) || parsed.messes.length !== 15) {
      const seed = createInitialSeedData();
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    const seed = createInitialSeedData();
    if (hasLocalStorage()) {
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
    }
    return seed;
  }
}

export function saveDatabase(db: DatabaseState): void {
  if (!hasLocalStorage()) {
    memoryDbFallback = db;
    return;
  }
  window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}

function appendLog(
  db: DatabaseState,
  actor: Pick<UserAccount, 'id' | 'fullName' | 'role'>,
  action: string,
  details: string,
  messId?: string
): void {
  const entry: ActivityLog = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    messId,
    action,
    details,
    timestamp: new Date().toISOString(),
  };
  db.activityLogs = [entry, ...db.activityLogs].slice(0, 150);
}

/**
 * Verifies session against persisted user record to prevent role/mess tampering via localStorage.
 */
function verifyAuthorizedActor(
  db: DatabaseState,
  session: AuthSession | null,
  allowedRoles: UserAccount['role'][],
  targetMessId?: string
): UserAccount {
  if (!session) {
    throw new Error('Authentication required. Please log in.');
  }
  const user = db.users.find((u) => u.id === session.userId && u.identifier === session.identifier);
  if (!user) {
    throw new Error('Invalid or expired session. Please log in again.');
  }
  if (!allowedRoles.includes(user.role)) {
    throw new Error('Permission denied: your role cannot perform this action.');
  }
  if (user.role === 'manager' && targetMessId && user.assignedMessId !== targetMessId) {
    throw new Error(
      `Access denied: Manager ${user.identifier} is only authorized for ${user.assignedMessId}, not ${targetMessId}.`
    );
  }
  return user;
}

// ============================================================================
// AUTHENTICATION
// ============================================================================

export function getStoredSession(): AuthSession | null {
  if (!hasLocalStorage()) {
    return memorySessionFallback;
  }
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as AuthSession;
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === session.userId && u.identifier === session.identifier);
    if (!user) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    // Always sync role & assignedMessId from authoritative DB record
    return {
      ...session,
      role: user.role,
      assignedMessId: user.assignedMessId,
      fullName: user.fullName,
      hostel: user.hostel,
    };
  } catch {
    return null;
  }
}

function persistSession(session: AuthSession | null): void {
  if (!hasLocalStorage()) {
    memorySessionFallback = session;
    return;
  }
  if (!session) {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } else {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }
}

export function logoutUser(): void {
  persistSession(null);
}

export function registerStudent(input: {
  registrationNumber: string;
  fullName: string;
  password: string;
  confirmPassword: string;
  hostel: string;
  email?: string;
}): AuthSession {
  const reg = input.registrationNumber.trim().toUpperCase();
  const fullName = input.fullName.trim();

  if (!/^[A-Z0-9]{6,12}$/.test(reg)) {
    throw new Error('Registration number must be 6–12 alphanumeric characters (e.g., 12511838).');
  }
  if (fullName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (input.password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }
  if (input.password !== input.confirmPassword) {
    throw new Error('Passwords do not match.');
  }
  if (!input.hostel) {
    throw new Error('Please select your hostel.');
  }

  const db = loadDatabase();
  if (db.users.some((u) => u.identifier.toUpperCase() === reg)) {
    throw new Error(`An account with registration number ${reg} already exists.`);
  }

  const newUser: UserAccount = {
    id: `usr-stu-${Date.now()}`,
    role: 'student',
    identifier: reg,
    fullName,
    passwordHash: hashDemoPassword(input.password),
    hostel: input.hostel,
    email: input.email?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  appendLog(db, newUser, 'STUDENT_REGISTERED', `Student ${reg} (${fullName}) registered.`);
  saveDatabase(db);

  const session: AuthSession = {
    userId: newUser.id,
    role: 'student',
    identifier: newUser.identifier,
    fullName: newUser.fullName,
    hostel: newUser.hostel,
    token: `demo-tok-${Date.now()}`,
    issuedAt: new Date().toISOString(),
  };
  persistSession(session);
  return session;
}

export function registerStaff(input: {
  staffId: string;
  fullName: string;
  password: string;
  confirmPassword: string;
}): AuthSession {
  const staffId = input.staffId.trim().toUpperCase();
  const fullName = input.fullName.trim();

  if (!/^[A-Z0-9-]{4,16}$/.test(staffId)) {
    throw new Error('Staff ID must be 4–16 characters (letters, numbers, or hyphens, e.g., STF-101).');
  }
  if (fullName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (input.password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }
  if (input.password !== input.confirmPassword) {
    throw new Error('Passwords do not match.');
  }

  const db = loadDatabase();
  if (db.users.some((u) => u.identifier.toUpperCase() === staffId)) {
    throw new Error(`An account with Staff ID ${staffId} already exists.`);
  }

  const newUser: UserAccount = {
    id: `usr-stf-${Date.now()}`,
    role: 'staff',
    identifier: staffId,
    fullName,
    passwordHash: hashDemoPassword(input.password),
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  appendLog(db, newUser, 'STAFF_REGISTERED', `Staff ${staffId} (${fullName}) registered.`);
  saveDatabase(db);

  const session: AuthSession = {
    userId: newUser.id,
    role: 'staff',
    identifier: newUser.identifier,
    fullName: newUser.fullName,
    token: `demo-tok-${Date.now()}`,
    issuedAt: new Date().toISOString(),
  };
  persistSession(session);
  return session;
}

export function loginUser(input: {
  role: UserAccount['role'];
  identifier: string;
  password: string;
  messId?: string;
}): AuthSession {
  const identifier = input.identifier.trim().toUpperCase();
  if (!identifier || !input.password) {
    throw new Error('Please enter your ID and password.');
  }

  const db = loadDatabase();
  const user = db.users.find(
    (u) => u.role === input.role && u.identifier.toUpperCase() === identifier
  );

  if (!user || user.passwordHash !== hashDemoPassword(input.password)) {
    throw new Error('Invalid credentials. Please check your ID and password.');
  }

  if (user.role === 'manager') {
    const requestedMess = (input.messId || '').trim().toUpperCase();
    if (!requestedMess) {
      throw new Error('Please select your assigned mess ID.');
    }
    if (user.assignedMessId !== requestedMess) {
      throw new Error(
        `Manager ${user.identifier} is assigned to ${user.assignedMessId}, not ${requestedMess}.`
      );
    }
  }

  const session: AuthSession = {
    userId: user.id,
    role: user.role,
    identifier: user.identifier,
    fullName: user.fullName,
    assignedMessId: user.assignedMessId,
    hostel: user.hostel,
    token: `demo-tok-${Date.now()}`,
    issuedAt: new Date().toISOString(),
  };
  persistSession(session);
  return session;
}

// ============================================================================
// MESS & CROWD QUERIES / UPDATES
// ============================================================================

export function getAllMesses(): MessLocation[] {
  return loadDatabase().messes;
}

export function getMessById(messId: string): MessLocation | undefined {
  return loadDatabase().messes.find((m) => m.id === messId);
}

export function updateMessCrowd(
  session: AuthSession | null,
  messId: string,
  updates: {
    queueCount: number;
    servingCounters: number;
    servingRatePerCounter: number;
    capacity: number;
    currentMeal: MealPeriod;
    foodAvailability: FoodAvailabilityStatus;
    crowdOverride: CrowdLevel | null;
    thresholds?: CrowdThresholds;
  }
): MessLocation {
  const db = loadDatabase();
  const actor = verifyAuthorizedActor(db, session, ['manager', 'admin'], messId);

  const idx = db.messes.findIndex((m) => m.id === messId);
  if (idx === -1) throw new Error(`Mess ${messId} not found.`);

  if (updates.queueCount < 0) throw new Error('Queue count cannot be negative.');
  if (updates.servingCounters < 1) throw new Error('Serving counters must be at least 1.');
  if (updates.servingRatePerCounter <= 0) throw new Error('Serving rate must be greater than 0.');
  if (updates.capacity < 10) throw new Error('Capacity must be at least 10.');

  const current = db.messes[idx];
  const nextThresholds = updates.thresholds ?? current.thresholds;
  const computedLevel = classifyCrowdLevel(updates.queueCount, updates.capacity, nextThresholds);

  const updated: MessLocation = {
    ...current,
    queueCount: Math.round(updates.queueCount),
    servingCounters: Math.round(updates.servingCounters),
    servingRatePerCounter: Number(updates.servingRatePerCounter.toFixed(1)),
    capacity: Math.round(updates.capacity),
    currentMeal: updates.currentMeal,
    foodAvailability: updates.foodAvailability,
    thresholds: nextThresholds,
    crowdLevel: computedLevel,
    crowdOverride: updates.crowdOverride,
    lastUpdatedAt: new Date().toISOString(),
    lastUpdatedBy: actor.fullName,
  };

  db.messes[idx] = updated;
  appendLog(
    db,
    actor,
    'CROWD_UPDATE',
    `Updated ${updated.name}: queue=${updated.queueCount}, counters=${updated.servingCounters}, status=${updated.crowdOverride ?? updated.crowdLevel}.`,
    messId
  );
  saveDatabase(db);
  return updated;
}

// ============================================================================
// MENU MANAGEMENT
// ============================================================================

export function getMenuForMess(messId: string): MenuItem[] {
  return loadDatabase().menuItems.filter((item) => item.messId === messId);
}

export function upsertMenuItem(
  session: AuthSession | null,
  messId: string,
  item: Omit<MenuItem, 'id' | 'messId' | 'updatedAt'> & { id?: string }
): MenuItem {
  const db = loadDatabase();
  const actor = verifyAuthorizedActor(db, session, ['manager', 'admin'], messId);

  if (!item.name.trim()) throw new Error('Food item name is required.');

  const now = new Date().toISOString();
  if (item.id) {
    const idx = db.menuItems.findIndex((m) => m.id === item.id && m.messId === messId);
    if (idx === -1) throw new Error('Menu item not found for this mess.');
    const updated: MenuItem = {
      ...db.menuItems[idx],
      ...item,
      id: item.id,
      messId,
      name: item.name.trim(),
      description: item.description.trim(),
      updatedAt: now,
    };
    db.menuItems[idx] = updated;
    appendLog(db, actor, 'MENU_UPDATED', `Updated "${updated.name}" in ${messId} (${updated.meal}).`, messId);
    saveDatabase(db);
    return updated;
  }

  const created: MenuItem = {
    id: `menu-${messId}-${Date.now()}`,
    messId,
    meal: item.meal,
    name: item.name.trim(),
    description: item.description.trim(),
    category: item.category || 'Main Course',
    isVeg: item.isVeg,
    available: item.available,
    imageUrl: item.imageUrl,
    updatedAt: now,
  };
  db.menuItems.unshift(created);
  appendLog(db, actor, 'MENU_ADDED', `Added "${created.name}" to ${messId} (${created.meal}).`, messId);
  saveDatabase(db);
  return created;
}

export function deleteMenuItem(
  session: AuthSession | null,
  messId: string,
  itemId: string
): void {
  const db = loadDatabase();
  const actor = verifyAuthorizedActor(db, session, ['manager', 'admin'], messId);

  const existing = db.menuItems.find((m) => m.id === itemId && m.messId === messId);
  if (!existing) throw new Error('Menu item not found for this mess.');

  db.menuItems = db.menuItems.filter((m) => !(m.id === itemId && m.messId === messId));
  appendLog(db, actor, 'MENU_REMOVED', `Removed "${existing.name}" from ${messId}.`, messId);
  saveDatabase(db);
}

// ============================================================================
// MEAL SLOTS & BOOKINGS
// ============================================================================

export function getMealSlotsForMess(messId: string): MealSlot[] {
  return loadDatabase().mealSlots.filter((s) => s.messId === messId);
}

export function updateMealSlotCapacity(
  session: AuthSession | null,
  messId: string,
  slotId: string,
  maxCapacity: number
): MealSlot {
  const db = loadDatabase();
  const actor = verifyAuthorizedActor(db, session, ['manager', 'admin'], messId);

  const idx = db.mealSlots.findIndex((s) => s.id === slotId && s.messId === messId);
  if (idx === -1) throw new Error('Meal slot not found for this mess.');
  if (maxCapacity < db.mealSlots[idx].bookedCount) {
    throw new Error(
      `Capacity cannot be less than current booked count (${db.mealSlots[idx].bookedCount}).`
    );
  }
  db.mealSlots[idx] = { ...db.mealSlots[idx], maxCapacity: Math.round(maxCapacity) };
  appendLog(
    db,
    actor,
    'SLOT_UPDATED',
    `Updated ${messId} ${db.mealSlots[idx].meal} slot (${db.mealSlots[idx].timeLabel}) capacity to ${maxCapacity}.`,
    messId
  );
  saveDatabase(db);
  return db.mealSlots[idx];
}

export function getBookingsForUser(userId: string): MealBooking[] {
  return loadDatabase().bookings.filter((b) => b.userId === userId);
}

export function getBookingsForMess(messId: string): MealBooking[] {
  return loadDatabase().bookings.filter((b) => b.messId === messId);
}

export function getAllBookings(): MealBooking[] {
  return loadDatabase().bookings;
}

export function bookMealSlot(
  session: AuthSession | null,
  input: { messId: string; slotId: string; date: string }
): MealBooking {
  const db = loadDatabase();
  const actor = verifyAuthorizedActor(db, session, ['student', 'staff', 'manager', 'admin']);

  const today = getTodayDateString();
  if (!input.date || input.date < today) {
    throw new Error('Cannot book a meal slot for a past date.');
  }

  const mess = db.messes.find((m) => m.id === input.messId);
  if (!mess) throw new Error('Mess not found.');

  const slotIdx = db.mealSlots.findIndex((s) => s.id === input.slotId && s.messId === input.messId);
  if (slotIdx === -1) throw new Error('Selected meal slot not found.');
  const slot = db.mealSlots[slotIdx];

  if (slot.bookedCount >= slot.maxCapacity) {
    throw new Error('This meal slot is already full. Please choose another time slot.');
  }

  const duplicate = db.bookings.find(
    (b) =>
      b.userId === actor.id &&
      b.meal === slot.meal &&
      b.date === input.date &&
      b.status === 'Confirmed'
  );
  if (duplicate) {
    throw new Error(
      `You already have a confirmed ${slot.meal} booking on ${input.date} (${duplicate.messName}, ${duplicate.timeLabel}). Cancel it first to rebook.`
    );
  }

  const booking: MealBooking = {
    id: `BK-${Math.floor(10000 + Math.random() * 89999)}`,
    messId: mess.id,
    messName: mess.name,
    slotId: slot.id,
    timeLabel: slot.timeLabel,
    meal: slot.meal,
    date: input.date,
    userId: actor.id,
    userIdentifier: actor.identifier,
    userName: actor.fullName,
    status: 'Confirmed',
    createdAt: new Date().toISOString(),
  };

  db.mealSlots[slotIdx] = { ...slot, bookedCount: slot.bookedCount + 1 };
  db.bookings.unshift(booking);
  appendLog(
    db,
    actor,
    'MEAL_BOOKED',
    `${actor.identifier} booked ${slot.meal} (${slot.timeLabel}) at ${mess.name} for ${input.date}.`,
    mess.id
  );
  saveDatabase(db);
  return booking;
}

export function cancelMealBooking(session: AuthSession | null, bookingId: string): MealBooking {
  const db = loadDatabase();
  const actor = verifyAuthorizedActor(db, session, ['student', 'staff', 'manager', 'admin']);

  const idx = db.bookings.findIndex((b) => b.id === bookingId);
  if (idx === -1) throw new Error('Booking not found.');

  const booking = db.bookings[idx];
  const isOwner = booking.userId === actor.id;
  const isMessManager = actor.role === 'manager' && actor.assignedMessId === booking.messId;
  if (!isOwner && !isMessManager && actor.role !== 'admin') {
    throw new Error('Permission denied: you cannot cancel this booking.');
  }

  if (booking.status === 'Cancelled') {
    return booking;
  }

  db.bookings[idx] = { ...booking, status: 'Cancelled' };
  const slotIdx = db.mealSlots.findIndex((s) => s.id === booking.slotId);
  if (slotIdx !== -1 && db.mealSlots[slotIdx].bookedCount > 0) {
    db.mealSlots[slotIdx] = {
      ...db.mealSlots[slotIdx],
      bookedCount: db.mealSlots[slotIdx].bookedCount - 1,
    };
  }

  appendLog(
    db,
    actor,
    'BOOKING_CANCELLED',
    `Cancelled booking ${booking.id} (${booking.meal} at ${booking.messName}).`,
    booking.messId
  );
  saveDatabase(db);
  return db.bookings[idx];
}

// ============================================================================
// FOOD WASTE MANAGEMENT
// ============================================================================

export function getFoodWasteForMess(messId: string): FoodWasteRecord[] {
  return loadDatabase().foodWaste.filter((w) => w.messId === messId);
}

export function getAllFoodWaste(): FoodWasteRecord[] {
  return loadDatabase().foodWaste;
}

export function addFoodWasteRecord(
  session: AuthSession | null,
  messId: string,
  input: {
    date: string;
    meal: MealPeriod;
    preparedKg: number;
    servedKg: number;
    leftoverKg: number;
    studentsServed: number;
    adjustmentNote?: string;
  }
): FoodWasteRecord {
  const db = loadDatabase();
  const actor = verifyAuthorizedActor(db, session, ['manager', 'admin'], messId);

  if (
    input.preparedKg < 0 ||
    input.servedKg < 0 ||
    input.leftoverKg < 0 ||
    input.studentsServed < 0
  ) {
    throw new Error('Food quantities and student counts cannot be negative.');
  }
  if (input.preparedKg === 0) {
    throw new Error('Prepared food quantity must be greater than 0 kg.');
  }
  const totalOut = Number((input.servedKg + input.leftoverKg).toFixed(2));
  if (totalOut > input.preparedKg + 0.05 && !input.adjustmentNote?.trim()) {
    throw new Error(
      `Served (${input.servedKg} kg) + Leftover (${input.leftoverKg} kg) exceeds Prepared (${input.preparedKg} kg). Please add an adjustment note to explain the variance.`
    );
  }

  const record: FoodWasteRecord = {
    id: `waste-${messId}-${Date.now()}`,
    messId,
    date: input.date,
    meal: input.meal,
    preparedKg: Number(input.preparedKg.toFixed(1)),
    servedKg: Number(input.servedKg.toFixed(1)),
    leftoverKg: Number(input.leftoverKg.toFixed(1)),
    studentsServed: Math.round(input.studentsServed),
    adjustmentNote: input.adjustmentNote?.trim() || undefined,
    recordedBy: actor.fullName,
    createdAt: new Date().toISOString(),
  };

  db.foodWaste.unshift(record);
  appendLog(
    db,
    actor,
    'WASTE_RECORDED',
    `Logged ${input.meal} food waste for ${messId}: ${record.leftoverKg} kg leftover / ${record.preparedKg} kg prepared.`,
    messId
  );
  saveDatabase(db);
  return record;
}

// ============================================================================
// FEEDBACK SYSTEM
// ============================================================================

export function getFeedbackForMess(messId: string): FeedbackEntry[] {
  return loadDatabase().feedback.filter((f) => f.messId === messId);
}

export function getAllFeedback(): FeedbackEntry[] {
  return loadDatabase().feedback;
}

export function submitFeedback(
  session: AuthSession | null,
  input: {
    messId: string;
    meal: MealPeriod;
    rating: number;
    foodQuality: FeedbackEntry['foodQuality'];
    waitingExperience: FeedbackEntry['waitingExperience'];
    comment: string;
    duplicateReason?: string;
  }
): FeedbackEntry {
  const db = loadDatabase();
  const actor = verifyAuthorizedActor(db, session, ['student', 'staff', 'admin']);

  if (input.rating < 1 || input.rating > 5) {
    throw new Error('Rating must be between 1 and 5.');
  }
  const today = getTodayDateString();
  const existingToday = db.feedback.find(
    (f) =>
      f.userId === actor.id &&
      f.messId === input.messId &&
      f.meal === input.meal &&
      f.date === today
  );

  if (existingToday && !input.duplicateReason?.trim()) {
    throw new Error(
      `You already submitted feedback for ${input.messId} ${input.meal} today. Please provide a reason to submit an additional entry.`
    );
  }

  const entry: FeedbackEntry = {
    id: `fb-${Date.now()}`,
    messId: input.messId,
    meal: input.meal,
    date: today,
    userId: actor.id,
    userIdentifier: actor.identifier,
    userName: actor.fullName,
    rating: input.rating,
    foodQuality: input.foodQuality,
    waitingExperience: input.waitingExperience,
    comment: input.comment.trim(),
    duplicateReason: input.duplicateReason?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  db.feedback.unshift(entry);
  appendLog(
    db,
    actor,
    'FEEDBACK_SUBMITTED',
    `${actor.identifier} rated ${input.messId} (${input.meal}) ${input.rating}/5.`,
    input.messId
  );
  saveDatabase(db);
  return entry;
}

// ============================================================================
// ADMIN & HISTORY HELPERS
// ============================================================================

export function getCrowdHistoryForMess(messId: string) {
  return loadDatabase().crowdHistory.filter((h) => h.messId === messId);
}

export function getActivityLogs(): ActivityLog[] {
  return loadDatabase().activityLogs;
}

export function getManagerAccounts(): UserAccount[] {
  return loadDatabase().users.filter((u) => u.role === 'manager');
}

export function assignManagerToMess(
  session: AuthSession | null,
  managerUserId: string,
  newMessId: string,
  managerFullName?: string
): void {
  const db = loadDatabase();
  const actor = verifyAuthorizedActor(db, session, ['admin']);

  const mgrIdx = db.users.findIndex((u) => u.id === managerUserId && u.role === 'manager');
  if (mgrIdx === -1) throw new Error('Manager account not found.');

  const messIdx = db.messes.findIndex((m) => m.id === newMessId);
  if (messIdx === -1) throw new Error('Target mess not found.');

  const updatedName = managerFullName?.trim() || db.users[mgrIdx].fullName;
  db.users[mgrIdx] = {
    ...db.users[mgrIdx],
    assignedMessId: newMessId,
    fullName: updatedName,
  };
  db.messes[messIdx] = {
    ...db.messes[messIdx],
    managerId: db.users[mgrIdx].identifier,
    managerName: updatedName,
  };

  appendLog(
    db,
    actor,
    'MANAGER_ASSIGNED',
    `Assigned ${db.users[mgrIdx].identifier} (${updatedName}) to ${newMessId}.`,
    newMessId
  );
  saveDatabase(db);
}

export function resetDemoDatabase(session: AuthSession | null): DatabaseState {
  const db = loadDatabase();
  const actor = verifyAuthorizedActor(db, session, ['admin']);
  const fresh = createInitialSeedData();
  appendLog(fresh, actor, 'DEMO_RESET', 'Admin reset all demo data to initial academic prototype state.');
  saveDatabase(fresh);
  return fresh;
}

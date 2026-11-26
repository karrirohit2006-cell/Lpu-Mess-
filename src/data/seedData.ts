import type {
  ActivityLog,
  CrowdHistoryPoint,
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
  calculateWaitingTimeMinutes,
  classifyCrowdLevel,
  DEFAULT_THRESHOLDS,
  getOffsetDateString,
  getTodayDateString,
  hashDemoPassword,
} from '../utils/calculations';

// Deterministic PRNG so demo data is realistic, varied across all 15 messes, and stable across refreshes
function createSeededRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STANDARD_TIMINGS = [
  { meal: 'Breakfast' as MealPeriod, start: '07:30 AM', end: '09:30 AM' },
  { meal: 'Lunch' as MealPeriod, start: '12:00 PM', end: '02:00 PM' },
  { meal: 'Dinner' as MealPeriod, start: '07:30 PM', end: '09:30 PM' },
];

const SLOT_TEMPLATES: Record<MealPeriod, string[]> = {
  Breakfast: [
    '07:30 AM – 08:00 AM',
    '08:00 AM – 08:30 AM',
    '08:30 AM – 09:00 AM',
    '09:00 AM – 09:30 AM',
  ],
  Lunch: [
    '12:00 PM – 12:30 PM',
    '12:30 PM – 01:00 PM',
    '01:00 PM – 01:30 PM',
    '01:30 PM – 02:00 PM',
  ],
  Dinner: [
    '07:30 PM – 08:00 PM',
    '08:00 PM – 08:30 PM',
    '08:30 PM – 09:00 PM',
    '09:00 PM – 09:30 PM',
  ],
};

const MENU_POOL: Record<MealPeriod, Array<Omit<MenuItem, 'id' | 'messId' | 'available' | 'updatedAt'>>> = {
  Breakfast: [
    {
      meal: 'Breakfast',
      name: 'Aloo Paratha & Curd',
      description: 'Hot whole-wheat stuffed parathas served with fresh curd and pickle.',
      category: 'Main Course',
      isVeg: true,
    },
    {
      meal: 'Breakfast',
      name: 'Poha with Sev & Peanuts',
      description: 'Light flattened rice tempered with mustard seeds, curry leaves, and lemon.',
      category: 'Main Course',
      isVeg: true,
    },
    {
      meal: 'Breakfast',
      name: 'Boiled Eggs (2 pcs)',
      description: 'Protein-rich boiled eggs served with black pepper and salt.',
      category: 'Sides',
      isVeg: false,
    },
    {
      meal: 'Breakfast',
      name: 'Masala Chai & Milk',
      description: 'Freshly brewed ginger-cardamom tea and hot toned milk.',
      category: 'Beverage',
      isVeg: true,
    },
  ],
  Lunch: [
    {
      meal: 'Lunch',
      name: 'Rajma Masala',
      description: 'Slow-cooked red kidney beans in spiced tomato-onion gravy.',
      category: 'Main Course',
      isVeg: true,
    },
    {
      meal: 'Lunch',
      name: 'Paneer Butter Masala',
      description: 'Cottage cheese cubes simmered in creamy tomato makhani gravy.',
      category: 'Main Course',
      isVeg: true,
    },
    {
      meal: 'Lunch',
      name: 'Home-Style Chicken Curry',
      description: 'Tender chicken pieces cooked in aromatic North Indian spices.',
      category: 'Main Course',
      isVeg: false,
    },
    {
      meal: 'Lunch',
      name: 'Jeera Rice & Tawa Roti',
      description: 'Fragrant cumin basmati rice paired with hot whole-wheat rotis.',
      category: 'Rice & Breads',
      isVeg: true,
    },
    {
      meal: 'Lunch',
      name: 'Boondi Raita & Green Salad',
      description: 'Chilled spiced yogurt with crispy boondi and fresh cucumber-tomato salad.',
      category: 'Sides',
      isVeg: true,
    },
  ],
  Dinner: [
    {
      meal: 'Dinner',
      name: 'Dal Tadka & Mix Veg',
      description: 'Yellow lentils tempered with cumin & garlic alongside seasonal vegetables.',
      category: 'Main Course',
      isVeg: true,
    },
    {
      meal: 'Dinner',
      name: 'Egg Curry',
      description: 'Simmered boiled eggs in rich onion-tomato gravy.',
      category: 'Main Course',
      isVeg: false,
    },
    {
      meal: 'Dinner',
      name: 'Steamed Rice & Butter Naan',
      description: 'Soft tandoori naan and steamed rice.',
      category: 'Rice & Breads',
      isVeg: true,
    },
    {
      meal: 'Dinner',
      name: 'Gulab Jamun',
      description: 'Warm cardamom-scented khoya dumplings in light sugar syrup.',
      category: 'Dessert',
      isVeg: true,
    },
  ],
};

const MESS_SPECS: Array<{
  id: string;
  name: string;
  type: 'hostel' | 'central';
  locationLabel: string;
  managerName: string;
  baseCapacity: number;
}> = [
  { id: 'BH1', name: 'BH1 Mess', type: 'hostel', locationLabel: 'Boys Hostel 1 Block', managerName: 'Rajesh Sharma', baseCapacity: 320 },
  { id: 'BH2', name: 'BH2 Mess', type: 'hostel', locationLabel: 'Boys Hostel 2 Block', managerName: 'Vikram Singh', baseCapacity: 340 },
  { id: 'BH3', name: 'BH3 Mess', type: 'hostel', locationLabel: 'Boys Hostel 3 Block', managerName: 'Suresh Verma', baseCapacity: 300 },
  { id: 'BH4', name: 'BH4 Mess', type: 'hostel', locationLabel: 'Boys Hostel 4 Block', managerName: 'Manoj Kumar', baseCapacity: 360 },
  { id: 'BH5', name: 'BH5 Mess', type: 'hostel', locationLabel: 'Boys Hostel 5 Block', managerName: 'Anil Chauhan', baseCapacity: 350 },
  { id: 'BH6', name: 'BH6 Mess', type: 'hostel', locationLabel: 'Boys Hostel 6 Block', managerName: 'Deepak Yadav', baseCapacity: 280 },
  { id: 'BH7', name: 'BH7 Mess', type: 'hostel', locationLabel: 'Boys Hostel 7 Block', managerName: 'Harpreet Gill', baseCapacity: 310 },
  { id: 'BH8', name: 'BH8 Mess', type: 'hostel', locationLabel: 'Boys Hostel 8 Block', managerName: 'Ramesh Nair', baseCapacity: 290 },
  { id: 'BH9', name: 'BH9 Mess', type: 'hostel', locationLabel: 'Boys Hostel 9 Block', managerName: 'Pankaj Mehta', baseCapacity: 330 },
  { id: 'BH10', name: 'BH10 Mess', type: 'hostel', locationLabel: 'Boys Hostel 10 Block', managerName: 'Sanjay Gupta', baseCapacity: 340 },
  { id: 'BH11', name: 'BH11 Mess', type: 'hostel', locationLabel: 'Boys Hostel 11 Block', managerName: 'Karan Thakur', baseCapacity: 300 },
  { id: 'BH12', name: 'BH12 Mess', type: 'hostel', locationLabel: 'Boys Hostel 12 Block', managerName: 'Nitin Joshi', baseCapacity: 310 },
  { id: 'BH13', name: 'BH13 Mess', type: 'hostel', locationLabel: 'Boys Hostel 13 Block', managerName: 'Arvind Patel', baseCapacity: 295 },
  { id: 'CENTRAL1', name: 'Central Mess 1', type: 'central', locationLabel: 'Central Dining Hub — North Wing', managerName: 'Pradeep Kaur', baseCapacity: 620 },
  { id: 'CENTRAL2', name: 'Central Mess 2', type: 'central', locationLabel: 'Central Dining Hub — South Wing', managerName: 'Gaurav Bansal', baseCapacity: 580 },
];

export const ALL_MESS_IDS = MESS_SPECS.map((m) => m.id);

export function createInitialSeedData(): DatabaseState {
  const rng = createSeededRng(3352026);
  const nowIso = new Date().toISOString();
  const today = getTodayDateString();
  const demoPassHash = hashDemoPassword('Demo@123');

  // 1. Users: 1 demo student, 1 demo staff, 15 mess managers, 1 admin
  const users: UserAccount[] = [
    {
      id: 'usr-student-1',
      role: 'student',
      identifier: '12511838',
      fullName: 'Aarav Verma',
      passwordHash: demoPassHash,
      hostel: 'BH1',
      email: 'aarav.12511838@demo.edu',
      createdAt: nowIso,
    },
    {
      id: 'usr-staff-1',
      role: 'staff',
      identifier: 'STF-101',
      fullName: 'Dr. Meera Kulkarni',
      passwordHash: demoPassHash,
      email: 'meera.staff@demo.edu',
      createdAt: nowIso,
    },
    {
      id: 'usr-admin-1',
      role: 'admin',
      identifier: 'ADMIN-01',
      fullName: 'Campus Dining Administrator',
      passwordHash: demoPassHash,
      email: 'admin.dining@demo.edu',
      createdAt: nowIso,
    },
  ];

  const messes: MessLocation[] = [];
  const menuItems: MenuItem[] = [];
  const mealSlots: MealSlot[] = [];
  const crowdHistory: CrowdHistoryPoint[] = [];
  const foodWaste: FoodWasteRecord[] = [];
  const feedback: FeedbackEntry[] = [];
  const bookings: MealBooking[] = [];

  const availabilityOptions: FoodAvailabilityStatus[] = [
    'Plentiful',
    'Available',
    'Available',
    'Limited',
    'Running Low',
  ];

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const meals: MealPeriod[] = ['Breakfast', 'Lunch', 'Dinner'];

  MESS_SPECS.forEach((spec, idx) => {
    const managerId = `MGR-${spec.id}`;
    users.push({
      id: `usr-mgr-${spec.id.toLowerCase()}`,
      role: 'manager',
      identifier: managerId,
      fullName: spec.managerName,
      passwordHash: demoPassHash,
      assignedMessId: spec.id,
      createdAt: nowIso,
    });

    // Varied queue counts across messes (from Low 12% to Very High 88%)
    const utilFactor = 0.12 + rng() * 0.82;
    const queueCount = Math.round(spec.baseCapacity * utilFactor * 0.45); // realistic standing queue vs seating capacity
    const servingCounters = spec.type === 'central' ? 5 + Math.floor(rng() * 3) : 2 + Math.floor(rng() * 3);
    const servingRatePerCounter = Number((2.5 + rng() * 1.8).toFixed(1));
    const crowdLevel = classifyCrowdLevel(queueCount, spec.baseCapacity, DEFAULT_THRESHOLDS);
    const foodAvailability = availabilityOptions[Math.floor(rng() * availabilityOptions.length)];

    const minutesAgo = 2 + Math.floor(rng() * 25);
    const updatedAt = new Date(Date.now() - minutesAgo * 60000).toISOString();

    messes.push({
      id: spec.id,
      name: spec.name,
      type: spec.type,
      locationLabel: spec.locationLabel,
      managerId,
      managerName: spec.managerName,
      capacity: spec.baseCapacity,
      queueCount,
      servingCounters,
      servingRatePerCounter,
      crowdLevel,
      crowdOverride: null,
      thresholds: { ...DEFAULT_THRESHOLDS },
      currentMeal: 'Lunch',
      foodAvailability,
      mealTimings: STANDARD_TIMINGS,
      lastUpdatedAt: updatedAt,
      lastUpdatedBy: spec.managerName,
    });

    // Menu items for each mess (independent records)
    meals.forEach((meal) => {
      MENU_POOL[meal].forEach((item, itemIdx) => {
        const available = rng() > 0.12;
        menuItems.push({
          id: `menu-${spec.id}-${meal.toLowerCase()}-${itemIdx + 1}`,
          messId: spec.id,
          meal: item.meal,
          name: item.name,
          description: item.description,
          category: item.category,
          isVeg: item.isVeg,
          available,
          updatedAt,
        });
      });
    });

    // Meal slots for each mess
    meals.forEach((meal) => {
      SLOT_TEMPLATES[meal].forEach((timeLabel, slotIdx) => {
        const maxCapacity = spec.type === 'central' ? 160 : 80 + Math.floor(rng() * 25);
        // Make middle slots busier than early/late slots
        const peakMultiplier = slotIdx === 1 || slotIdx === 2 ? 0.55 + rng() * 0.35 : 0.2 + rng() * 0.35;
        const bookedCount = Math.min(maxCapacity, Math.round(maxCapacity * peakMultiplier));
        mealSlots.push({
          id: `slot-${spec.id}-${meal.toLowerCase()}-${slotIdx + 1}`,
          messId: spec.id,
          meal,
          timeLabel,
          maxCapacity,
          bookedCount,
        });
      });
    });

    // Historical crowd data across days & meals
    days.forEach((day) => {
      meals.forEach((meal) => {
        const baseUtil =
          meal === 'Lunch' ? 55 + rng() * 35 : meal === 'Dinner' ? 45 + rng() * 35 : 25 + rng() * 30;
        const histQueue = Math.round((baseUtil / 100) * spec.baseCapacity * 0.42);
        crowdHistory.push({
          id: `hist-${spec.id}-${day}-${meal}`,
          messId: spec.id,
          dayOfWeek: day,
          meal,
          hourLabel: meal === 'Breakfast' ? '08:30 AM' : meal === 'Lunch' ? '01:00 PM' : '08:15 PM',
          queueCount: histQueue,
          utilizationPct: Math.round(baseUtil),
          waitMinutes: calculateWaitingTimeMinutes(histQueue, servingCounters, servingRatePerCounter),
        });
      });
    });

    // Food waste records for the past 7 days
    for (let dOffset = 0; dOffset < 7; dOffset++) {
      const recordDate = getOffsetDateString(-dOffset);
      meals.forEach((meal) => {
        const studentsServed =
          spec.type === 'central'
            ? 380 + Math.floor(rng() * 190)
            : 180 + Math.floor(rng() * 130);
        const avgMealKg = meal === 'Breakfast' ? 0.35 : 0.48;
        const servedKg = Number((studentsServed * avgMealKg).toFixed(1));
        const wasteRatio = 0.04 + rng() * 0.14; // 4% to 18% waste
        const leftoverKg = Number((servedKg * wasteRatio).toFixed(1));
        const preparedKg = Number((servedKg + leftoverKg).toFixed(1));

        foodWaste.push({
          id: `waste-${spec.id}-${recordDate}-${meal}`,
          messId: spec.id,
          date: recordDate,
          meal,
          preparedKg,
          servedKg,
          leftoverKg,
          studentsServed,
          recordedBy: spec.managerName,
          createdAt: nowIso,
        });
      });
    }

    // Sample feedback for each mess
    const sampleComments = [
      'Rotis were hot and counter moved fast today.',
      'Slightly crowded around 1 PM, but paneer quality was good.',
      'Great hygiene and minimal waiting time in the early slot.',
      'Rice ran low near the end of lunch, refilled after 10 mins.',
    ];
    for (let f = 0; f < 2; f++) {
      const rating = 3 + Math.floor(rng() * 3); // 3 to 5
      feedback.push({
        id: `fb-${spec.id}-${f + 1}`,
        messId: spec.id,
        meal: meals[(idx + f) % 3],
        date: today,
        userId: 'usr-student-1',
        userIdentifier: `12511${800 + idx * 2 + f}`,
        userName: f === 0 ? 'Student Demo' : 'Hostel Resident',
        rating,
        foodQuality: rating >= 4 ? 'Good' : 'Average',
        waitingExperience: rating >= 4 ? 'Fast' : 'Reasonable',
        comment: sampleComments[(idx + f) % sampleComments.length],
        createdAt: nowIso,
      });
    }
  });

  // Pre-seed 2 sample bookings for the demo student so "My Bookings" looks rich right away
  const bh1LunchSlot = mealSlots.find((s) => s.messId === 'BH1' && s.meal === 'Lunch');
  if (bh1LunchSlot) {
    bookings.push({
      id: 'BK-10421',
      messId: 'BH1',
      messName: 'BH1 Mess',
      slotId: bh1LunchSlot.id,
      timeLabel: bh1LunchSlot.timeLabel,
      meal: 'Lunch',
      date: today,
      userId: 'usr-student-1',
      userIdentifier: '12511838',
      userName: 'Aarav Verma',
      status: 'Confirmed',
      createdAt: nowIso,
    });
  }

  const activityLogs: ActivityLog[] = [
    {
      id: 'log-1',
      actorId: 'usr-admin-1',
      actorName: 'Campus Dining Administrator',
      actorRole: 'admin',
      action: 'DEMO_INITIALIZED',
      details: 'Initialized 15 independent mess locations with simulated academic prototype data.',
      timestamp: nowIso,
    },
    {
      id: 'log-2',
      actorId: 'usr-mgr-bh1',
      actorName: 'Rajesh Sharma',
      actorRole: 'manager',
      messId: 'BH1',
      action: 'CROWD_UPDATE',
      details: 'Updated BH1 Mess lunch queue count and serving counter status.',
      timestamp: nowIso,
    },
  ];

  return {
    version: 1,
    users,
    messes,
    crowdHistory,
    menuItems,
    mealSlots,
    bookings,
    foodWaste,
    feedback,
    activityLogs,
  };
}

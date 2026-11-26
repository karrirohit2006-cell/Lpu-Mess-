-- LPU Mess Connect — Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Academic Prototype for INT335 Design Thinking (P01: Beat the Mess Rush)
-- Note: In Demo Mode (no VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY), the app runs
-- completely in localStorage via src/services/dataService.ts.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Messes (15 independent mess locations: BH1..BH13, CENTRAL1, CENTRAL2)
CREATE TABLE IF NOT EXISTS messes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('hostel', 'central')),
  location_label TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  queue_count INTEGER NOT NULL DEFAULT 0 CHECK (queue_count >= 0),
  serving_counters INTEGER NOT NULL DEFAULT 2 CHECK (serving_counters > 0),
  serving_rate_per_counter NUMERIC(5,2) NOT NULL DEFAULT 3.0 CHECK (serving_rate_per_counter > 0),
  crowd_level TEXT NOT NULL CHECK (crowd_level IN ('Low', 'Moderate', 'High', 'Very High', 'Over Capacity')),
  crowd_override TEXT CHECK (crowd_override IN ('Low', 'Moderate', 'High', 'Very High', 'Over Capacity')),
  thresholds JSONB NOT NULL DEFAULT '{"lowMax":25,"moderateMax":50,"highMax":75,"veryHighMax":100}'::jsonb,
  current_meal TEXT NOT NULL DEFAULT 'Lunch' CHECK (current_meal IN ('Breakfast', 'Lunch', 'Dinner')),
  food_availability TEXT NOT NULL DEFAULT 'Available' CHECK (food_availability IN ('Plentiful', 'Available', 'Limited', 'Running Low')),
  meal_timings JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_updated_by TEXT NOT NULL DEFAULT 'System'
);

-- 2. Users (profiles linked to auth.users in production)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role TEXT NOT NULL CHECK (role IN ('student', 'staff', 'manager', 'admin')),
  identifier TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  hostel TEXT,
  email TEXT,
  assigned_mess_id TEXT REFERENCES messes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Mess Managers mapping (enforces 1-to-1 or N-to-1 mess assignment)
CREATE TABLE IF NOT EXISTS mess_managers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mess_id TEXT NOT NULL REFERENCES messes(id) ON DELETE CASCADE,
  manager_code TEXT UNIQUE NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, mess_id)
);

-- 4. Crowd Updates (audit trail of manager updates)
CREATE TABLE IF NOT EXISTS crowd_updates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mess_id TEXT NOT NULL REFERENCES messes(id) ON DELETE CASCADE,
  queue_count INTEGER NOT NULL CHECK (queue_count >= 0),
  crowd_level TEXT NOT NULL,
  serving_counters INTEGER NOT NULL,
  estimated_wait_minutes NUMERIC(5,1) NOT NULL,
  updated_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Crowd History (for rule-based prediction & trend charts)
CREATE TABLE IF NOT EXISTS crowd_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mess_id TEXT NOT NULL REFERENCES messes(id) ON DELETE CASCADE,
  day_of_week TEXT NOT NULL,
  meal TEXT NOT NULL CHECK (meal IN ('Breakfast', 'Lunch', 'Dinner')),
  hour_label TEXT NOT NULL,
  queue_count INTEGER NOT NULL CHECK (queue_count >= 0),
  utilization_pct NUMERIC(5,2) NOT NULL,
  wait_minutes NUMERIC(5,1) NOT NULL
);

-- 6. Menu Items
CREATE TABLE IF NOT EXISTS menu_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mess_id TEXT NOT NULL REFERENCES messes(id) ON DELETE CASCADE,
  meal TEXT NOT NULL CHECK (meal IN ('Breakfast', 'Lunch', 'Dinner')),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Main Course',
  is_veg BOOLEAN NOT NULL DEFAULT TRUE,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  image_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Meal Slots
CREATE TABLE IF NOT EXISTS meal_slots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mess_id TEXT NOT NULL REFERENCES messes(id) ON DELETE CASCADE,
  meal TEXT NOT NULL CHECK (meal IN ('Breakfast', 'Lunch', 'Dinner')),
  time_label TEXT NOT NULL,
  max_capacity INTEGER NOT NULL CHECK (max_capacity > 0),
  booked_count INTEGER NOT NULL DEFAULT 0 CHECK (booked_count >= 0)
);

-- 8. Meal Bookings
CREATE TABLE IF NOT EXISTS meal_bookings (
  id TEXT PRIMARY KEY,
  mess_id TEXT NOT NULL REFERENCES messes(id) ON DELETE CASCADE,
  slot_id UUID NOT NULL REFERENCES meal_slots(id) ON DELETE CASCADE,
  meal TEXT NOT NULL CHECK (meal IN ('Breakfast', 'Lunch', 'Dinner')),
  booking_date DATE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (status IN ('Confirmed', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, meal, booking_date, status)
);

-- 9. Food Waste Records
CREATE TABLE IF NOT EXISTS food_waste_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mess_id TEXT NOT NULL REFERENCES messes(id) ON DELETE CASCADE,
  record_date DATE NOT NULL,
  meal TEXT NOT NULL CHECK (meal IN ('Breakfast', 'Lunch', 'Dinner')),
  prepared_kg NUMERIC(8,2) NOT NULL CHECK (prepared_kg >= 0),
  served_kg NUMERIC(8,2) NOT NULL CHECK (served_kg >= 0),
  leftover_kg NUMERIC(8,2) NOT NULL CHECK (leftover_kg >= 0),
  students_served INTEGER NOT NULL CHECK (students_served >= 0),
  adjustment_note TEXT,
  recorded_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Feedback
CREATE TABLE IF NOT EXISTS feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mess_id TEXT NOT NULL REFERENCES messes(id) ON DELETE CASCADE,
  meal TEXT NOT NULL CHECK (meal IN ('Breakfast', 'Lunch', 'Dinner')),
  feedback_date DATE NOT NULL DEFAULT CURRENT_DATE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  food_quality TEXT NOT NULL,
  waiting_experience TEXT NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  duplicate_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Activity Logs
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES users(id),
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  mess_id TEXT REFERENCES messes(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE messes ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_waste_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- Public read access for mess info, menu items, and meal slots
CREATE POLICY "Public read messes" ON messes FOR SELECT USING (TRUE);
CREATE POLICY "Public read menu_items" ON menu_items FOR SELECT USING (TRUE);
CREATE POLICY "Public read meal_slots" ON meal_slots FOR SELECT USING (TRUE);

-- Managers can ONLY update their assigned mess; Admins can update any mess
CREATE POLICY "Manager update own mess" ON messes FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
        AND (u.role = 'admin' OR (u.role = 'manager' AND u.assigned_mess_id = messes.id))
    )
  );

CREATE POLICY "Manager manage own menu_items" ON menu_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
        AND (u.role = 'admin' OR (u.role = 'manager' AND u.assigned_mess_id = menu_items.mess_id))
    )
  );

CREATE POLICY "Manager manage own food_waste" ON food_waste_records FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
        AND (u.role = 'admin' OR (u.role = 'manager' AND u.assigned_mess_id = food_waste_records.mess_id))
    )
  );

-- Students/staff manage their own bookings; managers view bookings for their mess; admins view all
CREATE POLICY "Users manage own bookings" ON meal_bookings FOR ALL
  USING (
    auth.uid() = user_id OR EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
        AND (u.role = 'admin' OR (u.role = 'manager' AND u.assigned_mess_id = meal_bookings.mess_id))
    )
  );

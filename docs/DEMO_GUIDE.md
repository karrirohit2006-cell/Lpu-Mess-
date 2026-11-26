# Faculty Demo Guide & Test Checklist — LPU Mess Connect

## 1. Running the Website

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

## 2. Step-by-Step Faculty Demonstration Flow

1. **Landing Page (`/`):** Highlight the P01 problem statement, 15 independent messes snapshot, and the academic prototype disclaimer.
2. **Student Registration (`/register`):** Register a new student (e.g., Reg No `12519901`, Hostel `BH4`) or use the Demo Login Panel on `/login` (`12511838` / `Demo@123`).
3. **Student Dashboard (`/dashboard`):** Filter by Hostel vs Central Mess, sort by Lowest Wait Time, and open `/mess/BH1`.
4. **Meal-Slot Booking (`/mess/BH1`):** Book a Lunch slot for today, observe the Booking ID confirmation and immediate capacity decrement. Try booking the same meal/date again to show duplicate-booking prevention.
5. **Mess Manager Isolation (`/login` → `MGR-BH1` / `BH1` / `Demo@123`):**
   - Update queue count to `140` and serving counters to `4` in **Crowd & Wait Time**.
   - Log a food-waste entry in **Food Waste Analytics**.
   - Switch back to `/mess/BH1` to show the student view reflects the manager's update immediately.
6. **University Admin (`/login` → `ADMIN-01` / `Demo@123`):**
   - View the 15-mess waiting-time comparison chart, food-waste totals, activity logs, and demonstrate **Reset Demo Data**.

## 3. Verification Test Checklist

- [x] Student registration validates format & prevents duplicates
- [x] Student, Staff, Manager, and Admin logins work with role-based routing
- [x] Mess Manager login validates matching Assigned Mess ID
- [x] Manager isolation enforced in `dataService.ts` (cannot mutate another mess)
- [x] Waiting time calculation handles counters & serving rates without negative values
- [x] Meal-slot booking blocks past dates, full slots, and duplicate meal+date bookings
- [x] Booking cancellation restores slot capacity
- [x] Menu CRUD & availability toggles persist in `localStorage`
- [x] Food-waste validation blocks negative values and unadjusted `served + leftover > prepared`
- [x] Feedback submission & duplicate-meal guard work
- [x] Responsive layout works on desktop, tablet, and mobile without horizontal overflow

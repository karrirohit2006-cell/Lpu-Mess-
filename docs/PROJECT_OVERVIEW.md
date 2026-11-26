# Project Overview — INT335 Design Thinking (P01)

## 1. P01 Problem Context: Beat the Mess Rush

At large residential campuses, thousands of students dine within narrow meal windows between classes. Without visibility into queue lengths or meal-slot distribution:
- Students arrive at peak times (e.g., 12:30 PM – 1:15 PM), creating long queues.
- Some messes are over capacity while nearby messes have shorter lines.
- Kitchens lack advance booking signals, contributing to over-preparation and food waste.

## 2. Target Users

1. **Students:** Check crowd levels before walking to a mess, book 30-minute slots, view today's menu, and submit feedback.
2. **University Staff:** Access campus dining crowd levels, menus, and slot bookings.
3. **Mess Managers (15 independent roles):** Update queue counts, serving counters, food availability, menus, slot capacities, and daily food-waste records for their assigned mess only.
4. **University Admin:** Monitor all 15 messes, compare waiting times and food waste, manage manager assignments, and audit activity logs.

## 3. Proposed Solution & Website Modules

- **Crowd Visibility & Waiting-Time Estimator:** Calculates `Estimated Wait = Queue / (Counters × Rate)`.
- **Rule-Based Crowd Prediction:** Combines historical averages, current queue momentum, and slot booking load to recommend the least-crowded slot.
- **Meal-Slot Booking:** Prevents past-date bookings, overbooking, and duplicate bookings for the same meal/date.
- **Food-Waste Tracker:** Logs prepared, served, and leftover kg with validation (`served + leftover <= prepared` unless an adjustment note is recorded).

## 4. Design-Thinking Connection

- **Empathize:** Interviews and observation of hostel rush hours between lectures.
- **Define:** Unpredictable queues and unmeasured food waste across 15 separate messes.
- **Ideate:** Slot-based demand smoothing + manager-driven queue updates + waste transparency.
- **Prototype:** Interactive React + TypeScript web application with realistic simulated data.
- **Test:** Role-based walkthroughs using the checklist in `docs/DEMO_GUIDE.md`.

## 5. Prototype Testing Plan & Future Improvements

- Verify all 4 roles, manager isolation, booking constraints, and food-waste math.
- Future: QR check-in at mess turnstiles, push notifications for low-crowd alerts, and live Supabase sync.

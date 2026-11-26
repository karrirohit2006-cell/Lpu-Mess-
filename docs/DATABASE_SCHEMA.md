# Database Schema — LPU Mess Connect

The complete SQL schema and Row-Level Security (RLS) policies are defined in [`supabase/schema.sql`](../supabase/schema.sql).

## Core Tables

| Table | Purpose | Key Columns |
| :--- | :--- | :--- |
| `messes` | 15 independent mess locations (`BH1`..`BH13`, `CENTRAL1`, `CENTRAL2`) | `id`, `name`, `type`, `capacity`, `queue_count`, `serving_counters`, `crowd_level` |
| `users` | User accounts across 4 roles | `id`, `role`, `identifier`, `full_name`, `assigned_mess_id` |
| `mess_managers` | Maps manager accounts to their single assigned mess | `user_id`, `mess_id`, `manager_code` |
| `crowd_updates` | Audit log of manager crowd updates | `mess_id`, `queue_count`, `estimated_wait_minutes`, `updated_by` |
| `crowd_history` | Historical crowd utilization for trend charts & prediction | `mess_id`, `day_of_week`, `meal`, `utilization_pct` |
| `menu_items` | Per-mess Breakfast/Lunch/Dinner menu items | `mess_id`, `meal`, `name`, `is_veg`, `available` |
| `meal_slots` | Configurable 30-minute meal slots per mess | `mess_id`, `meal`, `time_label`, `max_capacity`, `booked_count` |
| `meal_bookings` | Student/staff slot reservations | `id`, `mess_id`, `slot_id`, `meal`, `booking_date`, `user_id`, `status` |
| `food_waste_records` | Daily prepared, served, and leftover kg per mess & meal | `mess_id`, `record_date`, `meal`, `prepared_kg`, `served_kg`, `leftover_kg` |
| `feedback` | Ratings & dining experience comments | `mess_id`, `meal`, `rating`, `food_quality`, `waiting_experience` |
| `activity_logs` | System-wide audit trail | `actor_id`, `actor_role`, `mess_id`, `action`, `details` |

## Relationships & Permissions

- Every mess-specific record includes `mess_id` referencing `messes(id)`.
- **Students & Staff:** Read access to messes, menus, and slots; write access to their own bookings and feedback.
- **Mess Managers:** Write access **strictly restricted** to rows where `mess_id = user.assigned_mess_id`. Enforced both in `src/services/dataService.ts` (Demo Mode) and via PostgreSQL RLS policies in `supabase/schema.sql`.
- **University Admin:** Full read/write access across all 15 messes.

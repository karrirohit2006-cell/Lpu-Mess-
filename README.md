# LPU Mess Connect

**Tagline:** *Beat the Mess Rush. Eat Smart.*

> **Academic Prototype Notice:** Built for **INT335 Design Thinking (P01 — Beat the Mess Rush)** at Lovely Professional University. All data is simulated in Demo Mode (`localStorage`) and is **not** connected to official LPU authentication or live mess systems.

---

## Problem Statement

Campus dining halls experience severe congestion during peak meal breaks, leaving students with unpredictable queues, missed meal windows, and uneven demand across messes. At the same time, mess teams lack demand visibility, leading to avoidable daily food waste.

## Objectives

1. Provide clear, independent crowd visibility for all **15 campus messes** (`BH1`–`BH13`, `Central Mess 1`, `Central Mess 2`).
2. Estimate waiting times transparently using queue count, active counters, and serving rate.
3. Reduce peak-hour congestion via **30-minute meal-slot booking** with capacity caps.
4. Track daily food prepared, served, and leftover quantities to measure waste and utilisation.
5. Enforce role-based access control where each mess manager can only update their assigned mess.

## Features

- **Landing Page:** Overview of the P01 problem, design-thinking solution, and live demo snapshot.
- **Role-Based Authentication:** Student self-registration, University Staff self-registration, 15 predefined Mess Manager accounts, and University Admin account, plus a one-click **Demo Login Panel**.
- **Student & Staff Dashboard:** Search, filter (Hostel / Central / Crowd Level), and sort all 15 messes by waiting time or crowd level.
- **Mess Detail Pages (`/mess/:messId`):** Capacity utilisation bar, waiting-time breakdown, rule-based crowd prediction + Recharts trend chart, menu & availability, meal-slot booking with confirmation IDs, food-waste stats, and feedback.
- **Mess Manager Console (`/manager`):** Strictly scoped to the manager's assigned mess for crowd updates, configurable thresholds, menu CRUD, slot capacity, food-waste logging, and feedback review.
- **University Admin Console (`/admin`):** Cross-mess waiting-time comparison chart, food-waste analytics, booking & feedback oversight, manager reassignment, activity logs, and **Reset Demo Data**.

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4
- **Routing & Icons:** React Router v6, Lucide React
- **Charts:** Recharts
- **Database Architecture:** Local Demo Persistence (`localStorage`) + Supabase-ready PostgreSQL schema & RLS (`supabase/schema.sql`)

## Project Structure

```text
├── docs/
│   ├── DATABASE_SCHEMA.md
│   ├── DEMO_GUIDE.md
│   └── PROJECT_OVERVIEW.md
├── supabase/
│   └── schema.sql
├── src/
│   ├── components/       # Navbar, Footer, DemoBanner, CrowdBadge, ProtectedRoute
│   ├── context/          # AuthContext
│   ├── data/             # Deterministic seedData.ts for all 15 messes
│   ├── lib/              # supabaseClient.ts
│   ├── pages/            # Landing, Login, Register, Dashboard, MessDetail, MyBookings, Manager, Admin
│   ├── services/         # dataService.ts (auth, RBAC, isolation, bookings, waste, feedback)
│   ├── types/            # TypeScript interfaces
│   └── utils/            # Crowd classification, waiting time, prediction, waste calculations
├── index.html
├── package.json
└── vite.config.ts
```

## Setup Instructions

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

## Demo Credentials

All demo accounts use password **`Demo@123`**:

| Role | Identifier | Assigned Mess |
| :--- | :--- | :--- |
| **Student** | `12511838` | N/A (can view all, book slots) |
| **University Staff** | `STF-101` | N/A (student-facing features) |
| **Mess Manager** | `MGR-BH1` … `MGR-BH13` | `BH1` … `BH13` |
| **Central Manager** | `MGR-CENTRAL1`, `MGR-CENTRAL2` | `CENTRAL1`, `CENTRAL2` |
| **University Admin** | `ADMIN-01` | All 15 Messes |

## Database Explanation & Prototype Limitations

- **Demo Mode:** By default (without `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`), all state persists in browser `localStorage` via `src/services/dataService.ts`.
- **Prototype Security Note:** `localStorage` authentication is for academic demonstration only. Production deployment should use Supabase Auth with the Row-Level Security (RLS) policies defined in `supabase/schema.sql`.

## Future Scope

- Connect live Supabase backend with real-time WebSocket subscriptions.
- QR/RFID mess entry integration to automate queue counts.
- Historical ML-based demand forecasting once real semester data is collected.

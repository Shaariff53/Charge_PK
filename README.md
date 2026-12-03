# Charge.pk Mobile Application (`charge_pk_app`)

Charge.pk is Pakistan's premier peer-to-peer electric vehicle (EV) charging marketplace. The platform connects EV drivers with residential solar net-metered hosts and commercial destination chargers across Pakistan's major urban centers and intercity motorway corridors (M-2, M-1, GT Road).

---

## Key Highlights

- **Dual-Role Ecosystem:** Drivers discover, reserve slots, and track charging sessions; Hosts list their chargers, manage availability schedules, and receive automated payouts. A single user profile can seamlessly switch between both roles.
- **Solar Net-Metering & Clean Energy:** First-class support for residential solar telemetry, clean energy ratios, and fuel savings calculators benchmarked against local petrol rates (Rs 280/L).
- **Pakistani Financial Rails:** All accounting is stored and computed in **integer paisa** ($1\text{ PKR} = 100\text{ paisa}$) to eliminate floating-point drift, with payment methods tailored for Raast (SBP Instant Payment System), JazzCash, and Easypaisa.
- **Pakistan Localization:** Bilingual English and Urdu support with automatic Right-to-Left (RTL) layout switching and Asia/Karachi timezone calculations.
- **Mobile-First Design System:** High-contrast utility aesthetic built with Pakistan Emerald (`#0D5C3A`), Solar Amber (`#B45309`), and Slate neutrals, adhering to WCAG AAA contrast standards.

---

## Tech Stack

| Category | Library | Version | Purpose |
|---|---|---|---|
| **Framework** | `expo` | `~58.0.26` | Managed Expo SDK 58 platform |
| **Runtime** | `react-native` | `0.88.1` | Native mobile runtime |
| **Navigation** | `expo-router` | `~58.0.32` | File-based deep-linkable routing |
| **State Management** | `zustand` | `^5.1.0` | Global state with `AsyncStorage` persistence |
| **Data Fetching** | `@tanstack/react-query` | `^5.108.0` | Server-state caching and cache invalidation |
| **Validation** | `zod` | `^4.6.7` | Strict runtime schema validation for forms |
| **Icons & Haptics** | `@expo/vector-icons`, `expo-haptics` | `^15.0.2`, `~58.0.8` | Cross-platform vector glyphs and tactile feedback |

---

## Repository Layout

This is an npm workspaces monorepo:

| Folder | What it is |
|---|---|
| `apps/mobile` | The Expo app (Android, iOS, web). Everything that used to be at the repository root. |
| `apps/api` | The API server. See [apps/api/README.md](apps/api/README.md). |
| `apps/admin` | The staff console (web): listing review, disputes, reports, support, payouts and accounts. See [apps/admin/README.md](apps/admin/README.md). |
| `packages/shared` | Zod schemas, phone and money helpers used by both the app and the API. |
| `infra` | Local Docker services (Postgres + PostGIS, Valkey) and database setup. |

Paths inside the app, such as `src/app/` or `src/services/`, are now relative to `apps/mobile/`.

---

## Quick Start

Requires Node.js 22 and, for the API, Docker Desktop.

```bash
npm install                       # once, from the repository root: installs every workspace
```

**Mobile app**

```bash
cp apps/mobile/.env.example apps/mobile/.env
npm run mobile:web                # web browser on http://localhost:8081
npm run mobile                    # Metro bundler for Android / iOS devices
```

Every screen uses the real API; there is no demo data in the app. Start the API (below), then set in `apps/mobile/.env`:

```bash
EXPO_PUBLIC_API_URL=http://localhost:4000/v1
```

Restart the app after changing `.env`. In development no SMS is sent: the login code appears in the API's terminal.
To have listings to browse locally, run `npm run db:seed -w apps/api` once (the first seven listings and their hosts).

**API** (full steps in [apps/api/README.md](apps/api/README.md))

```bash
npm run db:up                     # Postgres + PostGIS and Valkey in Docker
npm run db:migrate
npm run api                       # http://127.0.0.1:4000
```

**Staff console** (full steps in [apps/admin/README.md](apps/admin/README.md))

```bash
cp apps/admin/.env.example apps/admin/.env
npm run staff:grant -w apps/api -- 0300 1234567 admin   # once: the number must have signed in to the app
npm run admin                     # http://localhost:5173
```

---

## Available Scripts (from the repository root)

| Command | Purpose |
|---|---|
| `npm run mobile` / `npm run mobile:web` | Start the app (Metro / web) |
| `npm run api` | Start the API with reload on save |
| `npm run admin` | Start the staff console on http://localhost:5173 |
| `npm run db:up` / `npm run db:down` | Start or stop the local database and Valkey |
| `npm run db:migrate` | Apply database migrations |
| `npm run typecheck` | TypeScript check in every workspace |
| `npm test` | Tests in every workspace |

App-only commands still work inside `apps/mobile` (`npm run android`, `npm run doctor`, `npm run export:web`).

---

## Architecture & Backend Handoff

For the comprehensive technical specification, backend API repository contracts, database domain models, status state machines, and business rules, please consult **[CONTEXT.md](CONTEXT.md)**.

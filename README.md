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

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env` or set environment variables:
```bash
cp .env.example .env
```

### 3. Run Development Server
```bash
# Start Metro bundler
npm run start

# Launch on web browser (responsive mobile simulator)
npm run web

# Launch on connected Android device / emulator
npm run android

# Launch on iOS simulator (macOS required)
npm run ios
```

---

## Available Scripts

| Command | Purpose |
|---|---|
| `npm run start` | Starts Metro bundler |
| `npm run web` | Starts web server on port 8081 |
| `npm run android` | Starts Expo dev client on Android |
| `npm run ios` | Starts Expo dev client on iOS |
| `npm run typecheck` | Runs strict TypeScript validation (`tsc --noEmit`) |
| `npm run doctor` | Runs Expo project diagnostics (`expo-doctor`) |
| `npm run export:web` | Exports production static web bundle to `dist/` |

---

## Architecture & Backend Handoff

For the comprehensive technical specification, backend API repository contracts, database domain models, status state machines, and business rules, please consult **[CONTEXT.md](file:///home/shaariff/Downloads/Charge.pk/CONTEXT.md)**.

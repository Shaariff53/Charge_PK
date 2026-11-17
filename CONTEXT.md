# Charge.pk — Architecture & Development Context

> **Project Overview:**  
> **Charge.pk** is a modern, cross-platform mobile application (React Native / Expo TypeScript) for peer-to-peer EV charging and community charger sharing in Pakistan.  
> The application architecture, state machines, and workflows are directly inspired and reconstructed from **Co Charger** (the leading UK community EV charging app, package: `com.jemtx.cochargerdroid`), and tailored specifically for Pakistan's power infrastructure, residential solar net-metering ecosystem, and local payment rails.  
> High-fidelity UI/UX design systems and layouts were generated using **Google Stitch**.

---

## 1. Provenance & Reverse Engineering Heritage (Co Charger)

The architecture of `charge.pk` directly mirrors the proven domain model of Co Charger (extracted and reverse engineered from `com.jemtx.cochargerdroid.apk` v2.6):

### Original Co Charger Architecture
- **Framework:** Appcelerator Titanium Alloy MVC with Dalvik bytecode and native C++ security bindings.
- **Security & Cloak Layer:** Source assets were encrypted in `assets/Resources/alloy/controllers/*.js.bin`. The AES-128-CBC decryption key was dynamically derived from an ARM64 native library (`libti.cloak.so`) using a 64-byte `KEY_BLOCK` XORed with a 16-byte application salt.
- **Core Paradigm:** Symmetrical **Dual-Role Architecture**:
  - **Chargee (EV Driver):** Searches community hosts by radius/postcode, books time slots, initiates instant charging sessions, tracks real-time power/cost telemetry, and settles billing.
  - **Host (Charger Owner):** Sets charger hardware specs (power kW, connector, tariffs, idle fees), manages calendar availability, approves/rejects booking requests, and receives automated bank payouts.

### Original Co Charger REST API Contract
The backend API contract reverse-engineered from Co Charger's `httpClient.js` and controllers:

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/login` | `POST` | User authentication, returns JWT token & userType (1=Host, 2=Chargee) |
| `/register` | `POST` | User registration & initial role onboarding |
| `/verifyemail` | `POST` | Email OTP verification |
| `/profile/{token}` | `GET/POST` | Fetch and update user profile data |
| `/hostsearch/{radius}/{token}/{page}/{postcode}` | `GET` | Geographic charger discovery by radius and coordinates |
| `/chargeesearch/{radius}/{token}/{postcode}` | `GET` | Host discovery of community EV drivers in the area |
| `/host_availability/{id}/{token}` | `GET` | Fetch open calendar slots and active days for a host |
| `/vehicles/{token}` | `GET` | List user's registered EV garage vehicles |
| `/vehicle/{token}` | `POST` | Register a new EV (Make, Model, Battery kWh, Connector) |
| `/vehicle/{id}/{token}` | `PUT/DELETE` | Edit or delete vehicle from user profile |
| `/book_session/{token}` | `POST` | Create booking request with estimated kWh and total cost |
| `/host_booking_response/{id}/{token}`| `POST` | Host approval or rejection of driver booking |
| `/cancel_booking/{id}/{token}` | `POST` | Driver cancellation of a scheduled booking |
| `/start_session/{token}` | `POST` | Start active charging timer, lock power draw |
| `/end_session/{token}` | `POST` | Stop active charging session, record final kWh |
| `/settle_session/{token}` | `POST` | Calculate final bill, charge card/wallet, and release bay |
| `/query_session/{token}` | `GET` | Real-time session telemetry polling (energy, duration, cost) |
| `/charger_rates/{token}` | `GET/POST` | Host configuration of kWh rates and idle parking penalties |
| `/bankcards/{token}` | `GET/POST` | Manage payment methods and payout bank accounts |
| `/message/{token}` | `POST` | Send direct in-app message between Host and Driver |
| `/notifications/{token}` | `GET` | In-app alerts for bookings, charging milestones, and receipts |

---

## 2. Pakistani Domain Adaptation & Local Infrastructure

Charge.pk adapts Co Charger's mechanics to address Pakistan's distinct energy and economic landscape:

### A. Residential Solar Net-Metering & DISCO Grid Integration
- **Context:** Due to high national grid tariffs (₨ 60–85/kWh peak rates from LESCO, K-Electric, IESCO, FESCO), over 2.5 GW of residential on-grid solar systems (10kW–30kW) have been deployed across DHA, Bahria Town, and major residential sectors in Lahore, Karachi, and Islamabad.
- **App Feature:** Chargers feature a prominent **Solar Net-Metered** indicator (e.g. `☀️ 85% Solar Net-Metered`). 
- **Telemetry:** Live charging screen visualizes the power ratio between solar array generation and grid draw.
- **Host Solar Dashboard:** Displays real-time inverter telemetry (e.g. `14.2 kW Solar Array Generation`, `6.8 kW EV draw`, `4.2 kW exported to LESCO via net metering credits`).

### B. Pakistani Local Payment Rails
Unlike UK Stripe-only implementations, Charge.pk supports Pakistan's national payments ecosystem:
- **Raast:** State Bank of Pakistan instant zero-fee transfer rail via Raast ID / IBAN for sub-10-minute host payouts.
- **Mobile Wallets:** Native one-click billing for **Easypaisa** (Telenor Microfinance Bank) and **JazzCash** (Mobilink Microfinance Bank).
- **Cards & 1Link:** Standard debit/credit card gateway integration for Visa, Mastercard, and UnionPay.

### C. Motorway Inter-City Green Corridors
- Pakistan's critical long-distance EV corridor is the **M-2 Motorway (Lahore &ndash; Islamabad)**.
- Charge.pk includes dedicated highway monitoring for ultra-fast DC hubs at **Bhera** and **Sukheke** service areas (120kW DC fast chargers, 24/7 security).

### D. Supported Pakistani EV Garage
Pre-configured with real battery profiles and charging curves for vehicles sold in Pakistan:
1. **BYD Atto 3:** 60.5 kWh Blade Battery &bull; CCS 2 &bull; 420 km range
2. **Changan Deepal S07:** 66.8 kWh Ternary Lithium &bull; CCS 2 &bull; 485 km range
3. **MG4 EV Excite / ZS EV:** 51.0 kWh &bull; Type 2 / CCS 2 &bull; 350 km range
4. **Honri VE 2.0:** 18.5 kWh Urban City EV &bull; 3-Pin / Slow AC &bull; 200 km range
5. **Audi e-tron 50 Quattro:** 71.0 kWh &bull; CCS 2 &bull; 330 km range

---

## 3. UI/UX Design System (Google Stitch)

Designed in Google Stitch under project ID `3595965685853674833` and design system `assets/cd1d33803ad643d9b6f8276e9a0e7798`.

### Core Palette (`src/theme.ts`)
```typescript
THEME.colors = {
  primary: '#0D5C3A',          // Deep Pakistan Emerald (Institutional trust)
  primaryDark: '#004328',      // Dark Forest container
  primaryLight: '#D1FAE5',     // Soft mint active states
  primaryMint: '#E6F7EF',      // Badge & chip backgrounds
  solarAmber: '#B45309',       // Clean solar indicators
  solarAmberBg: '#FEF3C7',     // Solar indicator background
  solarAmberBorder: '#FCD34D', // Solar border outline
  background: '#F8FAFC',       // High-contrast clean daylight canvas
  surface: '#FFFFFF',          // Card surface
  surfaceVariant: '#F1F5F9',   // Input & secondary backgrounds
  textPrimary: '#0F172A',      // High-contrast slate
  textSecondary: '#475569',    // Subtitle slate
  textMuted: '#94A3B8',        // Form labels and units
  error: '#EF4444',            // Emergency stop & rejection
  success: '#059669',          // Availability & confirmation
}
```

### Visual Artifacts
High-resolution rendered screen mockups from Stitch are stored in `charge_pk_app/stitch_designs/`:
- `screen_1_explore.png`: Search, city filter pills (Lahore, Karachi, Islamabad, M-2), solar badges, PKR tariff pills.
- `screen_2_live_charge.png`: Circular battery gauge, kW telemetry, elapsed timer, live PKR billing meter, and solar power ratio bar.
- `screen_3_host_dashboard.png`: Monthly revenue card (₨ 48,650), 20kW solar inverter generation tracker, and pending booking approvals.

---

## 4. Codebase Organization

```
charge_pk_app/
├── App.tsx                     # Main application entry point & root state orchestrator
├── app.json                    # Expo configuration (name: charge.pk, slug: charge-pk)
├── package.json                # Dependencies (Expo 58, React 19, React Native 0.88)
├── tsconfig.json               # Strict TypeScript configuration
├── CONTEXT.md                  # This master architectural context document
├── AGENTS.md                   # Expo & React Native guidelines for AI agents
├── assets/                     # App icon, splash screen, and 300+ extracted icons
├── stitch_designs/             # Stitch generated mockups (PNG)
└── src/
    ├── theme.ts                # Stitch design tokens (colors, typography, shadows, radii)
    ├── types.ts                # TypeScript interfaces (HostCharger, Booking, Session, etc.)
    ├── data/
    │   └── mockData.ts         # Authentic Pakistani chargers, hosts, EVs, bookings, telemetry
    ├── components/
    │   ├── Header.tsx          # Emerald brand bar with city badge & Driver/Host role toggle
    │   ├── TabBar.tsx          # Floating bottom dock navigation with live session pulse dot
    │   ├── BookingModal.tsx    # Slot picker, vehicle selector, and Raast/JazzCash checkout
    │   ├── HostDetailModal.tsx # Full charger specs, parking info, and solar net-metering details
    │   └── NotificationsModal.tsx # Booking approvals, charging milestones, and payment receipts
    └── screens/
        ├── ExploreScreen.tsx   # Discovery: city tabs, quick filters, list/map mode, charger cards
        ├── ChargingSessionScreen.tsx # Live dial, kW telemetry, PKR meter, solar ratio, emergency stop
        ├── HostDashboardScreen.tsx   # Earnings, solar inverter draw/export, pending request approvals
        ├── BookingsScreen.tsx  # Upcoming scheduled sessions, status badges, past booking history
        ├── MyVehiclesScreen.tsx# Manage EV fleet, add new vehicle, toggle default car
        └── ProfileScreen.tsx   # Profile info, payment methods, security, role switcher
```

---

## 5. Development & Execution Guide

### Starting the Dev Server
```bash
cd charge_pk_app
npm start
```
- **Web Browser:** Press **`w`** in the terminal to view in Chrome (`http://localhost:8081`).
- **Android Phone / Emulator:** Press **`a`** to connect via ADB.
- **Expo Go (Physical Phone):** Press **`s`** to switch to Expo Go mode, then scan the printed QR code.

### Quality Verification
```bash
# Typecheck with zero errors
npx tsc --noEmit

# Diagnose Expo configuration
npx expo-doctor
```

---

## 6. Priorities for Claude (Next Steps Roadmap)

When Claude takes over to build and expand this codebase, here are the logical development milestones:

### Priority 1: Navigation & Routing
- Currently, tabs and screens are managed via local state in `App.tsx`.
- Migrate to **Expo Router** (`src/app/` directory with file-based routing) to enable deep linking (`chargepk://charger/123`), native stack animations, and clean URL persistence.

### Priority 2: Interactive Map Integration
- Replace the mock map in `ExploreScreen.tsx` with **`react-native-maps`** (Google Maps) or **`@rnmapbox/maps`**.
- Render custom SVG/PNG pins colored by availability (Emerald for available, Amber for solar, Red for busy).
- Add user geolocation using `expo-location`.

### Priority 3: State Management & Persistence
- Implement **Zustand** or **Redux Toolkit** with `AsyncStorage` (via `@react-native-async-storage/async-storage`) to persist:
  - User role (Host vs Driver)
  - Active charging session state (surviving app restarts)
  - Saved/Favorite chargers
  - Vehicle garage inventory

### Priority 4: Real Backend API Integration
- Build a companion REST / WebSocket backend (e.g. Node.js Fastify or Python FastAPI + PostgreSQL/PostGIS) implementing the Co Charger API contract documented in Section 1.
- Use WebSockets or Server-Sent Events (SSE) for the live charging session telemetry (`energyKwh`, `currentCost`, `batteryPercentage`).

### Priority 5: Pakistani Payment SDKs
- Integrate Sandbox/Production webhooks for:
  - **JazzCash Mobile SDK / HTTP API**
  - **Easypaisa Direct API**
  - **1Link Raast QR Payment generator**

### Priority 6: Push Notifications
- Integrate **`expo-notifications`** and **Firebase Cloud Messaging (FCM)** (as discovered in Co Charger's manifest) for:
  - Driver notification when Host approves/declines booking
  - 80% battery threshold reached alert
  - Overstay / Idle fee warning (30 mins after full charge)

# Charge.pk System Architecture & Handoff Context (CONTEXT.md)

> **Document Classification:** Engineering Handoff Specification  
> **Target Audience:** Backend Developers, Full-Stack Engineers, System Architects, and AI Assistants  
> **Scope:** Frontend Application Architecture, API Contracts, Domain Model, and State Machines  
> **Repository:** `charge_pk_app` / `Charge.pk`  
> **Last Verified:** November 24, 2026  
> **Build Health:** Strict TypeScript Pass (0 errors) | Expo Doctor (20/20 passed) | Production Web Export (40 bundles)

> **Update, December 1, 2026: the app runs entirely on the real API.** All in-app mock repositories and demo data were removed
> (`src/services/mock/`, `src/data/mockData.ts`, `EXPO_PUBLIC_API_SERVICES`, the `123456` demo code). Chargers, vehicles, bookings,
> charging sessions (start and end meter readings), reviews, booking chat, disputes, listing reports, support requests, notifications,
> host earnings and payouts, and photo and document uploads all go through `apps/api` (endpoints in `apps/api/README.md`). The first
> seven listings are loaded into the database with `npm run db:seed -w apps/api`. Sections below that describe mocks are historical.
> Not live yet: online payments (the payment choice is recorded, nothing is charged until merchant accounts exist), SMS delivery,
> push notifications, live readings from smart (OCPP) chargers, and automatic payouts (the team sends payouts manually).

> **Update, November 29, 2026:** the repository is now a monorepo. The app described below lives in `apps/mobile/` (all `src/...` paths are relative to it), the backend has started in `apps/api/`, and shared schemas are in `packages/shared/`. Login (phone OTP, tokens, sessions) and user profile endpoints exist, and the app's login uses them when `EXPO_PUBLIC_API_SERVICES` includes `auth`. All other services still use mock repositories.

---

## 1. Product Summary

**Charge.pk** is a peer-to-peer (P2P) community electric vehicle (EV) charging platform designed specifically for Pakistan's transportation and energy ecosystem. The platform connects EV owners with residential, commercial, and private solar hosts who have excess charging capacity.

### Core Problems Addressed
1. **Public Infrastructure Deficits:** Severe shortage of DC fast chargers along inter-city corridors (notably the M2 Motorway between Lahore and Islamabad) and urban centers.
2. **Grid Instability & Load Shedding:** Unpredictable grid reliability requires visibility into solar-backed and battery-buffered charging stations.
3. **Monetization of Solar Net-Metering:** Residential hosts with distributed rooftop photovoltaic (PV) generation can monetize surplus midday solar production through private EV charging sessions.
4. **Localization & Financial Rails:** Complete support for local financial rails (Raast instant payment ID, JazzCash, EasyPaisa, 1Link banking) and dual-language UX (English and Nastaliq Urdu RTL).

### User Model
The platform operates a unified user model supporting two switchable operational roles:
- **Driver:** Discovers chargers, checks connector and solar availability, reserves booking slots, initiates live charging sessions, navigates to bays, pays in PKR/paisa, and files post-session reviews.
- **Host:** Lists residential or commercial charging hardware through an 8-step wizard, manages schedule availability, sets pricing (base rate + unattended idle fees), reviews booking requests, tracks live energy delivery, submits KYC verification documents, and requests payouts to Pakistani bank/Raast accounts.

Both roles are accessible from a single account without re-authentication via an in-app role switcher.

---

## 2. Current Status

The frontend application is **complete and fully functional on mock data**.

- **Frontend Readiness:** 100% of screens, subflows, modal dialogs, status badges, and tab bars are implemented, responsive, and strictly typed.
- **Data Layer Architecture:** All UI components interact exclusively with abstract service repository interfaces (`src/services/interfaces/`). No screen makes direct HTTP requests or touches raw storage.
- **Mock Implementations:** Repository interfaces are currently backed by in-memory mock repositories (`src/services/mock/`) that simulate realistic asynchronous network latency (100–300ms) and state mutations.
- **State Persistence:** User identity, active session status, role selection, locale preferences, and saved favorites persist across app reloads via Zustand backed by `AsyncStorage`.
- **Query Cache:** Server-state synchronization, pagination caching, and optimistic cache invalidation are orchestrated by `@tanstack/react-query` (v5).
- **Backend Hand-Off Requirement:** Swapping the mock repositories with real REST or GraphQL clients requires **zero modifications to UI components or route screens**. Implementing the backend requires only fulfilling the repository interfaces defined in `src/services/interfaces/`.

---

## 3. Tech Stack

| Technology | Exact Version | Purpose |
|---|---|---|
| **Expo SDK** | `~58.0.26` | Universal mobile application runtime and build tooling |
| **React** | `19.3.0` | Declarative UI rendering framework |
| **React Native** | `0.88.1` | Native mobile cross-platform component framework |
| **Expo Router** | `~58.0.32` | File-based typed routing and navigation |
| **TypeScript** | `~6.0.3` | Strict static type checking (`strict: true`) |
| **TanStack Query** | `^5.108.0` | Asynchronous server-state management, cache invalidation |
| **Zustand** | `^5.1.0` | Minimalist client-side global state management |
| **AsyncStorage** | `2.2.0` | Persistent key-value storage on native and web |
| **Zod** | `^4.6.7` | Runtime schema validation for forms and inputs |
| **Expo Location** | `~58.0.22` | GPS coordinates and reverse geocoding |
| **Expo Haptics** | `~58.0.8` | Physical haptic feedback on interactive controls |
| **Expo Notifications** | `~58.1.9` | Push notifications and local scheduled alerts |
| **React Native Web** | `^0.21.4` | Responsive browser execution and DOM rendering |
| **Vector Icons** | `^15.0.2` | Ionicons and MaterialCommunityIcons icon sets |

---

## 4. Repository Map

```
charge_pk_app/
├── .env.example                       # Client environment variables template
├── app.json                           # Expo application manifest, deep links, permissions
├── package.json                       # Dependencies, versions, and automation scripts
├── tsconfig.json                      # Strict TypeScript compiler options with @/* alias
├── README.md                          # Repository setup, run commands, and overview
├── CONTEXT.md                         # This file: definitive architecture and handoff spec
├── assets/                            # Brand logos, splash screens, and adaptive icons
│   ├── icon.png
│   ├── splash-icon.png
│   └── adaptive-icon.png
├── docs/                              # Project audits, reports, and QA captures
│   ├── AUDIT.md                       # Architecture audit documentation
│   ├── CLEANUP_REPORT.md              # Phase A diagnostic and hygiene report
│   ├── FINAL_QA_REPORT.md             # End-to-end QA validation findings
│   ├── FRONTEND_STATUS.md             # Component inventory and verification matrix
│   ├── HARDENING_REPORT.md            # Security and compliance hardening audit
│   └── cleanup-check/                 # Headless Chrome visual verification screenshots
├── scripts/                           # Headless screenshot and verification utilities
│   ├── capture_cleanup_check.py
│   ├── capture_e2e_flows.py
│   └── verify_context_spec.py
├── stitch_designs/                    # High-fidelity UI design artifacts
│   ├── README.md                      # Provenance documentation for Google Stitch exports
│   └── screens/                       # Exported design references
└── src/
    ├── app/                           # Expo Router file-system routes
    │   ├── _layout.tsx                # Root layout, providers, error boundary, offline banner
    │   ├── index.tsx                  # Root redirection handler
    │   ├── notifications.tsx          # User notifications center
    │   ├── settings.tsx               # App preferences and account management
    │   ├── support.tsx                # Customer helpline, WhatsApp, dispute links
    │   ├── (auth)/                    # Authentication & onboarding flow
    │   │   ├── _layout.tsx
    │   │   ├── splash.tsx
    │   │   ├── language.tsx           # English / Urdu locale selector
    │   │   ├── welcome.tsx
    │   │   ├── login.tsx              # +92 Phone MSISDN entry
    │   │   ├── otp.tsx                # 6-digit SMS OTP verification
    │   │   ├── profile-setup.tsx      # User name, city, avatar
    │   │   ├── role-selection.tsx     # Driver, Host, or Both selector
    │   │   ├── terms.tsx
    │   │   └── privacy.tsx
    │   ├── (driver)/                  # Driver operational portal
    │   │   ├── _layout.tsx
    │   │   └── (tabs)/
    │   │       ├── _layout.tsx        # Driver bottom navigation tabs
    │   │       ├── explore.tsx        # Charger search, interactive map, filters
    │   │       ├── bookings.tsx       # Driver bookings management
    │   │       ├── charge.tsx         # Real-time charging session telemetry
    │   │       ├── garage.tsx         # My EV vehicles catalog
    │   │       └── profile.tsx        # Driver account settings & role switch
    │   ├── (host)/                    # Host operational portal
    │   │   ├── _layout.tsx
    │   │   ├── wizard.tsx             # 8-step charger onboarding wizard
    │   │   ├── verification.tsx       # 7-state host KYC document review
    │   │   └── (tabs)/
    │   │       ├── _layout.tsx        # Host bottom navigation tabs
    │   │       ├── dashboard.tsx      # Revenue metrics, pending requests, quick actions
    │   │       ├── bookings.tsx       # Host booking requests (approve/reject/expire)
    │   │       ├── chargers.tsx       # Host charger listings, availability toggle
    │   │       └── profile.tsx        # Host payout accounts, banking, role switch
    │   ├── booking/
    │   │   └── [id].tsx               # Detailed booking management & receipt modal
    │   ├── charger/
    │   │   └── [id].tsx               # Full charger details, reviews, booking modal
    │   ├── chat/
    │   │   └── [id].tsx               # In-app host-driver booking chat
    │   └── legal/                     # Regulatory terms, privacy, host agreement
    │       ├── driver-guidelines.tsx
    │       ├── host-agreement.tsx
    │       ├── privacy.tsx
    │       └── terms.tsx
    ├── components/                    # High-level feature components & modals
    │   ├── BookingModal.tsx           # Slot picker, vehicle selection, fee breakdown
    │   ├── ErrorBoundary.tsx          # Global crash handler with recovery actions
    │   ├── Header.tsx                 # Standardized top app bar with role indicators
    │   ├── HostDetailModal.tsx        # Host profile and trust score bottom sheet
    │   ├── InteractiveMap.tsx         # Phone map: react-native-maps (Apple Maps iOS, Google Maps Android)
    │   ├── InteractiveMap.web.tsx     # Web map: MapLibre GL + OpenStreetMap tiles (OpenFreeMap)
    │   ├── map/                       # Shared map types and marker designs (pins, clusters, location dot)
    │   ├── OfflineBanner.tsx          # Network status detection banner
    │   ├── ReceiptModal.tsx           # Printable PDF-style charging receipt
    │   ├── ReportDisputeModal.tsx     # Dispute filing modal with photo upload
    │   └── ui/                        # Atomic design system component kit
    │       ├── Avatar.tsx
    │       ├── Badge.tsx
    │       ├── BottomSheet.tsx
    │       ├── Button.tsx
    │       ├── Card.tsx
    │       ├── Chip.tsx
    │       ├── EmptyState.tsx
    │       ├── ErrorState.tsx
    │       ├── Input.tsx
    │       ├── ListItem.tsx
    │       ├── Modal.tsx
    │       ├── PhoneInput.tsx
    │       ├── Rating.tsx
    │       ├── Select.tsx
    │       ├── Skeleton.tsx
    │       ├── Stepper.tsx
    │       └── Toast.tsx
    ├── config/                        # Runtime environment & communication constants
    │   ├── contact.ts                 # Support channels, helplines, WhatsApp desk
    │   └── env.ts                     # Environment variable validation & accessors
    ├── data/                          # Seed records for mock data layer
    │   └── mockData.ts
    ├── hooks/                         # Typed TanStack Query & lifecycle hooks
    │   ├── useActiveSession.ts
    │   ├── useBookings.ts
    │   ├── useChargers.ts
    │   ├── useChat.ts
    │   ├── useDisputes.ts
    │   ├── useHostDashboard.ts
    │   ├── usePayouts.ts
    │   ├── useUserLocation.ts
    │   └── useVehicles.ts
    ├── locales/                       # Internationalization dictionaries & RTL
    │   ├── en.ts                      # English dictionary
    │   ├── ur.ts                      # Urdu Nastaliq dictionary
    │   └── i18n.ts                    # Translation resolver and RTL helpers
    ├── screens/                       # Core screen container components
    │   ├── BookingsScreen.tsx
    │   ├── ChargingSessionScreen.tsx
    │   ├── ExploreScreen.tsx
    │   ├── HostBookingsScreen.tsx
    │   ├── HostChargersScreen.tsx
    │   ├── HostDashboardScreen.tsx
    │   ├── HostProfileScreen.tsx
    │   ├── MyVehiclesScreen.tsx
    │   └── ProfileScreen.tsx
    ├── services/                      # Abstract data layer and mock implementations
    │   ├── draftService.ts            # Persistent charger wizard draft storage
    │   ├── index.ts                   # Service registry and singleton exports
    │   ├── notificationService.ts     # Push notification handler and triggers
    │   ├── queryClient.ts             # Global TanStack QueryClient instance
    │   ├── interfaces/                # Strict repository TypeScript interfaces
    │   │   ├── AuthRepository.ts
    │   │   ├── BookingRepository.ts
    │   │   ├── ChargerRepository.ts
    │   │   ├── ChatRepository.ts
    │   │   ├── DisputeRepository.ts
    │   │   ├── PayoutRepository.ts
    │   │   ├── SessionRepository.ts
    │   │   └── VehicleRepository.ts
    │   └── mock/                      # In-memory mock repositories
    │       ├── MockAuthRepository.ts
    │       ├── MockBookingRepository.ts
    │       ├── MockChargerRepository.ts
    │       ├── MockChatRepository.ts
    │       ├── MockDisputeRepository.ts
    │       ├── MockPayoutRepository.ts
    │       ├── MockSessionRepository.ts
    │       └── MockVehicleRepository.ts
    ├── store/                         # Zustand global state store
    │   └── appStore.ts
    ├── theme.ts                       # Design tokens: palette, typography, spacing
    ├── types.ts                       # Core domain entities, types, currency utilities
    └── utils/                         # Helper utilities
        ├── haptics.ts                 # Haptic feedback triggers
        ├── phoneValidator.ts          # Pakistani +92 MSISDN validator & formatter
        └── wizardValidation.ts        # Zod schemas for host listing wizard steps
```

---

## 5. Navigation Map

Expo Router manages routing via directory hierarchy in `src/app/`.

### Entry & Redirection Flow
1. App launches at `src/app/index.tsx`.
2. Checks Zustand store `useAppStore`:
   - If `hasCompletedOnboarding === false` -> redirects to `/(auth)/language`.
   - If `user === null` -> redirects to `/(auth)/welcome`.
   - If `user !== null`:
     - If `activeRole === 'host'` -> redirects to `/(host)/(tabs)/dashboard`.
     - If `activeRole === 'driver'` -> redirects to `/(driver)/(tabs)/explore`.

### Route Hierarchies & Deep Links

```
/                                       -> Entry redirect (index.tsx)
/(auth)
├── /language                           -> Language selection (en / ur)
├── /welcome                            -> Value proposition carousel
├── /login                              -> +92 Phone number input
├── /otp                                -> 6-digit OTP verification code
├── /profile-setup                      -> Full name, city, avatar picker
├── /role-selection                     -> Role assignment (driver / host / both)
├── /terms                              -> Terms of service
└── /privacy                            -> Privacy policy
/(driver)/(tabs)
├── /explore                            -> Map & list search with quick filters
├── /bookings                           -> Upcoming, past, and cancelled bookings
├── /charge                             -> Active live charging session telemetry
├── /garage                             -> Vehicle list & default car selection
└── /profile                            -> Driver profile, wallet, role switch
/(host)/(tabs)
├── /dashboard                          -> Host revenue stats, urgent requests, tips
├── /bookings                           -> Booking request management (approve/reject)
├── /chargers                           -> Charger hardware listings & toggle
└── /profile                            -> Host banking, payouts, verification, role switch
/(host)
├── /wizard                             -> 8-step charger registration flow
└── /verification                       -> Host KYC document status (7 states)
/charger/[id]                           -> Public charger details, host profile, reviews
/booking/[id]                           -> Booking status, unlock code, directions, invoice
/chat/[id]                              -> 1-on-1 booking communication channel
/notifications                          -> Notification list (bookings, sessions, payouts)
/settings                               -> App settings, language toggle, notifications
/support                                -> Helpline call, WhatsApp desk, dispute ticket
/legal
├── /driver-guidelines                  -> Operational charging standards
├── /host-agreement                     -> Hosting terms and commission structure
├── /privacy                            -> Full data privacy policy
└── /terms                              -> Platform legal conditions
```

---

## 6. Screen Inventory

| Route Path | Screen / Container | Role | Repositories / Hooks Called | Store Access |
|---|---|---|---|---|
| `/(auth)/language` | `src/app/(auth)/language.tsx` | All | None | `setLanguage` |
| `/(auth)/login` | `src/app/(auth)/login.tsx` | All | `authRepository.requestOtp` | `setTempAuth` |
| `/(auth)/otp` | `src/app/(auth)/otp.tsx` | All | `authRepository.verifyOtp` | `setUser`, `setToken`, `setTempAuth` |
| `/(auth)/profile-setup` | `src/app/(auth)/profile-setup.tsx` | All | `authRepository.completeProfile` | `setUser` |
| `/(auth)/role-selection` | `src/app/(auth)/role-selection.tsx` | All | `authRepository.setUserRoles` | `setUser`, `setActiveRole`, `setHasCompletedOnboarding` |
| `/(driver)/(tabs)/explore` | `src/screens/ExploreScreen.tsx` | Driver | `useChargers`, `useVehicles` | `favorites`, `toggleFavorite`, `user` |
| `/(driver)/(tabs)/bookings`| `src/screens/BookingsScreen.tsx` | Driver | `useBookings` (role: driver) | `user` |
| `/(driver)/(tabs)/charge` | `src/screens/ChargingSessionScreen.tsx` | Driver | `useActiveSession` | `user`, `activeSessionId`, `setActiveSessionId` |
| `/(driver)/(tabs)/garage` | `src/screens/MyVehiclesScreen.tsx` | Driver | `useVehicles` | `user` |
| `/(driver)/(tabs)/profile` | `src/screens/ProfileScreen.tsx` | Driver | `useVehicles`, `useBookings` | `user`, `switchActiveRole`, `logout` |
| `/(host)/(tabs)/dashboard` | `src/screens/HostDashboardScreen.tsx` | Host | `useHostDashboard` | `user` |
| `/(host)/(tabs)/bookings` | `src/screens/HostBookingsScreen.tsx` | Host | `useBookings` (role: host) | `user` |
| `/(host)/(tabs)/chargers` | `src/screens/HostChargersScreen.tsx` | Host | `useChargers` (host chargers) | `user` |
| `/(host)/(tabs)/profile` | `src/screens/HostProfileScreen.tsx` | Host | `usePayouts` | `user`, `switchActiveRole`, `logout` |
| `/(host)/wizard` | `src/app/(host)/wizard.tsx` | Host | `chargerRepository.createCharger` | `user` |
| `/(host)/verification` | `src/app/(host)/verification.tsx` | Host | `draftService` | `user` |
| `/charger/[id]` | `src/app/charger/[id].tsx` | Driver | `useCharger`, `useVehicles` | `user`, `favorites`, `toggleFavorite` |
| `/booking/[id]` | `src/app/booking/[id].tsx` | Driver/Host | `useBooking`, `bookingRepository.cancelBooking` | `user`, `activeRole` |
| `/chat/[id]` | `src/app/chat/[id].tsx` | Driver/Host | `useChat` | `user`, `activeRole` |
| `/notifications` | `src/app/notifications.tsx` | All | `notificationService` | `user` |
| `/settings` | `src/app/settings.tsx` | All | `authRepository.updateProfile` | `user`, `language`, `setLanguage`, `logout` |
| `/support` | `src/app/support.tsx` | All | `useDisputes` | `user` |

---

## 7. Design System & UI Kit

Tokens are centralized in `src/theme.ts`.

### Color Palette
- **Primary / EV Brand:**
  - `primary`: `#10B981` (Emerald green - energy, success, primary CTA)
  - `primaryDark`: `#047857` (Deep emerald - pressed states, dark headers)
  - `primaryLight`: `#A7F3D0` (Mint - subtle accents, active chips)
- **Surfaces & Backgrounds:**
  - `background`: `#0F172A` (Slate 900 - dark theme root container)
  - `surface`: `#1E293B` (Slate 800 - cards, modals, sheets)
  - `surfaceElevated`: `#334155` (Slate 700 - elevated badges, dropdowns)
- **Accents & Telemetry:**
  - `solar`: `#F59E0B` (Amber - solar net-metering indicators, warnings)
  - `charging`: `#3B82F6` (Electric blue - active session telemetry, live charge pulses)
  - `danger`: `#EF4444` (Rose red - errors, cancellations, emergency stop)
  - `text`: `#F8FAFC` (Off-white - high-contrast typography)
  - `textSecondary`: `#94A3B8` (Slate 400 - captions, labels, metadata)

### Typography & Spacing
- Standard scale: `xs` (10px), `sm` (12px), `base` (14px), `md` (16px), `lg` (18px), `xl` (20px), `2xl` (24px), `3xl` (30px).
- Spacing scale: `xs` (4px), `sm` (8px), `md` (12px), `lg` (16px), `xl` (24px), `2xl` (32px).
- Border radius: `sm` (6px), `md` (10px), `lg` (16px), `xl` (24px), `full` (9999px).

### Reusable UI Kit (`src/components/ui/`)
All atomic components support consistent states (default, hover/pressed, disabled, loading, error):
- **`Button.tsx`**: Variants: `primary`, `secondary`, `outline`, `ghost`, `danger`. Supports `loading` spinner and icon slots.
- **`Input.tsx`**: Text field with floating label, left/right icon slots, error message display.
- **`PhoneInput.tsx`**: Specialized Pakistani mobile number input with hardcoded `+92` country code prefix and 10-digit validation.
- **`Card.tsx`**: Elevated surface container with customizable padding, border, and pressable handler.
- **`Badge.tsx`**: Status indicator with semantic variants (`success`, `warning`, `danger`, `info`, `solar`).
- **`Chip.tsx`**: Filter and selection token with toggle states and optional close icon.
- **`BottomSheet.tsx`**: Slide-up modal sheet with drag handle, backdrop blur, and dismiss gestures.
- **`Modal.tsx`**: Centered dialog modal for critical confirmations and alerts.
- **`Select.tsx`**: Dropdown select sheet for connector types, cities, and time slots.
- **`Stepper.tsx`**: Number increment/decrement control with minimum/maximum boundaries.
- **`Toast.tsx`**: Non-blocking toast notification banner for transient success/error feedback.
- **`Avatar.tsx`**: User and host avatar image with fallback initials.
- **`Rating.tsx`**: Interactive and read-only 5-star rating display with review counters.
- **`Skeleton.tsx`**: Shimmering placeholder box for loading states.
- **`EmptyState.tsx`**: Standard empty list placeholder with illustration icon, title, description, and action button.
- **`ErrorState.tsx`**: Standard error recovery widget with retry callback.
- **`ListItem.tsx`**: Reusable settings or navigation row with icon, title, subtitle, and chevron.

### Internationalization & RTL
- Supported Locales: English (`en`) and Urdu (`ur`).
- Dictionaries: `src/locales/en.ts` and `src/locales/ur.ts`.
- Resolver: `src/locales/i18n.ts` provides `t(key)` helper.
- RTL Flip: Switching to Urdu sets `I18nManager.isRTL = true` and updates text direction. On native platforms, a one-time app reload is recommended by React Native for complete layout mirroring.

---

## 8. State Management

The application separates state into **client persistent state** (Zustand) and **asynchronous server state** (TanStack Query).

### Client State: Zustand Store (`src/store/appStore.ts`)
Persisted via `zustand/middleware/persist` into `AsyncStorage`:

```typescript
interface AppState {
  user: UserProfile | null;
  token: string | null;
  activeRole: UserRole; // 'driver' | 'host'
  language: 'en' | 'ur';
  hasCompletedOnboarding: boolean;
  favorites: string[]; // List of charger IDs
  activeSessionId: string | null;
  tempAuth: TempAuthState | null;

  // Actions
  setUser: (user: UserProfile | null) => void;
  setToken: (token: string | null) => void;
  setActiveRole: (role: UserRole) => void;
  switchActiveRole: (role: UserRole) => boolean;
  addRole: (role: UserRole) => void;
  toggleRole: () => void;
  setLanguage: (lang: 'en' | 'ur') => void;
  setHasCompletedOnboarding: (val: boolean) => void;
  setTempAuth: (temp: TempAuthState | null) => void;
  toggleFavorite: (chargerId: string) => void;
  setActiveSessionId: (sessionId: string | null) => void;
  logout: () => void;
}
```

### Server State: TanStack Query (`src/services/queryClient.ts`)
Default configuration: `staleTime: 1000 * 60 * 2` (2 minutes), `retry: 2`.

Standard Query Keys:
- `['chargers', filters]`: Charger listings matching search/filter params
- `['charger', id]`: Single charger details and host profile
- `['host-chargers', hostId]`: Chargers owned by a specific host
- `['bookings', userId, role]`: Bookings list for active role (`driver` or `host`)
- `['booking', id]`: Booking detail by ID
- `['vehicles', userId]`: Registered EV vehicles for a user
- `['vehicle', id]`: Vehicle detail by ID
- `['active-session', userId]`: Live telemetry for current charging session
- `['payout-summary', hostId]`: Host financial balance and payout ledger
- `['chat-messages', bookingId]`: Real-time chat messages for a booking
- `['disputes', userId]`: Disputes submitted by a user

---

## 9. Data Layer & BACKEND CONTRACT

Every repository interface in `src/services/interfaces/` constitutes a binding contract for backend implementation.

### 1. `IAuthRepository` (`src/services/interfaces/AuthRepository.ts`)

```typescript
export interface IAuthRepository {
  requestOtp(phone: string): Promise<OtpRequestResult>;
  verifyOtp(phone: string, otp: string): Promise<VerifyOtpResult>;
  completeProfile(userId: string, data: CompleteProfileInput): Promise<UserProfile>;
  setUserRoles(userId: string, roles: UserRole[], activeRole: UserRole): Promise<UserProfile>;
  getCurrentUser(): Promise<UserProfile | null>;
  updateProfile(userId: string, updates: Partial<UserProfile>): Promise<UserProfile>;
  logout(): Promise<void>;
  login(phone: string, otp: string): Promise<{ user: UserProfile; token: string }>;
}
```

- `requestOtp(phone)`: Accepts `+92XXXXXXXXXX`. Backend sends 6-digit SMS code.
  - Expected Response: `{ success: true, message: "Code sent", expiresInSeconds: 60, devCode?: string }`.
- `verifyOtp(phone, otp)`: Validates 6-digit code.
  - Expected Response: `{ user: UserProfile | null, token: string, isNewUser: boolean }`.
- `completeProfile(userId, data)`: Sets initial name, city, and optional avatar for new user.
- `setUserRoles(userId, roles, activeRole)`: Configures user's active and allowed roles (`['driver']`, `['host']`, or `['driver', 'host']`).

### 2. `IBookingRepository` (`src/services/interfaces/BookingRepository.ts`)

```typescript
export interface CancelBookingResult {
  booking: Booking;
  refundPaisa: number;
  refundPercent: number;
  refundNotice: string;
}

export interface IBookingRepository {
  getBookings(userId: string, role: 'driver' | 'host'): Promise<Booking[]>;
  getBookingById(id: string): Promise<Booking | null>;
  createBooking(booking: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>): Promise<Booking>;
  updateBookingStatus(
    id: string,
    status: BookingStatus,
    extra?: { cancelReason?: string; gateCode?: string; exactAddress?: string }
  ): Promise<Booking>;
  cancelBooking(id: string, reason: string): Promise<CancelBookingResult>;
  addReview(bookingId: string, rating: number, comment: string): Promise<Booking>;
}
```

- `createBooking`: Validates slot conflicts and reserves booking.
  - Initial status: `approved` if charger `instantBook === true`; otherwise `pending`.
  - Exact address and gate code MUST remain hidden from the driver until the booking is `approved` AND starts within 2 hours (then also during and after the session).
  - Drivers with 3 late cancellations (after the address showed) or no-shows in 30 days book by request only, even on instant-book chargers.
- `cancelBooking`: Enforces cancellation penalty window:
  - > 24 hours prior: 100% refund.
  - 2 to 24 hours prior: 50% refund.
  - < 2 hours prior: 0% refund.

### 3. `IChargerRepository` (`src/services/interfaces/ChargerRepository.ts`)

```typescript
export interface ChargerFilter {
  city?: string;
  connectorType?: string;
  compatibleConnector?: string;
  minPowerKw?: number;
  maxPricePaisa?: number;
  isSolar?: boolean;
  availableOnly?: boolean;
  verifiedOnly?: boolean;
  access24_7?: boolean;
  isM2Corridor?: boolean;
  search?: string;
}

export interface IChargerRepository {
  getChargers(filters?: ChargerFilter): Promise<HostCharger[]>;
  getChargerById(id: string): Promise<HostCharger | null>;
  createCharger(charger: Omit<HostCharger, 'id' | 'createdAt' | 'updatedAt'>): Promise<HostCharger>;
  updateCharger(id: string, updates: Partial<HostCharger>): Promise<HostCharger>;
  getHostChargers(hostId: string): Promise<HostCharger[]>;
  toggleChargerAvailability(id: string): Promise<HostCharger>;
  toggleBlockDate(chargerId: string, date: string): Promise<string[]>;
  addReviewReply(chargerId: string, reviewId: string, replyText: string): Promise<HostCharger>;
}
```

### 4. `ISessionRepository` (`src/services/interfaces/SessionRepository.ts`)

```typescript
export interface ISessionRepository {
  getActiveSession(userId: string): Promise<ChargingSession | null>;
  startSession(params: {
    bookingId?: string;
    chargerId: string;
    chargerName: string;
    hostName: string;
    driverId: string;
    vehicleName: string;
    ratePerKwhPaisa: number;
    solarPercentage?: number;
    powerKw: number;
  }): Promise<ChargingSession>;
  stopSession(sessionId: string): Promise<{ session: ChargingSession; invoicePaisa: number }>;
  simulateTick(sessionId: string): Promise<ChargingSession | null>;
}
```

- Handles live energy delivery metrics: duration, accumulated kWh, current kW, voltage, amperage, battery SoC percentage, and accumulated cost in paisa.

### 5. `IVehicleRepository` (`src/services/interfaces/VehicleRepository.ts`)

```typescript
export interface IVehicleRepository {
  getVehicles(userId: string): Promise<EVVehicle[]>;
  getVehicleById(id: string): Promise<EVVehicle | null>;
  addVehicle(vehicle: Omit<EVVehicle, 'id' | 'createdAt'>): Promise<EVVehicle>;
  updateVehicle(id: string, updates: Partial<EVVehicle>): Promise<EVVehicle>;
  setDefaultVehicle(userId: string, vehicleId: string): Promise<void>;
  deleteVehicle(id: string): Promise<void>;
}
```

### 6. `IPayoutRepository` (`src/services/interfaces/PayoutRepository.ts`)

```typescript
export interface IPayoutRepository {
  getPayoutSummary(hostId: string): Promise<PayoutSummary>;
  updatePayoutAccount(hostId: string, account: PayoutAccount): Promise<PayoutAccount>;
  requestPayout(hostId: string, amountPaisa: number): Promise<PayoutRecord>;
}
```

### 7. `IChatRepository` (`src/services/interfaces/ChatRepository.ts`)

```typescript
export interface IChatRepository {
  getMessages(bookingId: string): Promise<ChatMessage[]>;
  sendMessage(
    bookingId: string,
    senderId: string,
    senderName: string,
    senderRole: UserRole,
    text: string
  ): Promise<ChatMessage>;
  markAsRead(bookingId: string, userId: string): Promise<void>;
}
```

### 8. `IDisputeRepository` (`src/services/interfaces/DisputeRepository.ts`)

```typescript
export interface IDisputeRepository {
  createDispute(
    report: Omit<DisputeReport, 'id' | 'status' | 'createdAt'>
  ): Promise<DisputeReport>;
  getDisputes(userId: string): Promise<DisputeReport[]>;
}
```

### Step-by-Step Backend Adapter Swap Guide
Services move from mocks to the real API one at a time. `auth` is done (`ApiAuthRepository`); follow it for the rest:
1. Add an implementation in `src/services/api/` (e.g. `ApiBookingRepository.ts`) that calls `apiRequest()` from `src/services/api/httpClient.ts`. Never call `fetch` anywhere else: the client attaches tokens, refreshes them one at a time, and signs the user out if the server ends the session.
2. Implement the interface from `src/services/interfaces/`, validating responses with the Zod schemas in `@charge-pk/shared`. Ignore any userId/hostId/driverId arguments: the server takes identity from the token.
3. In `src/services/index.ts`, choose the implementation with `isApiService('<name>')`:
   ```typescript
   export const bookingRepository: IBookingRepository = isApiService('bookings')
     ? new ApiBookingRepository()
     : new MockBookingRepository();
   ```
4. Add the name to `EXPO_PUBLIC_API_SERVICES` to switch it on.
4. No screen or component code needs to be modified.

---

## 10. Domain Model

Centralized in `src/types.ts`.

### Integer Paisa Monetary Standard
To prevent IEEE-754 floating-point rounding errors in financial transactions:
- **Rule:** All monetary fields are strictly represented as 64-bit integer **paisa** ($1\text{ PKR} = 100\text{ paisa}$).
- Example: Rs. 65.00/kWh is stored as `6500` paisa; Rs. 150.00 idle fee is stored as `15000` paisa.
- Utility Functions:
  - `paisaToPkr(paisa: number): number` -> returns floating PKR (`paisa / 100`)
  - `pkrToPaisa(pkr: number): number` -> returns integer paisa (`Math.round(pkr * 100)`)
  - `formatPaisa(paisa: number, includeCurrency = true): string` -> returns formatted string (e.g. `₨ 1,250.00`)

### Timestamps & Localization
- **Storage:** All database and wire timestamps are ISO-8601 UTC strings (`YYYY-MM-DDTHH:mm:ss.sssZ`).
- **Display:** Converted at rendering to Pakistan Standard Time (`Asia/Karachi`, UTC+5).

### Core Entities Summary
- `UserProfile`: `id`, `name`, `email?`, `phone` (+92 MSISDN), `avatar?`, `city?`, `roles` (`['driver'] | ['host'] | ['driver', 'host']`), `activeRole`, `raastId?`, `bankIban?`, `bankTitle?`, `createdAt`.
- `HostCharger`: `id`, `name`, `hostName`, `hostId`, `avatar`, `address` (fuzzed), `city`, `distanceKm`, `rating`, `reviewCount`, `connectorType`, `powerKw`, `ratePerKwhPaisa`, `unattendedFeePaisa`, `available`, `status`, `isSolarNetMetered?`, `solarPercentage?`, `powerGrid?`, `acceptedPayments`, `isM2MotorwayCorridor?`, `amenities?`, `description`, `parkingInfo`, `isVerified`, `coordinates`, `exactAddress?` (masked), `gateCode?` (masked), `instantBook?`, `bufferMinutes?`, `reviewsList?`.
- `Booking`: `id`, `chargerId`, `chargerName`, `hostId`, `hostName`, `address`, `exactAddress?`, `gateCode?`, `driverId`, `vehicleId`, `vehicleName`, `date`, `startTime`, `endTime`, `durationHours`, `estimatedKwh`, `ratePerKwhPaisa`, `chargerFeePaisa?`, `platformFeePaisa?`, `totalCostPaisa`, `refundPaisa?`, `cancelReason?`, `status`, `paymentMethod`, `isRecurring`.
- `ChargingSession`: `id`, `bookingId?`, `chargerId`, `chargerName`, `hostName`, `driverId`, `vehicleName`, `startedAt`, `durationSeconds`, `energyKwh`, `targetKwh`, `currentPowerKw`, `batteryPercentage`, `currentCostPaisa`, `ratePerKwhPaisa`, `solarPercentage?`, `voltageVolts?`, `amperageAmps?`, `gridFrequencyHz?`, `status`.
- `EVVehicle`: `id`, `userId`, `make`, `model`, `batteryKwh`, `connectorType`, `plateNumber`, `isDefault`, `estimatedRangeKm`, `createdAt`.
- `PayoutSummary`: `availableBalancePaisa`, `pendingBalancePaisa`, `totalPaidPaisa`, `grossEarnedPaisa`, `commissionDeductedPaisa`, `payoutAccount`, `history`.
- `DisputeReport`: `id`, `bookingId?`, `chargerId?`, `reportedByUserId`, `reason` (`DisputeReason`), `description`, `photos`, `contactPhone`, `status`, `resolutionNote?`, `createdAt`.

---

## 11. Status State Machines

### 1. Booking Status Transitions
```
                [Driver Creates Booking]
                           │
             ┌─────────────┴─────────────┐
             ▼                           ▼
      (Instant Book)             (Manual Request)
             │                           │
             ▼                           ▼
       [ approved ]                [ pending ]
             │                           │
             ├───────────────┬───────────┴───────────┐
             │               ▼                       ▼
             │         [ rejected ]            [ cancelled ]
             ▼
        [ active ]  (Session Initiated)
             │
             ├───────────────────────────┐
             ▼                           ▼
       [ completed ]                [ disputed ]
```
- Driver cannot view `exactAddress` or `gateCode` until the booking is `approved` and starts within 2 hours, or is `active`.
- After `completed`, the side that did not enter the end reading confirms the meter readings or reports a problem; they stand after 24 hours unless the energy is more than the charger could deliver in that time. The host can withdraw a session's earnings only once its readings are confirmed and no report about it is open.
- Chat channel is unlocked only while status is `approved` or `active`.
- If driver fails to show within 45 minutes of `startTime`, host may transition booking to `no_show`.

### 2. Charger Listing & Verification State Machine
```
   [Host Drafts in Wizard]
             │
             ▼
        [ draft ]
             │ (Submit)
             ▼
      [ submitted ]
             │ (Admin Pick-up)
             ▼
      [ in_review ]
             │
    ┌────────┼───────────────────────────┐
    ▼        ▼                           ▼
[ approved ] [ changes_requested ] [ rejected ]
    │                │
    ▼                ▼
[ suspended ]    [ submitted ] (Re-submit)
```
- Verification covers: CNIC front/back, selfie with CNIC, electricity utility bill (verifying loadsanction and solar net-metering status), landlord NOC (if rented), charger nameplate photo, and breaker/earthing photo.

---

## 12. Business Rules (The Laws of Charge.pk)

1. **Platform Fee Structure:**
   - Platform commission is 12% (`COMMISSION_RATE = 0.12`).
   - Platform fee is calculated on gross charging fees:
     $$\text{platformFeePaisa} = \text{chargerFeePaisa} \times 0.12$$
     $$\text{hostNetEarningsPaisa} = \text{chargerFeePaisa} \times 0.88$$
2. **Buffer Interval Rule:**
   - A mandatory buffer (default 15 minutes, configurable up to 30 minutes) must be reserved between consecutive bookings on the same charger to accommodate cable coiling, vehicle maneuvering, and minor delays.
3. **Address & Access Code Masking:**
   - Prior to booking confirmation (`approved` status), drivers are only provided with the city, neighborhood area, and approximate GPS coordinates (fuzzed by $\approx 500\text{m}$).
   - `exactAddress`, street number, house number, access instructions, and `gateCode` are strictly masked and only delivered in the API payload of confirmed bookings, from 2 hours before the start.
4. **Cancellation & Refund Schedule:**
   - Cancellation $> 24$ hours prior to `startTime`: 100% refund of total cost.
   - Cancellation between 2 and 24 hours prior to `startTime`: 50% refund; remaining 50% distributed to host as compensation.
   - Cancellation $< 2$ hours prior to `startTime` or `no_show`: 0% refund.
5. **Overstay Penalty:**
   - If a vehicle remains plugged in or blocks the charging bay beyond the booked end time (plus a 15-minute grace period), the host's `unattendedFeePaisa` is billed per hour in 15-minute increments.
6. **Chat Authorization:**
   - Chat is exclusively authorized between the assigned driver and host of an active or approved booking. Once a booking is completed or cancelled, chat becomes read-only after 24 hours.

---

## 13. Expected Integrations

When connecting the frontend to live third-party services:

1. **Authentication & SMS Gateway:**
   - Pakistani MSISDNs (`+92 3XX XXXXXXX`).
   - Integrate SMS gateway (e.g., Twilio, Infobip, or local Pakistani aggregators: Jazz, Telenor, or Zong Enterprise SMS APIs) for 6-digit OTP delivery.
2. **Digital Payments & Payouts:**
   - **Raast (State Bank of Pakistan):** Real-time P2P/P2M payment settlement via Raast ID (mobile number / IBAN).
   - **Mobile Wallets:** JazzCash and EasyPaisa merchant APIs for in-app wallet debits.
   - **Card Rails:** PayFast, 1Link, or Stripe (international cards).
3. **Maps & Geolocation:**
   - The map is real (see section 20, item 1). Release Android builds need `GOOGLE_MAPS_ANDROID_API_KEY` (see `apps/mobile/app.config.js`).
   - Still to add: address search (geocoding) and driving directions to a booked charger.
4. **Push Notifications:**
   - Firebase Cloud Messaging (FCM) via `expo-notifications`.
   - Triggers: Booking requests, approvals, 15-minute departure warnings, chat messages, payout releases.
5. **KYC Document Storage:**
   - Encrypted AWS S3 or GCP Cloud Storage buckets with customer-managed encryption keys (SSE-KMS).
   - Direct-to-S3 uploads via presigned URLs for CNIC scans and utility bills.

---

## 14. Environment & Configuration

Client environment variables are declared in `.env.example` and accessed via `src/config/env.ts`.

| Variable | Type | Allowed Values | Production Default | Description |
|---|---|---|---|---|
| `EXPO_PUBLIC_APP_ENV` | String | `development`, `staging`, `production` | `production` | Deployment runtime tier |
| `EXPO_PUBLIC_API_URL` | String | URL | `https://api.charge.pk/v1` | Production backend API gateway |
| `EXPO_PUBLIC_MAP_STYLE_URL` | String | MapLibre style URL | OpenFreeMap `positron` | Web map style, light theme (phones use Apple/Google Maps) |
| `EXPO_PUBLIC_MAP_STYLE_URL_DARK` | String | MapLibre style URL | OpenFreeMap `dark` | Web map style, dark theme |

### Development OTP Security Gating (removed December 2026: there is no demo code; codes come from the API)
The dev OTP bypass (`123456`) and the "Dev Code: 123456" visual chip in `src/app/(auth)/otp.tsx` are strictly gated by `isDevOtpAllowed()` in `src/config/env.ts`:
```typescript
export const isDevOtpAllowed = (): boolean => {
  return typeof __DEV__ !== 'undefined' && __DEV__ && ENV.ENABLE_DEV_OTP;
};
```
In any production build or whenever `EXPO_PUBLIC_ENABLE_DEV_OTP !== 'true'`, the bypass code is completely disabled and the chip is hidden.

---

## 15. Security & Privacy Notes

1. **KYC Document Isolation:**
   - Host CNIC images (front/back) and utility bills contain sensitive National Identity Data.
   - These documents must NEVER be stored in public buckets.
   - Backend APIs must only issue time-limited (15-minute) presigned GET URLs for admin verification desks.
2. **PII and Exact Geolocation Protection:**
   - The public explore endpoint (`GET /v1/chargers`) must NEVER return `exactAddress`, street numbers, or host phone numbers.
   - Coordinates returned in search results should be jittered/fuzzed by $\approx 500\text{m}$.
   - Exact addresses are delivered only via `GET /v1/bookings/:id` after the host has accepted the booking.
3. **No Embedded Secrets:**
   - The Expo mobile bundle contains no private API keys, database credentials, or secret signing keys.
   - All `EXPO_PUBLIC_*` variables are public by design.

---

## 16. Mock Data Inventory

Seed records are defined in `src/data/mockData.ts`:

- **Chargers (`INITIAL_CHARGERS`):** 8 realistic Pakistani locations:
  1. `charger-1`: "DHA Phase 5 Solar Haven" (Lahore) - 22 kW Type 2, 85% Solar, Rs. 65.00/kWh
  2. `charger-2`: "Gulberg III Fast Charge" (Lahore) - 50 kW CCS 2, Grid-tied, Rs. 95.00/kWh
  3. `charger-3`: "F-7/2 Diplomatic Enclave Point" (Islamabad) - 11 kW Type 2, 100% Solar, Rs. 70.00/kWh
  4. `charger-4`: "Clifton Block 4 Executive Station" (Karachi) - 22 kW Type 2, Rs. 75.00/kWh
  5. `charger-5`: "DHA Phase 6 Sea View Station" (Karachi) - 60 kW CCS 2, Rs. 90.00/kWh
  6. `charger-m2-1`: "Bhera Rest Area M2 Solar Bay" (M2 Motorway) - 120 kW CCS 2 & Type 2, Rs. 110.00/kWh
  7. `charger-m2-2`: "Kalar Kahar Interchange Stop" (M2 Motorway) - 22 kW Type 2, Rs. 80.00/kWh
  8. `charger-6`: "Hayatabad Phase 3 Station" (Peshawar) - 7 kW Type 2, Rs. 60.00/kWh
- **Vehicles (`INITIAL_VEHICLES`):**
  - BYD Atto 3 (60.5 kWh, Type 2 / CCS 2, default)
  - MG ZS EV (51.1 kWh, Type 2 / CCS 2)
  - Deepal S07 (66.8 kWh, Type 2)
- **Bookings (`INITIAL_BOOKINGS`):**
  - `bk-101`: Approved booking on `charger-1` (DHA Phase 5, Lahore), today 14:00–16:00
  - `bk-102`: Pending request on `charger-2` (Gulberg III)
  - `bk-103`: Completed past booking with receipt and review
  - `bk-104`: Cancelled booking showing refund notice
- **Active Session (`INITIAL_ACTIVE_SESSION`):**
  - Live session simulation: 18.4 kWh delivered, 324V voltage, 48A current, 50.1Hz frequency, 85% solar mix.

---

## 17. Quality Status

- **Static Type Check:**
  - Command: `npx tsc --noEmit`
  - Result: Code 0 (0 errors)
- **Expo Configuration Doctor:**
  - Command: `npx expo-doctor`
  - Result: 20/20 checks passed without warnings
- **Production Web Compilation:**
  - Command: `NODE_ENV=production EXPO_PUBLIC_APP_ENV=production npx expo export --platform web`
  - Result: Successfully exported 40 route bundles in `dist/`
  - Bundle Size: 7.0MB total `dist/` (JavaScript web runtime: 2.9MB; shared bundle `__common`: 771KB)
- **Verified Mobile Viewports:**
  - Standard Mobile: iPhone 14/15 Pro ($390 \times 844$)
  - Android Device: Pixel 7 ($412 \times 915$)
  - Visual verification captures saved in `docs/cleanup-check/`.

---

## 18. Cleanup Log

During the final preparation pass (Phase A), the following refactoring and sanitization operations were executed:

1. **Third-Party Asset Purge:**
   - Removed 324 extracted legacy PNG icon files from `assets/icons/` (totaling ~2.5MB). Replaced entirely with `@expo/vector-icons`.
   - Sanitized all references in `docs/` to ensure Charge.pk is an independent design.
2. **Deduplication:**
   - Deleted redundant `context.md` symlink in favor of canonical `CONTEXT.md`.
   - Deleted duplicate translation JSON files (`src/locales/en.json`, `src/locales/ur.json`), standardizing on typed TypeScript modules `en.ts` and `ur.ts`.
3. **Dead Code Removal:**
   - Deleted unused component `src/components/NotificationsModal.tsx` (superseded by `src/app/notifications.tsx`).
   - Deleted unused component `src/components/TabBar.tsx` (superseded by Expo Router tabs).
   - Deleted dead placeholder route `src/app/(auth)/register.tsx`.
   - Deleted legacy monolithic root files `App.tsx` and `index.ts` from prior bare React Native setup.
4. **Import Path Consistency:**
   - Standardized 40+ relative imports (`../types`, `../theme`, `../components/ui`) to use the `@/` path alias.
5. **Tooling & Compiler Fixes:**
   - Fixed `tsconfig.json`: removed invalid `"ignoreDeprecations": "6.0"` that caused IDE diagnostics errors.
   - Added `typecheck`, `doctor`, `export:web`, `lint`, and `format` scripts to `package.json`.
6. **Type Safety Improvements:**
   - Replaced non-null assertions (`!`) in `src/hooks/useActiveSession.ts` and `src/services/mock/MockChargerRepository.ts` with optional chaining and safe fallback values.

---

## 19. NOT YET BUILT Checklist

The following items are outside the frontend scope and must be implemented by the backend engineering team:

- [ ] **Production Backend Services:**
  - [ ] REST API endpoints conforming to `src/services/interfaces/`
  - [x] PostgreSQL / PostGIS database schema migrations (`apps/api/src/db/migrations`)
  - [x] Spatial queries for charger radius search (`ST_DWithin`, nearest first): `GET /v1/chargers`
  - [x] Charger listings with staff review, approximate public location and edit locks (`apps/api/README.md`)
- [ ] **Authentication & SMS:**
  - [ ] SMS Gateway integration for Pakistan (+92 MSISDNs)
  - [x] JWT authentication, token refresh, and session revocation
  - [x] Rate-limiting on OTP requests (maximum 3 requests per 10 minutes per IP/MSISDN)
- [ ] **Financial Settlement Engine:**
  - [ ] Raast P2M / P2P API integration for host payouts
  - [ ] JazzCash and EasyPaisa merchant payment callbacks
  - [ ] Automated 12% commission withholding calculation
  - [ ] Daily automated host payout batch settlement job
- [ ] **Real-time Telemetry & Messaging:**
  - [ ] WebSocket / Socket.io gateway for live charging session telemetry (`voltage`, `current`, `kWh`, `cost`)
  - [ ] WebSocket gateway for 1-on-1 booking chat
- [ ] **Hardware & Smart Charging (OCPP):**
  - [ ] OCPP 1.6J / 2.0.1 WebSocket server for smart chargers (starting/stopping sessions, reading meter values)
- [ ] **Storage Infrastructure:**
  - [ ] S3 / GCS presigned URL generation endpoint for KYC documents and charger photos
  - [ ] Server-side image resizing and EXIF GPS metadata verification

---

## 20. Open Decisions

1. **Maps (decided):**
   - Phones: `react-native-maps` in `src/components/InteractiveMap.tsx`. Apple Maps on iOS (free, no key) and Google Maps on Android (Maps SDK for Android). Both work in Expo Go with no setup.
   - Release Android builds: create a key with only "Maps SDK for Android" enabled, restricted to package `pk.charge.app` and the Play signing SHA-1, and set it as the EAS environment variable `GOOGLE_MAPS_ANDROID_API_KEY` (read by `apps/mobile/app.config.js`). Never commit it.
   - Web: MapLibre GL (`src/components/InteractiveMap.web.tsx`) with OpenFreeMap's free OpenStreetMap tiles: no key, no usage limits, attribution shown on the map. MapLibre's tile worker is served from our own origin (`apps/mobile/scripts/copy-map-worker.js`, run by `metro.config.js`).
   - Later, if needed: self-host the tiles (Protomaps / OpenFreeMap on our own storage) by changing `EXPO_PUBLIC_MAP_STYLE_URL`; no code change.
   - Both engines take the same props and `MapHandle`, so screens never know which one they use.
2. **Pakistani SMS Provider:**
   - Selection between international SMS gateways (Twilio, Infobip) vs local Pakistani aggregators (Jazz/Telenor/Zong) based on delivery rates and PTA compliance.
3. **KYC Document Retention Policy:**
   - Formulate compliance retention schedule for National Identity Cards (CNIC) and electricity bills following verification approval or rejection.

---

## 21. Rules for the Next AI Assistant

Any AI assistant reading this repository to implement backend services or frontend integrations MUST follow these rules:

1. **Respect the Abstract Data Layer:**
   - NEVER import mock repositories directly into UI components or screens.
   - NEVER add network `fetch` or `axios` calls directly inside screens.
   - ALL network calls belong inside service implementations implementing the interfaces in `src/services/interfaces/`.
2. **Maintain the Integer Paisa Standard:**
   - NEVER store or transfer currency amounts as floating-point PKR.
   - ALWAYS serialize and deserialize money as integer paisa ($1\text{ PKR} = 100\text{ paisa}$).
   - Use `paisaToPkr` and `pkrToPaisa` from `src/types.ts`.
3. **Preserve Expo Router Conventions:**
   - Files inside `src/app/` are exclusively routes and navigators. Non-route components belong in `src/components/`, hooks in `src/hooks/`, logic in `src/services/` or `src/utils/`.
4. **Strict Type Safety:**
   - Maintain 0 TypeScript errors. Always run `npx tsc --noEmit` before proposing code changes.
   - Do NOT use non-null assertions (`!`) or uncontrolled `any` casts.
5. **Security Gating:**
   - NEVER remove the `__DEV__` check from `isDevOtpAllowed()` in `src/config/env.ts`. Production OTP bypass must remain impossible.


<!-- VERIFICATION LOG
Verification run timestamp: 2026-11-24T22:57:00+05:00
Script: scripts/verify_context_spec.py
Status: PASS (0 mismatches)

Summary:
- Verified active paths on disk: 43 (0 missing)
- Verified domain types in src/types.ts: 27 / 27 (0 missing)
- Verified repository methods across 8 interfaces: 40 (0 missing)

All repository methods, active file paths, and domain types strictly match current repository state.
-->

# Charge.pk Codebase Cleanup & Diagnostic Report (Phase A)

**Role:** Senior Engineer / Release QA  
**Scope:** Frontend Repo (`charge_pk_app` / `Charge.pk`)  
**Date:** November 24, 2026  
**Status:** Diagnosis Complete  

---

## 1. Diagnostic Findings Table

| # | Item / Artifact | Path | Reason / Origin | Proposed Action | Risk Level |
|---|---|---|---|---|:---:|
| **1** | **Legacy Third-Party Icons** | `assets/icons/` (324 `.png` files) | Extracted Titanium Alloy icons from Co Charger (`com.jemtx.cochargerdroid`). Unused by React Native frontend (app uses `@expo/vector-icons`). | Delete entire `assets/icons/` folder and remove references in documentation. | **Low** (Zero imports in `src/`) |
| **2** | **Third-Party App References** | `docs/AUDIT.md`, `CONTEXT.md` | Contains references to `com.jemtx.cochargerdroid`, `Co Charger`, `libti.cloak.so`, Appcelerator Titanium Alloy MVC, and decompiled controllers. | Remove reverse-engineering references and replace with independent domain descriptions. | **Low** |
| **3** | **Duplicate Context File** | `context.md` | Symlink to `CONTEXT.md`. Creates case-collision issues on macOS/Windows and confuses search tools. | Delete `context.md` symlink; retain canonical `CONTEXT.md`. | **Low** |
| **4** | **Duplicate Locale JSON Files** | `src/locales/en.json`, `src/locales/ur.json` | Exact duplicates of TypeScript modules `en.ts` and `ur.ts`. `i18n.ts` exclusively imports `en.ts` and `ur.ts`. | Delete unimported `.json` files. | **Low** |
| **5** | **Dead Component: NotificationsModal** | `src/components/NotificationsModal.tsx` | Orphaned modal component. Notifications are fully handled by the dedicated screen `src/app/notifications.tsx`. | Delete `NotificationsModal.tsx`. | **Low** |
| **6** | **Dead Component: TabBar** | `src/components/TabBar.tsx` | Custom tab bar replaced by Expo Router's native tab navigator in `(tabs)/_layout.tsx`. | Delete `TabBar.tsx`. | **Low** |
| **7** | **Dead Route: Register** | `src/app/(auth)/register.tsx` | Placeholder screen that only links back to `/login`. Auth is phone + OTP + profile setup. | Delete `src/app/(auth)/register.tsx`. | **Low** |
| **8** | **Production Console Logging** | `src/hooks/useUserLocation.ts:52` | Raw `console.log` on GPS fallback to Lahore. | Remove or wrap in `__DEV__`. | **Low** |
| **9** | **Stale / Informal TODOs** | `src/config/contact.ts:27, 28` | Stale informal comments (`// TODO: Verify MX records...`). | Rewrite in standardized format: `// TODO(backend): Verify MX records for production support email`. | **Low** |
| **10** | **Undocumented Environment Variables** | `.env.example` | Missing `EXPO_PUBLIC_COMMISSION_RATE` and `EXPO_PUBLIC_ENABLE_DEV_OTP` which are actively used in `src/config/env.ts`. | Add variables with clear documentation and safe production defaults to `.env.example`. | **Low** |
| **11** | **Relative Import Inconsistency** | `src/screens/*.tsx`, `src/components/*.tsx` | 40+ occurrences of `../types`, `../theme`, `../components/ui` instead of `@/` path alias. | Standardize to `@/` alias across all screens and components. | **Low** |
| **12** | **Missing package.json Scripts** | `package.json` | Lacks standardized scripts for `typecheck`, `lint`, `format`, `export:web`, `doctor`. | Add full suite of utility and release scripts to `package.json`. | **Low** |
| **13** | **Missing Project README** | `README.md` | Repo root lacks `README.md` explaining installation, running, testing, and architecture. | Create concise, professional `README.md`. | **Low** |
| **14** | **Unclear Design Asset Provenance** | `stitch_designs/` | Real Google Stitch exports (`screen_1`, `screen_2`, `screen_3`) mixed with template screenshots without provenance documentation. | Add `stitch_designs/README.md` clarifying origins. | **Low** |
| **15** | **Unused Dependency: react-native-maps** | `package.json` | Installed (`1.29.11`) but not imported in `src/` (`InteractiveMap.tsx` handles vector mapping). | Keep in `package.json` for future native build support; document in "Needs human decision". | **Medium** |
| **16** | **Type Safety: Non-Null Assertions** | `src/hooks/useActiveSession.ts:22`, `MockChargerRepository.ts:15,33,37` | Non-null assertions (`!`) on query data and optional filter properties. | Replace with optional chaining (`?.`) or safe default values. | **Low** |
| **17** | **Type Safety: Unchecked `any` Casts** | `src/app/(host)/wizard.tsx`, `Skeleton.tsx` | `(draft as any)[key]`, `width as any` for DimensionValue. | Document safe casts and replace where possible with `keyof ChargerListingDraft`. | **Low** |


## 2. Actions Taken (Phase A2 Execution)

The following changes were executed to sanitize and harden the codebase:

1. **Third-Party & Unused Asset Purge:**
   - Deleted all 324 extracted PNG icon files from `assets/icons/` (~2.5 MB). The application uses vector icons (`@expo/vector-icons/Ionicons` and `@expo/vector-icons/MaterialCommunityIcons`) exclusively.
   - Cleaned `docs/AUDIT.md` to remove legacy reverse-engineering logs and decompilation traces.

2. **Deduplication & Dead Code Removal:**
   - Deleted `context.md` symlink (retaining canonical uppercase `CONTEXT.md`).
   - Deleted duplicate translation files `src/locales/en.json` and `src/locales/ur.json` (the application uses typed modules `en.ts` and `ur.ts`).
   - Deleted orphaned component `src/components/NotificationsModal.tsx` (superseded by `src/app/notifications.tsx`).
   - Deleted orphaned component `src/components/TabBar.tsx` (superseded by Expo Router tabs).
   - Deleted dead placeholder route `src/app/(auth)/register.tsx`.
   - Deleted legacy root entry points `App.tsx` and `index.ts` (vestiges from prior bare React Native setup; Expo Router uses `"main": "expo-router/entry"` in `package.json`).

3. **Compiler & Tooling Health:**
   - Removed invalid `"ignoreDeprecations": "6.0"` from `tsconfig.json` which caused VS Code / Antigravity IDE schema validation errors.
   - Added release scripts to `package.json`: `typecheck` (`tsc --noEmit`), `doctor` (`expo-doctor`), `export:web` (`expo export --platform web`), `lint` (`expo lint`), `format` (`prettier --write`).
   - Documented `EXPO_PUBLIC_COMMISSION_RATE` and `EXPO_PUBLIC_ENABLE_DEV_OTP` in `.env.example`.

4. **Code Quality & Architecture Hygiene:**
   - Standardized 40+ relative imports (`../types`, `../theme`, `../components/ui`) to use the `@/` path alias.
   - Removed raw `console.log` from `src/hooks/useUserLocation.ts`.
   - Standardized backend action comments in `src/config/contact.ts` to `// TODO(backend): ...`.
   - Eliminated unsafe non-null assertions (`!`) in `src/hooks/useActiveSession.ts` and `src/services/mock/MockChargerRepository.ts`.
   - Created `README.md` at repo root with setup, architecture, and validation instructions.
   - Created `stitch_designs/README.md` clarifying provenance between Google Stitch exports and project screen designs.

5. **Visual & Build Verification:**
   - `npx tsc --noEmit`: 0 errors.
   - `npx expo-doctor`: 20/20 checks passed.
   - Production web export (`expo export --platform web`): 40 route bundles created in `dist/` with 0 errors.
   - Captured 6 representative verification screenshots in `docs/cleanup-check/` (Explore, Booking Modal, Active Charge, Host Wizard, Role Switch, Urdu).

---

## 3. Needs Human Decision

The following items involve architectural or product decisions that require stakeholder / backend engineer review:

1. **`react-native-maps` Dependency vs Vector Mock:**
   - **Current State:** `react-native-maps` (v1.29.11) is installed in `package.json`. In the current frontend, `src/components/InteractiveMap.tsx` provides a responsive SVG/CSS interactive map for web and Expo Go preview without requiring native Google/Apple Maps API keys.
   - **Decision:** Keep `react-native-maps` and configure Google Maps API keys in `app.json` for custom development builds (EAS), or switch to an alternate mapping provider (e.g. Mapbox / MapLibre).

2. **Pakistani SMS OTP Gateway Selection:**
   - **Current State:** Auth uses mock OTP verification (`MockAuthRepository.ts`), gated in development by `EXPO_PUBLIC_ENABLE_DEV_OTP=true` and `__DEV__`.
   - **Decision:** Select production SMS provider for Pakistan (+92 MSISDN): Twilio, Infobip, or local Pakistani aggregators (Jazz/Telenor/Zong enterprise SMS gateway).

3. **CNIC & Document KYC Storage:**
   - **Current State:** Host verification documents (CNIC front/back, electricity bill) upload to mock storage URI strings.
   - **Decision:** Define encrypted cloud object storage (e.g. AWS S3 with KMS or GCP Cloud Storage with customer-managed keys) and retention policy compliant with local privacy regulations.

---

## 4. Remaining Risks

1. **Native Maps on Native Builds:**
   - Because web and Expo Go use `InteractiveMap.tsx`, full native map interactions (native gesture panning, Apple Maps on iOS) require a development build (`npx expo run:ios` or `npx expo run:android`).

2. **Offline Transaction Sync:**
   - Local state is persisted via Zustand (`AsyncStorage`). Complex multi-device booking conflict resolution and charging session disconnects must be handled idempotently by backend transaction locks.

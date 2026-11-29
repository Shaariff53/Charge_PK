# Charge.pk Design Assets Provenance

This directory stores the visual design reference assets for the Charge.pk mobile application.

## 1. Authentic Google Stitch Exports
The three foundational anchor screens were directly exported from Google Stitch with Pakistan Emerald (`#0D5C3A`), Solar Amber (`#B45309`), and Slate neutral tokens:
- **`screen_1_explore.png`**: Driver explore discovery screen (search, filter chips, map toggle, charger card).
- **`screen_2_live_charge.png`**: Live active charging telemetry screen (battery SOC ring, 4-quadrant metrics, clean energy ratio, financial petrol savings counter).
- **`screen_3_host_dashboard.png`**: Host command center (revenue card, charger availability switch, pending booking requests with net payout breakdown).

## 2. Derived Design System Screens
Screens 4 through 17 were generated using high-fidelity HTML/CSS templates matching the exact design tokens, typography, and corner radii of the Google Stitch system:
- **`screen_04_phone_login_otp.png`**: Pakistani mobile phone login (+92) and 6-digit OTP verification.
- **`screen_05_role_choice.png`**: Host vs Driver dual-role onboarding selection.
- **`screen_06_host_wizard.png`**: 9-step host listing wizard with progress tracker.
- **`screen_07_document_upload.png`**: CNIC, utility bill, and electrical earthing document capture.
- **`screen_08_verification_status.png`**: Host verification lifecycle state center.
- **`screen_09_charger_detail.png`**: Public charger profile with tariffs, amenities, and security badges.
- **`screen_10_booking_slot_picker.png`**: Date and Asia/Karachi time slot reservation with buffer awareness.
- **`screen_11_booking_confirmation.png`**: Booking confirmation and gate pass clearance screen.
- **`screen_12_receipt.png`**: Post-charge settled receipt in integer paisa / PKR.
- **`screen_13_review.png`**: 1–5 star driver review and host reply interface.
- **`screen_14_chat.png`**: In-app encrypted host/driver messaging.
- **`screen_15_notifications.png`**: Activity feed for booking approvals, payouts, and system alerts.
- **`screen_16_my_vehicles.png`**: Driver garage EV management (battery kWh, connector specs).
- **`screen_17_profile.png`**: User profile, Raast ID management, and language settings.

## 3. HTML Templates (`screens/`)
The raw standalone HTML template sources used to render screens 04–17 are stored in `screens/` (`04_phone_login_otp.html` through `17_profile.html`).

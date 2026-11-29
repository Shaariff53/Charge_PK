import subprocess
import os
import time

VIEWPORTS = [
    (320, 640),
    (360, 800),
    (390, 844),
    (430, 932),
    (768, 1024),
    (1280, 800),
]

SCREENS = [
    ("explore", "http://localhost:8081/(driver)/(tabs)/explore"),
    ("charge", "http://localhost:8081/(driver)/(tabs)/charge"),
    ("bookings", "http://localhost:8081/(driver)/(tabs)/bookings"),
    ("garage", "http://localhost:8081/(driver)/(tabs)/garage"),
    ("host-dashboard", "http://localhost:8081/(host)/(tabs)/dashboard"),
    ("host-bookings", "http://localhost:8081/(host)/(tabs)/bookings"),
    ("host-chargers", "http://localhost:8081/(host)/(tabs)/chargers"),
    ("host-profile", "http://localhost:8081/(host)/(tabs)/profile"),
    ("auth-language", "http://localhost:8081/(auth)/language"),
    ("auth-welcome", "http://localhost:8081/(auth)/welcome"),
    ("auth-login", "http://localhost:8081/(auth)/login"),
    ("auth-otp", "http://localhost:8081/(auth)/otp"),
    ("auth-role", "http://localhost:8081/(auth)/role-selection"),
    ("auth-profile", "http://localhost:8081/(auth)/profile-setup"),
    ("host-wizard", "http://localhost:8081/(host)/wizard"),
    ("host-verification", "http://localhost:8081/(host)/verification"),
    ("charger-detail", "http://localhost:8081/charger/charger-1"),
    ("booking-detail", "http://localhost:8081/booking/bk-101"),
    ("notifications", "http://localhost:8081/notifications"),
    ("support", "http://localhost:8081/support"),
    ("settings", "http://localhost:8081/settings"),
    ("legal-terms", "http://localhost:8081/legal/terms"),
]

OUT_DIR = os.path.abspath("docs/qa-screens-after")
os.makedirs(OUT_DIR, exist_ok=True)

for name, url in SCREENS:
    for w, h in VIEWPORTS:
        out_file = os.path.join(OUT_DIR, f"{name}-{w}x{h}.png")
        if os.path.exists(out_file) and os.path.getsize(out_file) > 10000:
            continue
        cmd = [
            "google-chrome",
            "--headless",
            "--disable-gpu",
            "--no-sandbox",
            f"--virtual-time-budget=2500",
            f"--window-size={w},{h}",
            f"--screenshot={out_file}",
            url,
        ]
        try:
            subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=12)
        except Exception as e:
            print(f"Error capturing {name} at {w}x{h}: {e}")
print("Finished screen capture pass for qa-screens-after.")

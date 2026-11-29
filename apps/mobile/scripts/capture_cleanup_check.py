import subprocess
import os

OUT_DIR = os.path.abspath("docs/cleanup-check")
os.makedirs(OUT_DIR, exist_ok=True)

TARGETS = [
    ("01_explore.png", "http://localhost:8081/(driver)/(tabs)/explore"),
    ("02_booking_modal.png", "http://localhost:8081/booking/bk-101"),
    ("03_active_charge.png", "http://localhost:8081/(driver)/(tabs)/charge"),
    ("04_host_wizard.png", "http://localhost:8081/(host)/wizard"),
    ("05_role_switch.png", "http://localhost:8081/role-selection"),
    ("06_urdu.png", "http://localhost:8081/(auth)/language"),
]

for filename, url in TARGETS:
    out_path = os.path.join(OUT_DIR, filename)
    cmd = [
        "google-chrome",
        "--headless",
        "--disable-gpu",
        "--no-sandbox",
        "--virtual-time-budget=3000",
        "--window-size=390,844",
        f"--screenshot={out_path}",
        url,
    ]
    try:
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
        print(f"Captured {filename}")
    except Exception as e:
        print(f"Error {filename}: {e}")

print("Cleanup check captures complete.")

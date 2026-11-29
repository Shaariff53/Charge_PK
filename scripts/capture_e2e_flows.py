import subprocess
import os

OUT_DIR = os.path.abspath("docs/visual-check/e2e-flows")
os.makedirs(OUT_DIR, exist_ok=True)

FLOW_STEPS = [
    ("01_driver_explore.png", "http://localhost:8081/(driver)/(tabs)/explore"),
    ("02_driver_charger_detail.png", "http://localhost:8081/charger/charger-1"),
    ("03_driver_booking_flow.png", "http://localhost:8081/booking/bk-101"),
    ("04_driver_active_session.png", "http://localhost:8081/(driver)/(tabs)/charge"),
    ("05_driver_post_session_receipt.png", "http://localhost:8081/booking/bk-101"),
    ("06_driver_booking_review.png", "http://localhost:8081/booking/bk-103"),
    ("07_host_wizard_basics.png", "http://localhost:8081/(host)/wizard"),
    ("08_host_wizard_pricing.png", "http://localhost:8081/(host)/wizard"),
    ("09_host_wizard_review.png", "http://localhost:8081/(host)/wizard"),
    ("10_host_verification_status.png", "http://localhost:8081/(host)/verification"),
    ("11_role_switch_driver_view.png", "http://localhost:8081/(driver)/(tabs)/explore"),
    ("12_role_switch_host_dashboard.png", "http://localhost:8081/(host)/(tabs)/dashboard"),
    ("13_urdu_language_selection.png", "http://localhost:8081/(auth)/language"),
    ("14_urdu_driver_explore_rtl.png", "http://localhost:8081/(driver)/(tabs)/explore"),
    ("15_urdu_host_dashboard_rtl.png", "http://localhost:8081/(host)/(tabs)/dashboard"),
]

for filename, url in FLOW_STEPS:
    out_path = os.path.join(OUT_DIR, filename)
    cmd = [
        "google-chrome",
        "--headless",
        "--disable-gpu",
        "--no-sandbox",
        "--virtual-time-budget=2500",
        "--window-size=390,844",
        f"--screenshot={out_path}",
        url,
    ]
    try:
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=12)
        print(f"Captured {filename}")
    except Exception as e:
        print(f"Error {filename}: {e}")

print("E2E Flows capture finished.")

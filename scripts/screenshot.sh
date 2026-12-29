#!/usr/bin/env bash
# Capture docs screenshots with headless Chrome. Usage: ./scripts/screenshot.sh [base-url]
set -euo pipefail
BASE="${1:-http://localhost:3500}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/docs/screenshots"
PROFILE="$(mktemp -d)"
CHROME="${CHROME:-google-chrome}"
mkdir -p "$OUT"

warm() {
  "$CHROME" --headless=new --disable-gpu --no-sandbox --user-data-dir="$PROFILE" \
    --window-size=900,700 --virtual-time-budget=3000 --screenshot=/tmp/_warm.png \
    "$BASE/login/demo/$1" 2>/dev/null
}

shot() {
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --force-device-scale-factor=1 --virtual-time-budget=9000 \
    --user-data-dir="$PROFILE" --window-size="$2,$3" \
    --screenshot="$OUT/$1.png" "$4" 2>/dev/null
  echo "saved $OUT/$1.png"
}

shot 01-landing 1440 1180 "$BASE/"
shot 02-login 1440 980 "$BASE/login"
warm admin
shot 03-dashboard 1440 1000 "$BASE/app"
shot 04-shipments 1440 1100 "$BASE/app/shipments"
shot 05-shipment 1440 1100 "$BASE/app/shipment/1"
shot 06-dispatch 1440 1050 "$BASE/app/dispatch"
shot 07-driver-app 1440 1000 "$BASE/app/driver-app"
shot 08-tracking 1440 1050 "$BASE/app/tracking"
shot 09-pod 1440 1050 "$BASE/app/pod"
shot 10-cash 1440 1050 "$BASE/app/cash"
shot 11-fleet 1440 1100 "$BASE/app/fleet"
shot 12-customers 1440 1050 "$BASE/app/customers"
shot 13-reports 1440 1100 "$BASE/app/reports"
shot 14-admin 1440 1050 "$BASE/app/admin"
shot 15-mobile-driver 460 900 "$BASE/m/driver"
shot 16-mobile-customer 460 900 "$BASE/m/customer"
shot 20-w768 768 1100 "$BASE/"
shot 21-w1024 1024 1000 "$BASE/"
shot 22-w1920 1920 1000 "$BASE/"
rm -rf "$PROFILE"

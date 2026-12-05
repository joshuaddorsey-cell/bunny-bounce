#!/usr/bin/env bash
set -euo pipefail

device="$1"
label="$2"
log="$label-launch.log"
mkdir -p build/screenshots
xcrun simctl boot "$device"
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" build/simulator/Build/Products/Debug-iphonesimulator/App.app
SIMCTL_CHILD_BUNNY_VERIFY=1 xcrun simctl launch --console "$device" com.josh.bunnybounce > "$log" 2>&1 &
launch_pid=$!
cleanup() {
  kill "$launch_pid" >/dev/null 2>&1 || true
  xcrun simctl shutdown "$device" >/dev/null 2>&1 || true
}
trap cleanup EXIT

# A fresh simulator can spend several minutes preparing its first app launch.
# Require the app's rendered DOM signal instead of assuming a fixed delay is enough.
wait_for() {
  local signal="$1"
  for attempt in $(seq 1 60); do
    if grep -q "$signal" "$log"; then return 0; fi
    if ! kill -0 "$launch_pid" 2>/dev/null; then break; fi
    sleep 5
  done
  cat "$log"
  xcrun simctl io "$device" screenshot "build/screenshots/$label-failure.png" || true
  echo "Simulator did not produce required signal: $signal" >&2
  return 1
}

wait_for 'BUNNY_READY 1'
xcrun simctl io "$device" screenshot "build/screenshots/$label-launch.png"
wait_for 'BUNNY_PLAY Optional() ERROR nil'
xcrun simctl io "$device" screenshot "build/screenshots/$label-game.png"
cat "$log"
xcrun simctl spawn "$device" launchctl list | grep com.josh.bunnybounce

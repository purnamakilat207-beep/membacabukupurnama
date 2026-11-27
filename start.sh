#!/usr/bin/env bash
# Start Membaca Buku Purnama (if needed) and open it in the browser.
set -u

DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${PURNAMA_PORT:-8000}"
HOST="membacabukupurnama.localhost"
URL="http://${HOST}:${PORT}/"
LOG="/tmp/membaca-buku-purnama.log"

if ! curl -fsS --max-time 1 "http://127.0.0.1:${PORT}/api/info" >/dev/null 2>&1; then
  PURNAMA_PORT="$PORT" nohup python3 "$DIR/server.py" >>"$LOG" 2>&1 &
  for _ in $(seq 1 40); do
    if curl -fsS --max-time 1 "http://127.0.0.1:${PORT}/api/info" >/dev/null 2>&1; then
      break
    fi
    sleep 0.25
  done
fi

if ! curl -fsS --max-time 1 "http://127.0.0.1:${PORT}/api/info" >/dev/null 2>&1; then
  if command -v notify-send >/dev/null 2>&1; then
    notify-send "Membaca Buku Purnama" "Server gagal dinyalakan. Cek $LOG"
  fi
  exit 1
fi

BROWSER=""
for candidate in brave brave-browser chromium google-chrome-stable; do
  if command -v "$candidate" >/dev/null 2>&1; then
    BROWSER="$candidate"
    break
  fi
done

SANDBOX=""
if [ "$(id -u)" -eq 0 ]; then
  SANDBOX="--no-sandbox"
fi

if [ -n "$BROWSER" ]; then
  nohup "$BROWSER" $SANDBOX --new-window "$URL" >/dev/null 2>&1 &
else
  nohup xdg-open "$URL" >/dev/null 2>&1 &
fi

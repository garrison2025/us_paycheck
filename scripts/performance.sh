#!/usr/bin/env bash
set -euo pipefail
port=8878
python3 -m http.server "$port" --bind 127.0.0.1 --directory dist > /tmp/studio-http.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT

# Wait up to 10s for the local static server to become ready
ready=0
for _ in $(seq 1 20); do
  if curl -fsS --max-time 2 "http://127.0.0.1:$port/" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 0.5
done
if [ "$ready" -ne 1 ]; then
  echo "Local HTTP server failed to start on port $port" >&2
  cat /tmp/studio-http.log >&2 || true
  exit 1
fi

mkdir -p /tmp/studio-lh
CHROME_FLAGS="--headless=new --no-sandbox --disable-dev-shm-usage --disable-gpu --disable-software-rasterizer --no-first-run --no-default-browser-check"

for route in / /paycheck-calculator/texas/ /paycheck-calculator/north-carolina/; do
  report="/tmp/studio-lh/${route//\//_}.json"
  passed=0
  for attempt in 1 2 3; do
    rm -f "$report"
    if lighthouse "http://127.0.0.1:$port$route" \
      --chrome-flags="$CHROME_FLAGS" \
      --only-categories=performance \
      --throttling-method=provided \
      --output=json \
      --output-path="$report" \
      --quiet; then
      if node --input-type=module - "$report" <<'JS'
import fs from 'node:fs';
const {audits,finalUrl,categories} = JSON.parse(fs.readFileSync(process.argv[2]));
const lcp = audits['largest-contentful-paint'].numericValue;
const cls = audits['cumulative-layout-shift'].numericValue;
console.log(finalUrl, {score:categories.performance.score, lcp, cls});
if (!(lcp > 0 && lcp < 1200 && cls === 0 && audits['network-requests'].details.items[0].statusCode === 200)) process.exit(1);
JS
      then
        passed=1
        break
      fi
    else
      echo "Lighthouse attempt $attempt failed for $route; cleaning up Chrome and retrying..." >&2
    fi
    pkill -f "chrome.*headless" 2>/dev/null || true
    sleep 2
  done
  if [ "$passed" -ne 1 ]; then
    echo "Lighthouse failed after 3 attempts for $route" >&2
    exit 1
  fi
done

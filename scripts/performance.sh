#!/usr/bin/env bash
set -euo pipefail
port=8878
python3 -m http.server "$port" --bind 127.0.0.1 --directory dist > /tmp/studio-http.log 2>&1 &
server=$!
trap 'kill "$server"' EXIT
mkdir -p /tmp/studio-lh
for route in / /paycheck-calculator/texas/ /paycheck-calculator/north-carolina/; do
  report="/tmp/studio-lh/${route//\//_}.json"
  for attempt in 1 2 3; do
    lighthouse "http://127.0.0.1:$port$route" --chrome-flags="--headless --no-sandbox --disable-dev-shm-usage --disable-gpu" \
      --only-categories=performance --throttling-method=provided --output=json --output-path="$report" --quiet
    if node --input-type=module - "$report" <<'JS'
import fs from 'node:fs';
const {audits,finalUrl,categories} = JSON.parse(fs.readFileSync(process.argv[2]));
const lcp = audits['largest-contentful-paint'].numericValue;
const cls = audits['cumulative-layout-shift'].numericValue;
console.log(finalUrl, {score:categories.performance.score, lcp, cls});
if (!(lcp > 0 && lcp < 1200 && cls === 0 && audits['network-requests'].details.items[0].statusCode === 200)) process.exit(1);
JS
    then break; fi
    if [ "$attempt" = 3 ]; then exit 1; fi
  done
done

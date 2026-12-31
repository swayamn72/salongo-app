# Runs the browser tests side by side. Usage: bash test/all.sh [screenshot folder]
cd "$(dirname "$0")/.."; out="${1:-$(mktemp -d)}"; mkdir -p "$out"
curl -sf -m 20 -X POST "${APP_URL:-http://localhost:8090}/test/reset" || { echo 'Start ../standin/start.sh first.'; exit 1; }
for t in browse book account tryon welcome sheet; do timeout 100 node test/$t.mjs "$out/$t" > "$out/$t.log" 2>&1 & done; wait
tail -n 25 "$out"/*.log; ! grep -L PASSED "$out"/*.log | grep .

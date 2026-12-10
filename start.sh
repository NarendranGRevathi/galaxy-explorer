#!/usr/bin/env bash
# Start (or restart) Milky Way Explorer.  Usage:  bash start.sh        (port 3000)
#                                                  PORT=8080 bash start.sh
cd "$(dirname "$0")" || exit 1
PORT="${PORT:-3000}"

if ! command -v node >/dev/null 2>&1; then echo "❌ Node.js is not installed on this machine."; exit 1; fi

# Stop an older copy if one is running (it is fine if none is).
pkill -f "node proxy.mjs" 2>/dev/null || true
sleep 1

# Start in the background, detached from this terminal, so it keeps running after you close it.
PORT="$PORT" setsid nohup node proxy.mjs > server.log 2>&1 < /dev/null &

# Check that it answers.
for i in 1 2 3 4 5 6 7 8 9 10; do
  sleep 1
  if node -e "fetch('http://localhost:$PORT/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
    echo "✅ Milky Way Explorer is running on port $PORT"
    exit 0
  fi
done
echo "❌ The server did not start. Last lines of server.log:"
tail -n 20 server.log
exit 1

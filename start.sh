#!/bin/sh
set -e

cd /app/backend
PYTHONPATH=/app/backend python3 -m uvicorn app.main:app --host 127.0.0.1 --port ${BACKEND_PORT:-8001} &
backend_pid=$!

cd /app/frontend
BACKEND_URL="${BACKEND_URL:-http://127.0.0.1:8000}" PORT="${PORT:-7860}" node server.mjs &
frontend_pid=$!

cleanup() {
  kill "$backend_pid" "$frontend_pid" 2>/dev/null || true
}

trap cleanup INT TERM EXIT
wait "$frontend_pid"

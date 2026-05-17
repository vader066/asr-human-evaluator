#!/bin/bash
set -e

# Ensure /data directory exists and is writable at runtime
mkdir -p /data/audio
chmod 777 /data/audio

echo "Running database migrations..."
goose -dir /app/backend/migrations up

echo "Starting application..."
exec uvicorn app.main:app --host 0.0.0.0 --port 7860
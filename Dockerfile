# ── Stage 1: Build frontend ─────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ── Stage 2: Run frontend + backend in one container ────────
FROM node:22-alpine

WORKDIR /app

RUN apk add --no-cache python3 py3-pip

COPY backend/requirements.txt ./backend/requirements.txt
RUN python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir -r ./backend/requirements.txt

ENV PATH="/opt/venv/bin:$PATH"

COPY backend ./backend
COPY --from=builder /app/frontend/dist ./frontend/dist
COPY --from=builder /app/frontend/node_modules ./frontend/node_modules
COPY --from=builder /app/frontend/server.mjs ./frontend/server.mjs
COPY start.sh ./start.sh

RUN chmod +x ./start.sh

WORKDIR /app/frontend

EXPOSE 8000

ENV PORT=8000
ENV BACKEND_PORT=8001
ENV BACKEND_URL=http://127.0.0.1:8001

CMD ["/app/start.sh"]
# ---------- FRONTEND BUILD ----------
FROM node:22 AS frontend-builder

WORKDIR /app/frontend_v2

COPY frontend_v2/package*.json ./
RUN npm install

COPY frontend_v2 .

# Accept build arg and set as env var for Vite
ARG VITE_BACKEND_URL=/api/v1
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL

RUN npm run build


# ---------- GOOSE BINARY BUILD ----------
FROM golang:1.23-alpine AS goose-builder

RUN go install github.com/pressly/goose/v3/cmd/goose@v3.26.0


# ---------- BACKEND ----------
FROM python:3.12-slim

WORKDIR /app/backend

# Install goose binary
COPY --from=goose-builder /go/bin/goose /usr/local/bin/goose

# System dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*
    
# Python deps
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# flash-attn for efficient GPU inference on HF GPU hardware
# RUN pip install -U flash-attn --no-build-isolation

# Backend source
COPY backend .

# Frontend build output
COPY --from=frontend-builder /app/frontend_v2/dist /app/frontend_v2/dist

# Entrypoint
COPY backend/entrypoint.sh /app/backend/entrypoint.sh
RUN chmod +x /app/backend/entrypoint.sh

EXPOSE 7860

CMD ["/app/backend/entrypoint.sh"]
# ── Stage 1: Build ──────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ── Stage 2: Run ────────────────────────────────────────────
FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/.output ./.output
COPY --from=builder /app/package.json ./package.json

EXPOSE 7860

ENV PORT=7860
ENV HOST=0.0.0.0

# node:20-alpine already has a 'node' user with UID 1000
USER node

CMD ["node", ".output/server/index.mjs"]
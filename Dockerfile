# ── Stage 1: Build ──────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ── Stage 2: Run ────────────────────────────────────────────
FROM node:20-alpine

# HF Spaces requires UID 1000
RUN adduser -D -u 1000 hfuser

WORKDIR /app

# Copy only what's needed to run
COPY --from=builder --chown=hfuser:hfuser /app/.output ./.output
COPY --from=builder --chown=hfuser:hfuser /app/package.json ./package.json

USER hfuser

EXPOSE 7860

# Tell Nitro to listen on port 7860
ENV PORT=7860
ENV HOST=0.0.0.0

CMD ["node", ".output/server/index.mjs"]
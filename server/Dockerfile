# syntax=docker/dockerfile:1

# ---------- Stage 1: install deps, generate the Prisma client, compile TypeScript ----------
FROM node:22-alpine AS build
RUN apk add --no-cache openssl
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# prisma.config.ts reads DATABASE_URL; generation does not connect, so a placeholder is enough
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate \
 && npm run build \
 && npm prune --omit=dev

# ---------- Stage 2: minimal runtime image ----------
FROM node:22-alpine AS runtime
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8000

COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/prisma.config.ts /app/package.json ./

USER node
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8000/health || exit 1

# Apply pending database migrations, then start the API
CMD ["sh", "-c", "npx prisma migrate deploy && exec node dist/index.js"]

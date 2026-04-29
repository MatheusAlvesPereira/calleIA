# ─── Base ─────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat python3 make g++
WORKDIR /app
RUN npm install -g turbo

# ─── Pruner ───────────────────────────────────────────────────────────────────
FROM base AS pruner
COPY . .
RUN turbo prune @calleai/bot-service --docker

# ─── Installer ────────────────────────────────────────────────────────────────
FROM base AS installer
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/package-lock.json ./package-lock.json
RUN npm ci

COPY --from=pruner /app/out/full/ .
RUN npx turbo run db:generate --filter=@calleai/bot-service

# ─── Development ──────────────────────────────────────────────────────────────
FROM installer AS development
ENV NODE_ENV=development
EXPOSE 3001
CMD ["npm", "run", "dev", "--workspace=apps/bot-service"]

# ─── Builder ──────────────────────────────────────────────────────────────────
FROM installer AS builder
RUN npx turbo run build --filter=@calleai/bot-service

# ─── Production ───────────────────────────────────────────────────────────────
FROM node:20-alpine AS production
RUN apk add --no-cache libc6-compat python3 make g++
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 botservice

COPY --from=builder /app/apps/bot-service/dist ./dist
COPY --from=builder /app/apps/bot-service/package.json ./package.json
COPY --from=installer /app/node_modules ./node_modules

RUN mkdir -p sessions && chown botservice:nodejs sessions

USER botservice
EXPOSE 3001
VOLUME ["/app/sessions"]

CMD ["node", "dist/index.js"]

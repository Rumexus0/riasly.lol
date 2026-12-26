# riasly — single-image production build for VPS / Docker deployment.
# Ships Next.js + Prisma CLI + ffmpeg-static + the standalone Discord presence
# worker in one image so web and worker containers share the exact same build.

FROM node:24-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

FROM node:24-bookworm-slim AS builder
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Placeholder env values strictly for build-time compilation; real secrets are
# injected at container runtime via docker-compose / .env.
ENV NODE_ENV=production
ENV DATABASE_URL="mysql://placeholder:placeholder@localhost:3306/riaslylol"
ENV AUTH_SECRET="build-time-placeholder-secret"
ENV AUTH_URL="http://localhost:3000"
ENV NEXT_PUBLIC_APP_URL="http://localhost:3000"
RUN npm run build

FROM node:24-bookworm-slim AS runner
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/dictionaries ./dictionaries
COPY --from=builder /app/i18n ./i18n
COPY --from=builder /app/next.config.mjs ./next.config.mjs

RUN mkdir -p /app/storage/uploads /app/public/templates /app/.cache

EXPOSE 3000

CMD ["sh", "-c", "npx prisma db push --skip-generate && npm run start"]

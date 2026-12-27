<p align="center">
  <img src="assets/banner.jpg" alt="riasly Banner" width="100%" />
</p>

<div align="center">

<img src="app/icon.svg" alt="riasly logo" width="64" height="64" />

# riasly

**Everything you want, right here.**

Open-source, self-hostable **link-in-bio + private file-hosting** platform for creators and gamers.

<p>
  <a href="README.md"><strong>English</strong></a> ·
  <a href="README.tr.md">Türkçe</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 6" />
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 3" />
  <img src="https://img.shields.io/badge/i18n-EN_%7C_TR-8B5CF6?style=flat-square" alt="i18n EN/TR" />
  <img src="https://img.shields.io/badge/License-MIT-22C55E?style=flat-square" alt="MIT License" />
</p>

<p>
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#configuration">Configuration</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="SECURITY.md">Security</a>
</p>

</div>

---

## Overview

One account gets a customizable public profile at `riasly.lol/<handle>` with rich media, widgets, and live Discord presence — plus a private, quota-managed drive served exclusively through authenticated URLs.

This repository contains the full production application: Next.js App Router web app, standalone Discord presence gateway worker, 4K template renderer, Prisma schema, i18n dictionaries, and automated verification suite.

## Features

| Area | What's included |
| --- | --- |
| **Public Profiles** (`/[handle]`) | Custom gradients, typography, cursor, effects, background video/image/audio with loop trimming, multi-tab pages |
| **Widget Hub** | Canonical embeds for YouTube, Spotify, SoundCloud, Twitch + Discord, GitHub, Telegram, Roblox, Steam/CS, Last.fm, weather & timezone cards |
| **File Hosting** | Avatars, backgrounds, cursors, sounds & general files stored **outside `public/`** with per-plan quotas (default 5 GB free, unlimited premium) |
| **Discord Integration** | Live presence card ("Playing…") via an optional gateway bot worker (with Lanyard fallback) and authoritative badge syncing |
| **Security & Auth** | Auth.js v5 (30-day persistent cookies), email verification, TOTP 2FA + bcrypt backup codes, email OTP, handle anti-squat cooldowns, device session management & revocation |
| **Internationalization** | 100% **English & Turkish** parity enforced in CI and `prebuild` (`835 / 835` keys) |

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router, React 19, RSC + Server Actions) |
| Auth | Auth.js v5 (`next-auth@5` beta) + Prisma Adapter |
| Database | MySQL 8 via Prisma 6 |
| Styling | Tailwind CSS 3 + Framer Motion |
| i18n | `next-intl` 4 (EN / TR) |
| Media | `ffmpeg-static` / `ffprobe-static` (server-side 4K template rendering) |
| Email | Nodemailer (SMTP) |
| Testing | Vitest (unit, security & architecture boundary tests) |

## Architecture

```mermaid
flowchart LR
  Browser["Browser / Client"] --> MW["Edge Middleware\n(token presence only)"]
  MW --> App["Next.js App Router\nRSC & Server Actions"]
  App --> Auth["lib/auth-session.ts\n(DB & DeviceSession check)"]
  App --> DB[("MySQL 8\nvia Prisma 6")]
  App --> Store[("UPLOAD_DIR\n(outside public/)")]
  App --> API["/api/files & /api/media\n(stream + Range + nosniff)"]
  API --> Store
  Worker["Discord Presence Worker\n(scripts/discord-presence-worker.mjs)"] --> DB
```

- **`app/actions/*`** is the only mutation surface; all writes go through validated Server Actions.
- **`lib/*`** enforces a strict **client-safe vs. server-only** boundary verified by [`tests/architecture.test.ts`](tests/architecture.test.ts).
- **`middleware.ts`** runs on the Edge runtime (no Prisma); real account existence and `DeviceSession` revocation are enforced server-side in [`lib/auth-session.ts`](lib/auth-session.ts).
- **`RESERVED_HANDLES`** in [`lib/handle.ts`](lib/handle.ts) guards every static top-level route; [`tests/handles.test.ts`](tests/handles.test.ts) fails CI if a new route is added without reserving its slug.
- **Widget safety**: [`lib/widgets.ts`](lib/widgets.ts) parses user links against a fixed allowlist and stores only canonical embed URLs — never raw HTML.

## Quick Start

### Requirements

- **Node.js ≥ 22.9** (`.nvmrc` pins `24`; run `nvm use`) — required for `--env-file-if-exists` and `--experimental-strip-types`.
- **MySQL 8** reachable via `DATABASE_URL`.
- `ffmpeg` is bundled via `ffmpeg-static`; no system install required.

### Local Setup

```bash
nvm use
cp .env.example .env        # fill in DATABASE_URL + AUTH_SECRET at minimum
npm ci
npm run db:push             # apply schema (no prisma/migrations directory)
npm run templates:build     # render the 65 local 4K template assets
npm run dev                 # web app + Discord presence worker
```

> **Note:** `npm run dev` launches both the Next.js server and the Discord presence worker ([`scripts/dev.mjs`](scripts/dev.mjs)). If `DISCORD_BOT_TOKEN` / `DISCORD_GUILD_ID` are unset (or another worker holds port `8757`), the worker exits `0` cleanly and the web app continues with the Lanyard fallback.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js dev server + Discord presence worker |
| `npm run build` | Run `prebuild` (`check:i18n`) then production `next build` |
| `npm run start` | Serve the production build |
| `npm run check:i18n` | Verify EN/TR dictionary parity and ICU message validity |
| `npm run lint` | Run ESLint across the repository |
| `npm run test` | Run Vitest unit, security & architecture tests |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run templates:build` | Render 4K template videos/proxies/posters into `public/templates/` |
| `npm run templates:verify` | Verify all 65 template fact entries against local renders (DB-free) |
| `npm run db:push` | Push `prisma/schema.prisma` to MySQL |
| `npm run db:studio` | Open Prisma Studio |
| `npm run discord:worker` | Run the Discord presence worker standalone |

## Configuration

Every environment variable is documented inline in [`.env.example`](.env.example).

| Variable | Purpose | Default |
| --- | --- | --- |
| `DATABASE_URL` | MySQL connection string (Prisma) | *Required* |
| `AUTH_SECRET` | Auth.js secret (`openssl rand -base64 32`) | *Required* |
| `AUTH_URL` / `NEXT_PUBLIC_APP_URL` | Base URL where the app is served | `http://localhost:3000` |
| `NEXT_PUBLIC_SITE_URL` | Canonical public origin (for embeds/OG) | Falls back to app URL |
| `AUTH_GOOGLE_*` / `AUTH_GITHUB_*` / `AUTH_DISCORD_*` | Optional OAuth providers (buttons appear only when set) | Unset |
| `DISCORD_BOT_TOKEN` / `DISCORD_GUILD_ID` | Optional live presence bot & authoritative badges | Unset (Lanyard fallback) |
| `UPLOAD_DIR` | Disk storage path **outside** `public/` | `./storage/uploads` |
| `MAX_UPLOAD_MB` / `AVATAR_MAX_MB` | Per-upload size ceilings | `100` / `8` |
| `FILE_QUOTA_GB` | Free-plan total storage cap (`0` disables) | `5` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Nodemailer SMTP transport | Unset (fails closed) |
| `REQUIRE_EMAIL_VERIFICATION` | Gate new signups on email verification (auto-disabled if SMTP unset) | `true` |
| `ADMIN_EMAILS` | Comma-separated allowlist for the badge admin panel | Unset (hidden) |
| `HANDLE_CHANGE_COOLDOWN_DAYS` | Days between handle changes (anti-squat) | `30` |
| `SIGNUP_IP_HOURLY_LIMIT` / `VERIFY_IP_HOURLY_LIMIT` | Per-IP hourly rate limits | `3` / `5` |

## Deployment Notes

### Option 1 — Self-Host with Docker Compose (Recommended / Free on Oracle Cloud Always Free)

Runs **every** subsystem (`mysql`, `web`, `worker`, `caddy` HTTPS) with zero code changes:

```bash
git clone https://github.com/Rumexus0/riasly.lol.git
cd riasly.lol
cp .env.example .env
# Set: AUTH_SECRET, AUTH_URL, NEXT_PUBLIC_APP_URL, DOMAIN, MYSQL_ROOT_PASSWORD
docker compose up -d --build
docker compose exec web npm run templates:build   # one-time: renders 65 templates
```

> **Note:** `deploy/Caddyfile` automatically provisions Let's Encrypt HTTPS certificates and sets `X-Forwarded-Proto` and `X-Forwarded-For`. The `worker` service exits `0` cleanly when `DISCORD_BOT_TOKEN` / `DISCORD_GUILD_ID` are unset (falling back to Lanyard).

### Option 2 — Manual Node.js Deployment

- Run `npm run build && npm start` behind a TLS-terminating reverse proxy.
- Forward **`x-forwarded-proto: https`** so HSTS is emitted only over TLS.
- Forward **`x-forwarded-for`** (or `x-real-ip`); otherwise rate limiters collapse into a shared `"unknown"` bucket.
- Keep `UPLOAD_DIR` outside the web root.
- This repository uses **`prisma db push`** as its schema workflow (no `prisma/migrations`).

## Known Limitations

- **`next@15` & `next-auth@5` beta**: Major upgrades (`next 15 → 16`, `tailwind 3 → 4`) are intentionally deferred; see [`SECURITY.md`](SECURITY.md#known-issues) for exact advisory details.
- **In-memory rate limiting** for login, reset, redeem, and email-change cooldowns assumes a single Node process (signup/verify limits are DB-backed).
- **Disk-backed storage**: `UPLOAD_DIR` is local disk; S3/R2 object storage is out of scope.
- **No Playwright E2E suite yet**: CI runs 6 automated gates (`check:i18n`, `lint`, `test`, `typecheck`, `templates:verify`, `build`).

## Third-Party Assets

The MIT license covers **source code only**:

- **Discord badges** ([`public/discord-badges/`](public/discord-badges/)) — trademarks of Discord Inc., used nominatively.
- **Template artwork** ([`lib/backgrounds.ts`](lib/backgrounds.ts)) — hotlinked from Mixkit and Wallhaven under their own terms.
- **Fonts** — Satoshi via Fontshare (SIL Open Font License).
- **Media engine** — `ffmpeg-static` (LGPL).
- The `riasly` name, logo, and gem mark are **not** licensed for reuse.

## Contributing & Security

- Contributions: read [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
- Security vulnerabilities: **do not** open a public issue — follow [`SECURITY.md`](SECURITY.md#reporting-a-vulnerability).

## License

[MIT](LICENSE) — source code only.

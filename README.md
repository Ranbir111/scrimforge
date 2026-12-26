# SCRIMFORGE — Free Fire Scrim & Esports Tournament Management Platform

A production-ready, full-stack Free Fire scrim and esports tournament management platform built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **MongoDB/Mongoose**, **Recharts**, and **PDF/CSV exports**.

## Key Features

- **Role-Based Access Control (Player, Team Captain, Admin)** with server-side session verification (`jose` signed `httpOnly` JWT cookies + database `tokenVersion` revocation).
- **Complete Auth System**: Registration (unique username, email, Free Fire UID), bcrypt password hashing (cost 12), email verification tokens, forgot/reset password, rate limiting, NoSQL injection sanitization.
- **Team & Squad Management**: Unique team codes, duplicate name/tag prevention, player invitations by username or UID, accept/reject/cancel workflow, strict 4-player main squad eligibility + up to 2 substitutes, single active team enforcement, membership history.
- **Captain-Only One-Click Scrim Registration**: Validates captaincy, 4-man squad eligibility, slot capacity, deadline, and duplicate registrations inside MongoDB transactions. Captures an immutable **roster snapshot** at registration time.
- **Dual Scoring Engine**:
  - **Mode A (Standard Free Fire BR)**: Configurable global default (`1st=12, 2nd=9, 3rd=8 ... 10th=1, 11–12th=0`, `1 kill = 1 pt`).
  - **Mode B (Custom Scoring)**: Admin-configured placement table, kill point value, Booyah/Survival/MVP bonuses, deductions, unranked points, and tie-breaker priorities.
  - Every scrim saves an immutable **scoringConfigSnapshot** so future global edits never alter historical scrims or published point tables.
- **Admin Match Result Entry & Versioned Publishing**:
  - Live point table preview + strict validation (no duplicate placements, no negative kills, only approved teams, all teams accounted for before publishing).
  - Save as **Draft** (hidden from public — public displays *"Results Awaited"*).
  - **Publish** atomically updates match & overall standings, career team stats, audit logs, and player notifications.
  - **Edit Published Results** requires a correction reason, saves a new version, preserves superseded versions in `PointTable`, writes an `AuditLog`, and notifies affected teams.
- **Private Match Room Management**: Room ID & Password are excluded from default Mongoose queries (`select: false`) and public APIs. Accessible strictly via `/api/matches/[id]/room` to admins and approved participating team members after release time.
- **Exports & Analytics**: One-click CSV (formula-injection safe) & PDF (`jspdf` + `jspdf-autotable`) point table exports, plus Recharts dashboards for players and administrators.
- **In-App Notifications & Announcements**: Read/unread notifications for invites, registration decisions, room drops, published results, corrections, and broadcast announcements.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```
   *(If npm reports peer dependency warnings with React 19, use `npm install --legacy-peer-deps`.)*

2. **Configure environment variables**
   Copy `.env.example` to `.env.local` and set:
   - `MONGODB_URI` (MongoDB Atlas or replica-set URI recommended for transaction support)
   - `AUTH_SECRET` (generate via `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
   - Optional: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` for cloud logo/avatar uploads.

3. **Seed initial data**
   ```bash
   node scripts/seed.mjs
   ```
   Default development credentials created by the seed script:
   - Admin: `admin@scrimforge.gg` / `ChangeMe@Admin123`
   - Sample Captains: `phx_p1` & `vtx_p1` / `Player@123`

4. **Run development server**
   ```bash
   npm run dev
   ```

5. **Build for production**
   ```bash
   npm run build
   npm start
   ```

## Architecture

```
src/
├── app/
│   ├── api/            # Modular REST route handlers (auth, teams, scrims, matches, point-tables, admin...)
│   ├── dashboard/      # Protected Player & Captain portal
│   ├── admin/          # Protected Admin Control Center
│   ├── scrims/         # Public scrims directory & detail/registration page
│   ├── teams/          # Public teams directory & profile pages
│   ├── point-tables/   # Published match & overall standings with CSV/PDF export
│   ├── rankings/       # Global cumulative team rankings
│   ├── login/ register/ forgot-password/ reset-password/ verify-email/
│   └── about/ contact/
├── components/         # Reusable UI system, navbar, dashboard shell, PointTableView
├── lib/                # db, auth, scoring engine, validation (Zod), security, exports, cloudinary, email
├── models/             # All 13 Mongoose schemas with indexes & validation
└── services/           # notifications, audit logging, scoring aggregation
```

## Security Practices

- Server-side authorization on every API handler; client role is never trusted.
- All point totals and rankings are recomputed authoritatively on the server from raw placement/kill inputs and the scrim's saved scoring snapshot.
- Room credentials (`roomId`, `roomPassword`, `roomInstructions`) use `select: false` in Mongoose and strict approval + release-time checks.
- Recursive `$`/`.` key stripping prevents NoSQL operator injection; regex inputs are escaped.
- In-memory sliding-window rate limiting guards login, register, password reset, contact, and upload endpoints.
- CSV export escapes formula-injection prefixes (`=`, `+`, `-`, `@`).

## Deployment Notes (Vercel / Docker)

- Deploy to Vercel or any Node 20+ host connected to **MongoDB Atlas**.
- Set `MONGODB_URI`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, and optional `CLOUDINARY_*` environment variables in your hosting dashboard.
- Change `SEED_ADMIN_PASSWORD` before running the seed script in staging/production.

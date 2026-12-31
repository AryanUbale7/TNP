# College Training & Placement (T&P) Management Portal

> **Phase 1A Local-First Scaffold** — No cloud provisioning, no deployment, and no business modules beyond auth/RBAC/health foundation yet.

## Tech Stack
- **Frontend (`apps/web`):** Next.js 14 + TypeScript + Tailwind CSS (shadcn-ready)
- **Backend (`apps/api`):** Node.js + Express.js + TypeScript + Zod + Pino
- **Database / ORM:** PostgreSQL 16 + Prisma 6
- **Async / Cache:** Redis 7 (`noeviction` + AOF) + BullMQ
- **Shared (`packages/shared`):** Confirmed 3-role enums, visibility flags, and API response types
- **Local Infra:** Docker Compose (PostgreSQL, Redis, optional Mailpit)

## Confirmed Scope Reminders
- Exactly **3 login roles**: `SUPER_ADMIN`, `TPO`, `STUDENT` (separate dashboards).
- **Student self-registration only** (approved college email + OTP verification). No `POST /students` manual create endpoint.
- Placement drives are strictly **informational** (zero apply/shortlist/pipeline/recruiter models).
- External platforms (**Krishna** & **Aryan**) are links/instructions only.
- **LOR / NOR** are **Coming Soon** flags stored in `PortalSetting`.
- Public vs. login-gated visibility is configurable via `CONTENT_VISIBILITY_DEFAULT` (`PENDING COLLEGE CONFIRMATION`).

## Local Setup Guide

### 1. Copy Environment Templates
Create local env files from the placeholder templates (never commit real secrets):
```powershell
Copy-Item .env.example .env
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
```
Replace `<replace-with-...>` placeholders in `.env` and `apps/api/.env` with local values (ensure `DATABASE_URL` password matches `.env`).

### 2. Start Local Infrastructure (Docker Compose)
```powershell
npm run infra:up
# Optional: include local Mailpit SMTP inspector on http://localhost:8025
# docker compose --profile mail up -d
```

### 3. Install Dependencies & Prepare Database
```powershell
npm install
npm run db:generate
npm run db:migrate -- --name init_phase1a
```

### 4. Bootstrap the First Super Admin (One-Time Only)
No hardcoded default credentials exist. Run once with temporary shell variables:
```powershell
$env:ALLOW_SUPER_ADMIN_BOOTSTRAP="true"
$env:BOOTSTRAP_SUPER_ADMIN_EMAIL="<your-super-admin-email>"
$env:BOOTSTRAP_SUPER_ADMIN_PASSWORD="<strong-12+-char-password>"
npm run bootstrap:super-admin
Remove-Item Env:ALLOW_SUPER_ADMIN_BOOTSTRAP, Env:BOOTSTRAP_SUPER_ADMIN_EMAIL, Env:BOOTSTRAP_SUPER_ADMIN_PASSWORD
```
The script uses a `Serializable` transaction and **aborts** if any `SUPER_ADMIN` already exists.

### 5. Run Local Services (3 terminals)
```powershell
npm run dev:api      # Express API -> http://localhost:4000
npm run dev:worker   # BullMQ email worker
npm run dev:web      # Next.js frontend -> http://localhost:3000
```

### 6. Verify Health & Readiness
- Liveness: `GET http://localhost:4000/health`
- Readiness (PostgreSQL + Redis + memory status): `GET http://localhost:4000/ready`

## Security & Production Readiness
See [docs/PRODUCTION_READINESS.md](./docs/PRODUCTION_READINESS.md) for the mandatory **PostgreSQL backup & recovery plan**, Redis memory monitoring alerts, production cookie/CSRF/CORS settings, and Super Admin production bootstrap checklist.

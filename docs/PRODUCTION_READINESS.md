# Production Readiness & PostgreSQL Backup / Recovery Plan

> **Mandatory Gate:** Do **not** deploy to AWS Lightsail or provision production infrastructure until development, functional testing, security testing, load testing (100–200 concurrent users), and every item below are complete.

## 1. Mandatory PostgreSQL Backup & Recovery Strategy
- **Backup Mode:** Automated daily encrypted `pg_dump` (custom format `-Fc`) stored off-instance in S3 / Cloudflare R2 (never solely on the Lightsail VPS disk).
- **Retention Policy (`PENDING COLLEGE CONFIRMATION`):** Recommended baseline: 7 daily, 4 weekly, 3 monthly snapshots.
- **Managed DB Option:** If using Lightsail Managed PostgreSQL, enable automated daily snapshots + point-in-time recovery (PITR) AND periodic logical exports (`pg_dump`) for portable disaster recovery.
- **Restore Drill (Mandatory Before Go-Live):** Perform a real restore test into a clean temporary PostgreSQL database and verify row counts, Prisma migrations, and app login before launch.
- **Media Parity:** Back up object storage / uploaded documents (JDs, logos, gallery images, rules PDFs) on the same cadence.

## 2. Redis Memory & Queue Capacity Readiness
- Single-instance Redis uses `maxmemory-policy noeviction` + AOF (`everysec`). When memory reaches `maxmemory`, Redis **rejects new writes** instead of evicting BullMQ jobs.
- Configure external alerts on Redis `used_memory / maxmemory` (warn at **70%**, critical at **85%**) and BullMQ waiting/failed queue depth.
- Monitor `/ready` endpoint (`redisMemory` status) and decide before launch whether to split into `redis-queue` (`noeviction` + AOF) and `redis-cache` (`allkeys-lru`).

## 3. Cookie, CSRF & CORS Production Settings
- Set `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=lax` (or `none` only if strictly cross-site HTTPS).
- Restrict `CORS_ORIGIN` to the exact production portal origin (no wildcards with `credentials: true`).
- Enable Cloudflare SSL **`Full (Strict)`**, trust `CF-Connecting-IP` in Nginx, and set `TRUST_PROXY=1` on Express.

## 4. Super Admin Production Bootstrap
- Run the one-time bootstrap script **once** inside the production API container with ephemeral env secrets (`ALLOW_SUPER_ADMIN_BOOTSTRAP=true`, `BOOTSTRAP_SUPER_ADMIN_EMAIL`, `BOOTSTRAP_SUPER_ADMIN_PASSWORD`).
- Immediately unset those env vars after creation, store the password in the college password manager, and confirm the `BOOTSTRAP_SUPER_ADMIN_CREATED` entry in `AuditLog`.
- No hardcoded default credentials may exist anywhere in code or seed files.

## 5. Pending College Confirmations Before Production
- Exact approved college email domain(s).
- Public vs. Student-login-gated visibility (`CONTENT_VISIBILITY_DEFAULT`).
- Exact URLs & access instructions for **Krishna Platform** and **Aryan Platform**.
- Official meaning of **LOR** & **NOR** (currently `COMING_SOON`).
- Storage provider (Cloudflare R2 / AWS S3), email provider (SES / Resend / Brevo), and backup retention policy.

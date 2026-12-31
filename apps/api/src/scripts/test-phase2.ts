import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../app.js';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { redis } from '../lib/redis.js';
import { hashPassword } from '../lib/security.js';

class CookieJar {
  private cookies = new Map<string, string>();

  updateFromHeaders(setCookieHeaders: string[] | undefined): void {
    if (!setCookieHeaders) return;
    for (const raw of setCookieHeaders) {
      const [pair] = raw.split(';');
      if (!pair) continue;
      const eq = pair.indexOf('=');
      if (eq <= 0) continue;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (value === '') this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }

  getCookieHeader(): string {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  get(name: string): string | undefined {
    return this.cookies.get(name);
  }
}

async function apiRequest(
  baseUrl: string,
  path: string,
  options: { method?: string; body?: unknown; jar?: CookieJar } = {}
): Promise<{ status: number; json: Record<string, unknown> }> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.jar) {
    const cookieHeader = options.jar.getCookieHeader();
    if (cookieHeader) headers['Cookie'] = cookieHeader;
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      const csrf = options.jar.get(env.CSRF_COOKIE_NAME);
      if (csrf) headers[env.CSRF_HEADER_NAME] = csrf;
    }
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  if (options.jar) options.jar.updateFromHeaders(setCookies);

  const json = (await res.json()) as Record<string, unknown>;
  return { status: res.status, json };
}

async function runTests(): Promise<void> {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const ts = Date.now();
  const domain = env.INITIAL_ALLOWED_EMAIL_DOMAIN;
  const saEmail = `p2.sa.${ts}@local.example.invalid`;
  const tpoEmail = `p2.tpo.${ts}@${domain}`;
  const studentEmail = `p2.student.${ts}@${domain}`;
  const pass = 'Phase2Test!2026';

  const createdUserIds: string[] = [];
  const createdAnnouncementIds: string[] = [];
  const previousVisibility = await prisma.portalSetting.findUnique({
    where: { key: 'content_visibility' },
  });

  try {
    const [sa, student] = await Promise.all([
      prisma.user.create({
        data: {
          email: saEmail,
          passwordHash: await hashPassword(pass),
          role: 'SUPER_ADMIN',
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
        },
      }),
      prisma.user.create({
        data: {
          email: studentEmail,
          passwordHash: await hashPassword(pass),
          role: 'STUDENT',
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          studentProfile: {
            create: { fullName: 'Phase2 Student', rollNumber: `P2-${ts}` },
          },
        },
      }),
    ]);
    createdUserIds.push(sa.id, student.id);

    const saJar = new CookieJar();
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: { email: saEmail, password: pass },
        jar: saJar,
      })).status,
      200
    );

    const createTpo = await apiRequest(baseUrl, '/api/v1/admin/tpos', {
      method: 'POST',
      jar: saJar,
      body: { email: tpoEmail, password: pass },
    });
    assert.equal(createTpo.status, 201);
    const tpoId = (createTpo.json.data as { tpo: { id: string } }).tpo.id;
    createdUserIds.push(tpoId);

    const tpoJar = new CookieJar();
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: { email: tpoEmail, password: pass },
        jar: tpoJar,
      })).status,
      200
    );

    const studentJar = new CookieJar();
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: { email: studentEmail, password: pass },
        jar: studentJar,
      })).status,
      200
    );

    // 1. Student blocked from TPO announcement management
    assert.equal((await apiRequest(baseUrl, '/api/v1/tpo/announcements', { jar: studentJar })).status, 403);
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/tpo/announcements', {
        method: 'POST',
        jar: studentJar,
        body: { title: 'Blocked', body: 'Should fail' },
      })).status,
      403
    );
    console.log('PASS [P2-1]: Student blocked from TPO announcement management (403)');

    // 2. TPO creates, edits, publishes, unpublishes, deactivates announcement
    const createRes = await apiRequest(baseUrl, '/api/v1/tpo/announcements', {
      method: 'POST',
      jar: tpoJar,
      body: {
        title: `Campus Briefing ${ts}`,
        body: 'Initial briefing details for Phase 2 test.',
        priority: 10,
        status: 'DRAFT',
      },
    });
    assert.equal(createRes.status, 201);
    const annId = (createRes.json.data as { item: { id: string } }).item.id;
    createdAnnouncementIds.push(annId);

    // Draft should NOT appear in ticker
    const tickerDraft = await apiRequest(baseUrl, '/api/v1/announcements/ticker');
    const draftTitles = (tickerDraft.json.data as { items: Array<{ id: string }> }).items.map((i) => i.id);
    assert.equal(draftTitles.includes(annId), false);

    // Publish -> appears in ticker
    assert.equal(
      (await apiRequest(baseUrl, `/api/v1/tpo/announcements/${annId}/publish`, {
        method: 'POST',
        jar: tpoJar,
      })).status,
      200
    );
    const tickerPub = await apiRequest(baseUrl, '/api/v1/announcements/ticker');
    const pubIds = (tickerPub.json.data as { items: Array<{ id: string }> }).items.map((i) => i.id);
    assert.equal(pubIds.includes(annId), true);

    // Edit title
    assert.equal(
      (await apiRequest(baseUrl, `/api/v1/tpo/announcements/${annId}`, {
        method: 'PATCH',
        jar: tpoJar,
        body: { title: `Updated Briefing ${ts}` },
      })).status,
      200
    );
    console.log('PASS [P2-2]: Announcement CRUD & publish lifecycle verified');

    // 3. Visibility configuration (AUTHENTICATED_ONLY vs PUBLIC)
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/admin/settings/visibility', {
        method: 'PATCH',
        jar: saJar,
        body: { mode: 'AUTHENTICATED_ONLY' },
      })).status,
      200
    );
    assert.equal((await apiRequest(baseUrl, '/api/v1/announcements')).status, 401);
    assert.equal((await apiRequest(baseUrl, `/api/v1/announcements/${annId}`)).status, 401);
    assert.equal((await apiRequest(baseUrl, '/api/v1/announcements', { jar: studentJar })).status, 200);

    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/admin/settings/visibility', {
        method: 'PATCH',
        jar: saJar,
        body: { mode: 'PUBLIC' },
      })).status,
      200
    );
    assert.equal((await apiRequest(baseUrl, '/api/v1/announcements')).status, 200);
    assert.equal((await apiRequest(baseUrl, `/api/v1/announcements/${annId}`)).status, 200);
    console.log('PASS [P2-3]: Configurable public vs authenticated visibility verified');

    // 4. Announcement expiry enforcement
    const expiredDate = new Date(Date.now() - 60_000).toISOString();
    await prisma.announcement.update({
      where: { id: annId },
      data: { expiresAt: new Date(expiredDate) },
    });
    await redis.del('cache:ticker:active');

    const tickerExp = await apiRequest(baseUrl, '/api/v1/announcements/ticker');
    const expIds = (tickerExp.json.data as { items: Array<{ id: string }> }).items.map((i) => i.id);
    assert.equal(expIds.includes(annId), false, 'Expired announcement must not appear in ticker');
    assert.equal((await apiRequest(baseUrl, `/api/v1/announcements/${annId}`)).status, 404);
    console.log('PASS [P2-4]: Expired announcement excluded from ticker and detail view');

    // 5. TPO permission restriction (canManageAnnouncements=false -> 403)
    assert.equal(
      (await apiRequest(baseUrl, `/api/v1/admin/tpos/${tpoId}`, {
        method: 'PATCH',
        jar: saJar,
        body: { permissions: { canManageAnnouncements: false } },
      })).status,
      200
    );
    assert.equal((await apiRequest(baseUrl, '/api/v1/tpo/announcements', { jar: tpoJar })).status, 403);
    console.log('PASS [P2-5]: TPO permission restriction enforced (403)');

    // 6. Deactivate & delete by Super Admin
    assert.equal(
      (await apiRequest(baseUrl, `/api/v1/tpo/announcements/${annId}/deactivate`, {
        method: 'POST',
        jar: saJar,
      })).status,
      200
    );
    assert.equal(
      (await apiRequest(baseUrl, `/api/v1/tpo/announcements/${annId}`, {
        method: 'DELETE',
        jar: saJar,
      })).status,
      200
    );
    console.log('PASS [P2-6]: Deactivate & delete verified');
  } finally {
    if (previousVisibility) {
      await prisma.portalSetting.upsert({
        where: { key: 'content_visibility' },
        create: { key: 'content_visibility', value: previousVisibility.value as object },
        update: { value: previousVisibility.value as object },
      });
    } else {
      await prisma.portalSetting.deleteMany({ where: { key: 'content_visibility' } });
    }
    await redis.del('cache:ticker:active');
    if (createdAnnouncementIds.length > 0) {
      await prisma.announcement.deleteMany({ where: { id: { in: createdAnnouncementIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.portalSetting.deleteMany({
        where: { key: { in: createdUserIds.map((id) => `tpo_permissions:${id}`) } },
      });
      await prisma.auditLog.deleteMany({ where: { actorId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    server.close();
    await prisma.$disconnect();
    redis.disconnect();
  }
}

runTests()
  .then(() => {
    console.log('ALL PHASE 2 API INTEGRATION TESTS PASSED.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('PHASE 2 TEST FAILED:', err);
    process.exit(1);
  });

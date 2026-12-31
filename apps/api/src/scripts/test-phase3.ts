import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../app.js';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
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
  const studentAEmail = `p3.studenta.${ts}@${domain}`;
  const studentBEmail = `p3.studentb.${ts}@${domain}`;
  const tpoEmail = `p3.tpo.${ts}@${domain}`;
  const pendingEmail = `p3.pending.${ts}@${domain}`;
  const pass = 'Phase3Test!2026';

  const createdUserIds: string[] = [];
  let createdDeptId: string | null = null;
  let createdAnnId: string | null = null;

  try {
    const dept = await prisma.department.create({
      data: { name: `Computer Science ${ts}`, code: `CSE${String(ts).slice(-4)}`, isActive: true },
    });
    createdDeptId = dept.id;

    const [studentA, studentB, tpo, pendingStudent] = await Promise.all([
      prisma.user.create({
        data: {
          email: studentAEmail,
          passwordHash: await hashPassword(pass),
          role: 'STUDENT',
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          studentProfile: {
            create: { fullName: 'Student Alpha', rollNumber: `P3A-${ts}` },
          },
        },
      }),
      prisma.user.create({
        data: {
          email: studentBEmail,
          passwordHash: await hashPassword(pass),
          role: 'STUDENT',
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          studentProfile: {
            create: { fullName: 'Student Beta', rollNumber: `P3B-${ts}` },
          },
        },
      }),
      prisma.user.create({
        data: {
          email: tpoEmail,
          passwordHash: await hashPassword(pass),
          role: 'TPO',
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
        },
      }),
      prisma.user.create({
        data: {
          email: pendingEmail,
          passwordHash: await hashPassword(pass),
          role: 'STUDENT',
          status: 'PENDING_VERIFICATION',
          studentProfile: {
            create: { fullName: 'Pending Student', rollNumber: `P3P-${ts}` },
          },
        },
      }),
    ]);
    createdUserIds.push(studentA.id, studentB.id, tpo.id, pendingStudent.id);

    const ann = await prisma.announcement.create({
      data: {
        title: `Phase 3 Student Notice ${ts}`,
        body: 'Notice visible in Student Dashboard.',
        status: 'PUBLISHED',
        publishAt: new Date(),
        createdById: tpo.id,
      },
    });
    createdAnnId = ann.id;

    // 1. Unauthenticated access to protected profile APIs blocked (401)
    assert.equal((await apiRequest(baseUrl, '/api/v1/students/me/profile')).status, 401);
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/students/me/profile', {
        method: 'PATCH',
        body: { fullName: 'Anon' },
      })).status,
      401
    );
    console.log('PASS [P3-1]: Unauthenticated profile access blocked (401)');

    // 2. Non-student role (TPO) blocked from student profile endpoints (403)
    const tpoJar = new CookieJar();
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: { email: tpoEmail, password: pass },
        jar: tpoJar,
      })).status,
      200
    );
    assert.equal((await apiRequest(baseUrl, '/api/v1/students/me/profile', { jar: tpoJar })).status, 403);
    console.log('PASS [P3-2]: Non-student role blocked from student profile endpoints (403)');

    // 3. Pending/unverified student cannot log in (403 EMAIL_NOT_VERIFIED)
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: { email: pendingEmail, password: pass },
      })).status,
      403
    );
    console.log('PASS [P3-3]: Unverified student account blocked from login/profile (403)');

    // 4. Student A reads and updates own profile
    const studentAJar = new CookieJar();
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: { email: studentAEmail, password: pass },
        jar: studentAJar,
      })).status,
      200
    );

    const getMe = await apiRequest(baseUrl, '/api/v1/students/me/profile', { jar: studentAJar });
    assert.equal(getMe.status, 200);
    assert.equal(
      (getMe.json.data as { profile: { fullName: string } }).profile.fullName,
      'Student Alpha'
    );

    const patchMe = await apiRequest(baseUrl, '/api/v1/students/me/profile', {
      method: 'PATCH',
      jar: studentAJar,
      body: {
        fullName: 'Student Alpha Updated',
        departmentId: dept.id,
        admissionYear: 2023,
        graduationYear: 2027,
        phone: '+91 9876543210',
      },
    });
    assert.equal(patchMe.status, 200);
    const updatedProfile = (patchMe.json.data as { profile: { fullName: string; graduationYear: number } }).profile;
    assert.equal(updatedProfile.fullName, 'Student Alpha Updated');
    assert.equal(updatedProfile.graduationYear, 2027);
    console.log('PASS [P3-4]: Student A retrieved and updated own profile (200)');

    // 5. Reject attempts to alter restricted fields (role, status, email, rollNumber)
    for (const badPayload of [
      { role: 'SUPER_ADMIN' },
      { status: 'SUSPENDED' },
      { email: 'hacked@evil.com' },
      { rollNumber: 'HACK-001' },
    ]) {
      const res = await apiRequest(baseUrl, '/api/v1/students/me/profile', {
        method: 'PATCH',
        jar: studentAJar,
        body: badPayload,
      });
      assert.equal(res.status, 400, `Restricted payload ${JSON.stringify(badPayload)} must be rejected`);
    }
    console.log('PASS [P3-5]: Restricted profile/account field mutations rejected (400)');

    // 6. Cross-student access blocked (403)
    assert.equal(
      (await apiRequest(baseUrl, `/api/v1/students/${studentB.id}/profile`, { jar: studentAJar })).status,
      403
    );
    assert.equal(
      (await apiRequest(baseUrl, `/api/v1/students/${studentB.id}/profile`, {
        method: 'PATCH',
        jar: studentAJar,
        body: { fullName: 'Cross Edit Attempt' },
      })).status,
      403
    );
    console.log('PASS [P3-6]: Unauthorized cross-student profile read/write blocked (403)');

    // 7. Announcement integration for authenticated student
    const annRes = await apiRequest(baseUrl, '/api/v1/announcements?limit=5', { jar: studentAJar });
    assert.equal(annRes.status, 200);
    const annIds = (annRes.json.data as { items: Array<{ id: string }> }).items.map((i) => i.id);
    assert.equal(annIds.includes(ann.id), true);
    console.log('PASS [P3-7]: Student announcement integration verified (200)');
  } finally {
    if (createdAnnId) {
      await prisma.announcement.deleteMany({ where: { id: createdAnnId } });
    }
    if (createdUserIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { actorId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (createdDeptId) {
      await prisma.department.deleteMany({ where: { id: createdDeptId } });
    }
    server.close();
    await prisma.$disconnect();
  }
}

runTests()
  .then(() => {
    console.log('ALL PHASE 3 API INTEGRATION TESTS PASSED.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('PHASE 3 TEST FAILED:', err);
    process.exit(1);
  });

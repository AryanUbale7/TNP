import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../app.js';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { redis } from '../lib/redis.js';
import { hashEmailKey, hashOtp, hashPassword } from '../lib/security.js';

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
      if (value === '') {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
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
  options: {
    method?: string;
    body?: unknown;
    jar?: CookieJar;
    omitCsrf?: boolean;
  } = {}
): Promise<{ status: number; json: Record<string, unknown>; setCookies: string[] }> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.jar) {
    const cookieHeader = options.jar.getCookieHeader();
    if (cookieHeader) headers['Cookie'] = cookieHeader;
    if (!options.omitCsrf && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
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
  if (options.jar) {
    options.jar.updateFromHeaders(setCookies);
  }

  const json = (await res.json()) as Record<string, unknown>;
  const rawText = JSON.stringify(json);
  assert.equal(rawText.includes(env.JWT_ACCESS_SECRET), false, 'JWT secret leaked in response');
  assert.equal(rawText.includes(env.OTP_HMAC_SECRET), false, 'OTP secret leaked in response');
  assert.equal(rawText.includes('passwordHash'), false, 'passwordHash leaked in response');

  return { status: res.status, json, setCookies };
}

async function runTests(): Promise<void> {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const suffix = Date.now();
  const allowedDomain = env.INITIAL_ALLOWED_EMAIL_DOMAIN;
  const studentEmail = `test.student.${suffix}@${allowedDomain}`;
  const studentRoll = `TEST-${suffix}`;
  const tpoEmail = `test.tpo.${suffix}@${allowedDomain}`;
  const superAdminEmail = `test.sa.${suffix}@local.example.invalid`;
  const testPassword = 'TestPassword!2026';
  const newPassword = 'NewTestPassword!2026';

  const createdUserIds: string[] = [];

  try {
    // Seed temporary test Super Admin (without touching existing bootstrap user)
    const saUser = await prisma.user.create({
      data: {
        email: superAdminEmail,
        passwordHash: await hashPassword(testPassword),
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });
    createdUserIds.push(saUser.id);

    // 1. Verify no manual POST /students endpoint exists
    const noManualStudent = await apiRequest(baseUrl, '/api/v1/students', {
      method: 'POST',
      body: { email: studentEmail },
    });
    assert.equal(noManualStudent.status, 404, 'POST /students must not exist');
    console.log('PASS [1]: Manual student creation endpoint does not exist (404)');

    // 2. Invalid registration (non-approved domain)
    const badDomainRes = await apiRequest(baseUrl, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: `bad.${suffix}@gmail.com`,
        password: testPassword,
        fullName: 'Bad Domain',
        rollNumber: `BAD-${suffix}`,
      },
    });
    assert.equal(badDomainRes.status, 400);
    console.log('PASS [2]: Unapproved email domain rejected (400)');

    // 3. Valid student self-registration
    const regRes = await apiRequest(baseUrl, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: studentEmail,
        password: testPassword,
        fullName: 'Test Student',
        rollNumber: studentRoll,
      },
    });
    assert.equal(regRes.status, 201);
    const studentUser = await prisma.user.findUniqueOrThrow({ where: { email: studentEmail } });
    createdUserIds.push(studentUser.id);
    console.log('PASS [3]: Valid student self-registration succeeded (201)');

    // 4. Resend OTP cooldown check (429)
    const resendRes = await apiRequest(baseUrl, '/api/v1/auth/resend-otp', {
      method: 'POST',
      body: { email: studentEmail },
    });
    assert.equal(resendRes.status, 429);
    console.log('PASS [4]: OTP resend cooldown enforced (429)');

    // 5. Incorrect OTP & OTP expiry check
    const wrongOtpRes = await apiRequest(baseUrl, '/api/v1/auth/verify-otp', {
      method: 'POST',
      body: { email: studentEmail, otp: '000000' },
    });
    assert.equal(wrongOtpRes.status, 400);

    // Simulate expiry by deleting Redis OTP key, then verify rejection
    const verifyKey = `otp:verify:${hashEmailKey(studentEmail)}`;
    await redis.del(verifyKey);
    const expiredOtpRes = await apiRequest(baseUrl, '/api/v1/auth/verify-otp', {
      method: 'POST',
      body: { email: studentEmail, otp: '123456' },
    });
    assert.equal(expiredOtpRes.status, 400);

    // Inject known test OTP hash into Redis & verify activation
    const validOtp = '654321';
    await redis.hset(verifyKey, { hash: hashOtp(studentEmail, validOtp), attempts: '0' });
    await redis.expire(verifyKey, 300);
    const okOtpRes = await apiRequest(baseUrl, '/api/v1/auth/verify-otp', {
      method: 'POST',
      body: { email: studentEmail, otp: validOtp },
    });
    assert.equal(okOtpRes.status, 200);
    console.log('PASS [5]: Incorrect OTP, expired OTP, and valid OTP verification passed');

    // 6. Unauthenticated access blocked
    const unauthMe = await apiRequest(baseUrl, '/api/v1/auth/me');
    assert.equal(unauthMe.status, 401);
    const unauthAdmin = await apiRequest(baseUrl, '/api/v1/admin/tpos');
    assert.equal(unauthAdmin.status, 401);
    console.log('PASS [6]: Unauthenticated requests blocked (401)');

    // 7. Student login, RBAC isolation, CSRF enforcement, refresh rotation & reuse detection
    const studentJar = new CookieJar();
    const studentLogin = await apiRequest(baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: studentEmail, password: testPassword },
      jar: studentJar,
    });
    assert.equal(studentLogin.status, 200);

    // Student allowed on /rbac/student, blocked on /rbac/tpo and /rbac/super-admin & /admin/tpos
    assert.equal((await apiRequest(baseUrl, '/api/v1/auth/rbac/student', { jar: studentJar })).status, 200);
    assert.equal((await apiRequest(baseUrl, '/api/v1/auth/rbac/tpo', { jar: studentJar })).status, 403);
    assert.equal((await apiRequest(baseUrl, '/api/v1/auth/rbac/super-admin', { jar: studentJar })).status, 403);
    assert.equal((await apiRequest(baseUrl, '/api/v1/admin/tpos', { jar: studentJar })).status, 403);
    assert.equal((await apiRequest(baseUrl, '/api/v1/tpo/permissions', { jar: studentJar })).status, 403);

    // CSRF check: POST /logout without CSRF header must fail with 403
    const noCsrfLogout = await apiRequest(baseUrl, '/api/v1/auth/logout', {
      method: 'POST',
      jar: studentJar,
      omitCsrf: true,
    });
    assert.equal(noCsrfLogout.status, 403);

    // Refresh rotation & reuse detection
    const oldRefreshCookie = studentJar.get(env.REFRESH_COOKIE_NAME);
    assert.ok(oldRefreshCookie, 'Refresh cookie must be set');
    const rotated = await apiRequest(baseUrl, '/api/v1/auth/refresh', {
      method: 'POST',
      jar: studentJar,
    });
    assert.equal(rotated.status, 200);
    const newRefreshCookie = studentJar.get(env.REFRESH_COOKIE_NAME);
    assert.notEqual(newRefreshCookie, oldRefreshCookie, 'Refresh token must rotate');

    // Replay OLD refresh token -> must return 401 and revoke the entire token family!
    const replayJar = new CookieJar();
    replayJar.updateFromHeaders([
      `${env.REFRESH_COOKIE_NAME}=${oldRefreshCookie}`,
      `${env.CSRF_COOKIE_NAME}=${studentJar.get(env.CSRF_COOKIE_NAME)}`,
    ]);
    const replayRes = await apiRequest(baseUrl, '/api/v1/auth/refresh', {
      method: 'POST',
      jar: replayJar,
    });
    assert.equal(replayRes.status, 401);

    // Subsequent call with the newer access/refresh token in same family must now ALSO be revoked!
    const postReplayMe = await apiRequest(baseUrl, '/api/v1/auth/me', { jar: studentJar });
    assert.equal(postReplayMe.status, 401, 'Entire session family must be revoked on reuse');
    console.log('PASS [7]: Student RBAC, CSRF protection, refresh rotation & reuse detection passed');

    // 8. Forgot-password & reset-password flow + logout
    const resetKey = `otp:reset:${hashEmailKey(studentEmail)}`;
    const resetOtp = '789012';
    await redis.hset(resetKey, { hash: hashOtp(studentEmail, resetOtp), attempts: '0' });
    await redis.expire(resetKey, 300);

    const resetRes = await apiRequest(baseUrl, '/api/v1/auth/reset-password', {
      method: 'POST',
      body: { email: studentEmail, otp: resetOtp, newPassword },
    });
    assert.equal(resetRes.status, 200);

    // Login with new password + logout
    const studentJar2 = new CookieJar();
    const loginNew = await apiRequest(baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: studentEmail, password: newPassword },
      jar: studentJar2,
    });
    assert.equal(loginNew.status, 200);

    const logoutRes = await apiRequest(baseUrl, '/api/v1/auth/logout', {
      method: 'POST',
      jar: studentJar2,
    });
    assert.equal(logoutRes.status, 200);
    console.log('PASS [8]: Password reset & logout passed');

    // 9. Super Admin creates TPO, manages permissions, and TPO RBAC enforced
    const saJar = new CookieJar();
    const saLogin = await apiRequest(baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: superAdminEmail, password: testPassword },
      jar: saJar,
    });
    assert.equal(saLogin.status, 200);
    assert.equal((await apiRequest(baseUrl, '/api/v1/auth/rbac/super-admin', { jar: saJar })).status, 200);
    assert.equal((await apiRequest(baseUrl, '/api/v1/auth/rbac/tpo', { jar: saJar })).status, 403);

    const createTpoRes = await apiRequest(baseUrl, '/api/v1/admin/tpos', {
      method: 'POST',
      jar: saJar,
      body: { email: tpoEmail, password: testPassword },
    });
    assert.equal(createTpoRes.status, 201);
    const createdTpoId = (createTpoRes.json.data as { tpo: { id: string } }).tpo.id;
    createdUserIds.push(createdTpoId);

    // TPO logs in and checks permissions
    const tpoJar = new CookieJar();
    assert.equal(
      (
        await apiRequest(baseUrl, '/api/v1/auth/login', {
          method: 'POST',
          body: { email: tpoEmail, password: testPassword },
          jar: tpoJar,
        })
      ).status,
      200
    );
    assert.equal((await apiRequest(baseUrl, '/api/v1/auth/rbac/tpo', { jar: tpoJar })).status, 200);
    assert.equal((await apiRequest(baseUrl, '/api/v1/auth/rbac/super-admin', { jar: tpoJar })).status, 403);
    assert.equal((await apiRequest(baseUrl, '/api/v1/admin/tpos', { jar: tpoJar })).status, 403);
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/tpo/announcements-access-check', { jar: tpoJar })).status,
      200
    );

    // Super Admin revokes TPO's canManageAnnouncements permission -> TPO gets 403
    const patchPermRes = await apiRequest(baseUrl, `/api/v1/admin/tpos/${createdTpoId}`, {
      method: 'PATCH',
      jar: saJar,
      body: { permissions: { canManageAnnouncements: false } },
    });
    assert.equal(patchPermRes.status, 200);
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/tpo/announcements-access-check', { jar: tpoJar })).status,
      403
    );

    // Super Admin suspends TPO -> TPO active session immediately invalidated
    const suspendRes = await apiRequest(baseUrl, `/api/v1/admin/tpos/${createdTpoId}`, {
      method: 'PATCH',
      jar: saJar,
      body: { status: 'SUSPENDED' },
    });
    assert.equal(suspendRes.status, 200);
    assert.equal((await apiRequest(baseUrl, '/api/v1/tpo/permissions', { jar: tpoJar })).status, 401);

    // Super Admin views audit logs
    const logsRes = await apiRequest(baseUrl, '/api/v1/admin/audit-logs?limit=10', { jar: saJar });
    assert.equal(logsRes.status, 200);
    console.log('PASS [9]: Super Admin TPO creation, permission toggles, suspension & audit logs passed');
  } finally {
    // Cleanup only synthetic test records created by this run
    await redis.del(
      `otp:verify:${hashEmailKey(studentEmail)}`,
      `otp:cd:verify:${hashEmailKey(studentEmail)}`,
      `otp:reset:${hashEmailKey(studentEmail)}`,
      `otp:cd:reset:${hashEmailKey(studentEmail)}`
    );
    if (createdUserIds.length > 0) {
      await prisma.portalSetting.deleteMany({
        where: { key: { in: createdUserIds.map((id) => `tpo_permissions:${id}`) } },
      });
      await prisma.auditLog.deleteMany({
        where: { actorId: { in: createdUserIds } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    server.close();
    await prisma.$disconnect();
    redis.disconnect();
  }
}

runTests()
  .then(() => {
    console.log('ALL PHASE 1B INTEGRATION & SECURITY TESTS PASSED.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('PHASE 1B TEST FAILED:', err);
    process.exit(1);
  });

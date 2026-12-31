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
  const saEmail = `p4a.sa.${ts}@local.example.invalid`;
  const tpoEmail = `p4a.tpo.${ts}@${domain}`;
  const studentEmail = `p4a.student.${ts}@${domain}`;
  const pass = 'Phase4aTest!2026';

  const createdUserIds: string[] = [];
  const createdMemberIds: string[] = [];
  const createdRuleIds: string[] = [];
  const createdTrainingIds: string[] = [];
  const createdHigherEdIds: string[] = [];

  const prevVisibility = await prisma.portalSetting.findUnique({ where: { key: 'content_visibility' } });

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
            create: { fullName: 'Phase4a Student', rollNumber: `P4A-${ts}` },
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

    // 1. Invalid UUID & malformed URLs rejected
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/tpo/rules/not-a-uuid', {
        method: 'PATCH',
        jar: tpoJar,
        body: { title: 'Test' },
      })).status,
      400
    );
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/tpo/higher-education', {
        method: 'POST',
        jar: tpoJar,
        body: { title: 'Bad URL', externalUrl: 'javascript:alert(1)' },
      })).status,
      400
    );
    console.log('PASS [P4A-1]: Invalid UUIDs and unsafe URLs rejected (400)');

    // 2. Department Structure CRUD (with optional email/phone) & cache invalidation
    const memActive = await apiRequest(baseUrl, '/api/v1/tpo/department-structure', {
      method: 'POST',
      jar: tpoJar,
      body: { fullName: `Faculty Member ${ts}`, designation: 'T&P Officer', email: '', phone: '', isActive: true },
    });
    assert.equal(memActive.status, 201);
    const activeMemId = (memActive.json.data as { item: { id: string } }).item.id;
    createdMemberIds.push(activeMemId);

    const memInactive = await apiRequest(baseUrl, '/api/v1/tpo/department-structure', {
      method: 'POST',
      jar: tpoJar,
      body: { fullName: `Inactive Member ${ts}`, designation: 'Staff', isActive: false },
    });
    assert.equal(memInactive.status, 201);
    const inactiveMemId = (memInactive.json.data as { item: { id: string } }).item.id;
    createdMemberIds.push(inactiveMemId);

    // Public/Student read only shows active member
    const pubMem = await apiRequest(baseUrl, '/api/v1/department-structure', { jar: studentJar });
    assert.equal(pubMem.status, 200);
    const memIds = (pubMem.json.data as { items: Array<{ id: string }> }).items.map((i) => i.id);
    assert.equal(memIds.includes(activeMemId), true);
    assert.equal(memIds.includes(inactiveMemId), false);
    console.log('PASS [P4A-2]: Department Structure CRUD, optional contacts & active filtering passed');

    // 3. Rules & Regulations CRUD + publish/unpublish
    const ruleRes = await apiRequest(baseUrl, '/api/v1/tpo/rules', {
      method: 'POST',
      jar: tpoJar,
      body: { title: `Rule ${ts}`, category: 'General', content: 'Rule details here.', isPublished: false },
    });
    assert.equal(ruleRes.status, 201);
    const ruleId = (ruleRes.json.data as { item: { id: string } }).item.id;
    createdRuleIds.push(ruleId);

    const pubRulesBefore = await apiRequest(baseUrl, '/api/v1/rules', { jar: studentJar });
    assert.equal((pubRulesBefore.json.data as { items: Array<{ id: string }> }).items.some((r) => r.id === ruleId), false);

    assert.equal((await apiRequest(baseUrl, `/api/v1/tpo/rules/${ruleId}/publish`, { method: 'POST', jar: tpoJar })).status, 200);
    const pubRulesAfter = await apiRequest(baseUrl, '/api/v1/rules', { jar: studentJar });
    assert.equal((pubRulesAfter.json.data as { items: Array<{ id: string }> }).items.some((r) => r.id === ruleId), true);
    console.log('PASS [P4A-3]: Rules CRUD, draft hiding & publish cache invalidation passed');

    // 4. Training & Resources + archive & safe delete
    const trRes = await apiRequest(baseUrl, '/api/v1/tpo/trainings', {
      method: 'POST',
      jar: tpoJar,
      body: { title: `Aptitude Session ${ts}`, category: 'TECHNICAL', status: 'PUBLISHED' },
    });
    assert.equal(trRes.status, 201);
    const trId = (trRes.json.data as { item: { id: string } }).item.id;
    createdTrainingIds.push(trId);

    const resAdd = await apiRequest(baseUrl, `/api/v1/tpo/trainings/${trId}/resources`, {
      method: 'POST',
      jar: tpoJar,
      body: { title: 'Slides', urlOrKey: 'https://example.invalid/slides.pdf', resourceType: 'PDF' },
    });
    assert.equal(resAdd.status, 201);

    const pubTr = await apiRequest(baseUrl, '/api/v1/trainings?category=TECHNICAL', { jar: studentJar });
    assert.equal((pubTr.json.data as { items: Array<{ id: string }> }).items.some((t) => t.id === trId), true);

    // Archive hides from public read
    assert.equal((await apiRequest(baseUrl, `/api/v1/tpo/trainings/${trId}/archive`, { method: 'POST', jar: tpoJar })).status, 200);
    const pubTrArch = await apiRequest(baseUrl, '/api/v1/trainings', { jar: studentJar });
    assert.equal((pubTrArch.json.data as { items: Array<{ id: string }> }).items.some((t) => t.id === trId), false);

    // Safe permanent delete including child resources
    assert.equal((await apiRequest(baseUrl, `/api/v1/tpo/trainings/${trId}`, { method: 'DELETE', jar: tpoJar })).status, 200);
    console.log('PASS [P4A-4]: Trainings & resources CRUD, archive & safe cascade delete passed');

    // 5. Higher Education & LOR/NOR COMING_SOON defaults
    const heRes = await apiRequest(baseUrl, '/api/v1/tpo/higher-education', {
      method: 'POST',
      jar: tpoJar,
      body: { title: `Higher Ed Guide ${ts}`, content: 'Guidance details.', isPublished: true },
    });
    assert.equal(heRes.status, 201);
    const heId = (heRes.json.data as { item: { id: string } }).item.id;
    createdHigherEdIds.push(heId);

    const pubHe = await apiRequest(baseUrl, '/api/v1/higher-education', { jar: studentJar });
    assert.equal(pubHe.status, 200);
    const heData = pubHe.json.data as {
      items: Array<{ id: string }>;
      placeholders: { lorStatus: string; norStatus: string };
    };
    assert.equal(heData.placeholders.lorStatus, 'COMING_SOON');
    assert.equal(heData.placeholders.norStatus, 'COMING_SOON');
    assert.equal(heData.items.some((i) => i.id === heId), true);
    console.log('PASS [P4A-5]: Higher Education & LOR/NOR COMING_SOON defaults verified');

    // 6. TPO Overview, Visibility Rules & Granular Permission Isolation
    const overview = await apiRequest(baseUrl, '/api/v1/tpo/overview', { jar: tpoJar });
    assert.equal(overview.status, 200);

    // Student blocked from all /tpo/* endpoints
    assert.equal((await apiRequest(baseUrl, '/api/v1/tpo/overview', { jar: studentJar })).status, 403);
    assert.equal((await apiRequest(baseUrl, '/api/v1/tpo/rules', { jar: studentJar })).status, 403);

    // Super Admin disables canManageRules -> TPO gets 403 on /tpo/rules, still 200 on /tpo/overview
    assert.equal(
      (await apiRequest(baseUrl, `/api/v1/admin/tpos/${tpoId}`, {
        method: 'PATCH',
        jar: saJar,
        body: { permissions: { canManageRules: false } },
      })).status,
      200
    );
    assert.equal((await apiRequest(baseUrl, '/api/v1/tpo/rules', { jar: tpoJar })).status, 403);
    const restrictedOverview = await apiRequest(baseUrl, '/api/v1/tpo/overview', { jar: tpoJar });
    assert.equal(
      (restrictedOverview.json.data as { modules: { rules: { allowed: boolean } } }).modules.rules.allowed,
      false
    );

    // Visibility check: AUTHENTICATED_ONLY blocks unauthenticated, PUBLIC allows
    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/admin/settings/visibility', {
        method: 'PATCH',
        jar: saJar,
        body: { mode: 'AUTHENTICATED_ONLY' },
      })).status,
      200
    );
    assert.equal((await apiRequest(baseUrl, '/api/v1/rules')).status, 401);
    assert.equal((await apiRequest(baseUrl, '/api/v1/higher-education')).status, 401);

    assert.equal(
      (await apiRequest(baseUrl, '/api/v1/admin/settings/visibility', {
        method: 'PATCH',
        jar: saJar,
        body: { mode: 'PUBLIC' },
      })).status,
      200
    );
    assert.equal((await apiRequest(baseUrl, '/api/v1/rules')).status, 200);
    assert.equal((await apiRequest(baseUrl, '/api/v1/higher-education')).status, 200);

    // Verify AuditLog entries exist
    const auditLogs = await prisma.auditLog.findMany({
      where: { actorId: tpoId },
      select: { action: true },
    });
    const actions = auditLogs.map((l) => l.action);
    assert.ok(actions.includes('DEPARTMENT_MEMBER_CREATED'));
    assert.ok(actions.includes('RULE_PUBLISHED'));
    assert.ok(actions.includes('TRAINING_DELETED'));
    assert.ok(actions.includes('HIGHER_ED_CREATED'));
    console.log('PASS [P4A-6]: Overview, RBAC, visibility, and audit logging verified');
  } finally {
    if (prevVisibility) {
      await prisma.portalSetting.upsert({
        where: { key: 'content_visibility' },
        create: { key: 'content_visibility', value: prevVisibility.value as object },
        update: { value: prevVisibility.value as object },
      });
    } else {
      await prisma.portalSetting.deleteMany({ where: { key: 'content_visibility' } });
    }
    await redis.del('cache:structure:active', 'cache:rules:published', 'cache:higher_ed:published');
    if (createdMemberIds.length) await prisma.departmentMember.deleteMany({ where: { id: { in: createdMemberIds } } });
    if (createdRuleIds.length) await prisma.ruleDocument.deleteMany({ where: { id: { in: createdRuleIds } } });
    if (createdTrainingIds.length) await prisma.trainingProgram.deleteMany({ where: { id: { in: createdTrainingIds } } });
    if (createdHigherEdIds.length) await prisma.higherEdResource.deleteMany({ where: { id: { in: createdHigherEdIds } } });
    if (createdUserIds.length) {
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
    console.log('ALL PHASE 4A API INTEGRATION TESTS PASSED.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('PHASE 4A TEST FAILED:', err);
    process.exit(1);
  });

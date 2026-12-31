import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';
import { hashPassword } from '../lib/security.js';

/**
 * Protected one-time Super Admin bootstrap script.
 * Safeguards:
 * 1. Refuses to run unless ALLOW_SUPER_ADMIN_BOOTSTRAP=true is explicitly set.
 * 2. Requires BOOTSTRAP_SUPER_ADMIN_EMAIL & BOOTSTRAP_SUPER_ADMIN_PASSWORD (no defaults/hardcoding).
 * 3. Runs inside a Serializable transaction and aborts if ANY SUPER_ADMIN already exists.
 * 4. Writes BOOTSTRAP_SUPER_ADMIN_CREATED audit log record.
 */
async function main(): Promise<void> {
  if (!env.ALLOW_SUPER_ADMIN_BOOTSTRAP) {
    throw new Error(
      'Bootstrap blocked: set ALLOW_SUPER_ADMIN_BOOTSTRAP=true explicitly for one-time initialization.'
    );
  }

  const email = env.BOOTSTRAP_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.BOOTSTRAP_SUPER_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'Bootstrap blocked: BOOTSTRAP_SUPER_ADMIN_EMAIL and BOOTSTRAP_SUPER_ADMIN_PASSWORD are required.'
    );
  }

  const passwordHash = await hashPassword(password);

  const created = await prisma.$transaction(
    async (tx) => {
      const existingCount = await tx.user.count({
        where: { role: 'SUPER_ADMIN' },
      });

      if (existingCount > 0) {
        throw new Error(
          'Bootstrap aborted: a SUPER_ADMIN account already exists. Repeated bootstrap is forbidden.'
        );
      }

      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: 'SUPER_ADMIN',
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorRole: 'SUPER_ADMIN',
          action: 'BOOTSTRAP_SUPER_ADMIN_CREATED',
          entityType: 'User',
          entityId: user.id,
          metadata: { email: user.email },
        },
      });

      return user;
    },
    { isolationLevel: 'Serializable' }
  );

  logger.info(
    { userId: created.id, email: created.email },
    'One-time SUPER_ADMIN bootstrap completed. Unset bootstrap env vars immediately.'
  );
}

main()
  .catch((err) => {
    logger.error({ err }, 'Super Admin bootstrap failed');
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

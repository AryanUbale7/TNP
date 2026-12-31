import { Router } from 'express';
import { prisma } from '../../lib/prisma.js';
import { getRedisMemorySnapshot, redis } from '../../lib/redis.js';

export const healthRouter = Router();

// Liveness check — process is running
healthRouter.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  });
});

// Readiness check — verifies PostgreSQL, Redis connectivity, and Redis memory pressure
healthRouter.get('/ready', async (_req, res) => {
  let postgresOk = false;
  let redisOk = false;

  try {
    await prisma.$queryRaw`SELECT 1`;
    postgresOk = true;
  } catch {
    postgresOk = false;
  }

  try {
    const pong = await redis.ping();
    redisOk = pong === 'PONG';
  } catch {
    redisOk = false;
  }

  const redisMemory = redisOk
    ? await getRedisMemorySnapshot()
    : { usedBytes: 0, maxBytes: 0, usagePercent: null, policy: 'unknown', status: 'unknown' as const };

  const ready = postgresOk && redisOk && redisMemory.status !== 'critical';

  res.status(ready ? 200 : 503).json({
    success: ready,
    data: {
      status: ready ? 'ready' : 'degraded',
      checks: {
        postgres: postgresOk ? 'up' : 'down',
        redis: redisOk ? 'up' : 'down',
        redisMemory,
      },
    },
  });
});

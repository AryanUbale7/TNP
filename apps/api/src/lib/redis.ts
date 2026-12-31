import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { logger } from './logger.js';

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: true,
});

redis.on('error', (err) => {
  logger.error({ err }, 'Redis client error');
});

export interface RedisMemorySnapshot {
  usedBytes: number;
  maxBytes: number;
  usagePercent: number | null;
  policy: string;
  status: 'ok' | 'warning' | 'critical' | 'unknown';
}

/**
 * Inspects Redis memory usage and eviction policy so `noeviction` write failures
 * can be detected early before BullMQ or OTP writes fail.
 */
export async function getRedisMemorySnapshot(): Promise<RedisMemorySnapshot> {
  try {
    const info = await redis.info('memory');
    const usedMatch = info.match(/used_memory:(\d+)/);
    const maxMatch = info.match(/maxmemory:(\d+)/);
    const policyMatch = info.match(/maxmemory_policy:([^\r\n]+)/);

    const usedBytes = usedMatch ? Number(usedMatch[1]) : 0;
    const maxBytes = maxMatch ? Number(maxMatch[1]) : 0;
    const policy = policyMatch ? policyMatch[1].trim() : 'unknown';

    if (maxBytes <= 0) {
      return { usedBytes, maxBytes, usagePercent: null, policy, status: 'ok' };
    }

    const usagePercent = Math.round((usedBytes / maxBytes) * 10000) / 100;
    let status: RedisMemorySnapshot['status'] = 'ok';
    if (usagePercent >= env.REDIS_MEMORY_CRITICAL_PERCENT) {
      status = 'critical';
    } else if (usagePercent >= env.REDIS_MEMORY_WARN_PERCENT) {
      status = 'warning';
    }

    return { usedBytes, maxBytes, usagePercent, policy, status };
  } catch (err) {
    logger.error({ err }, 'Failed to read Redis memory snapshot');
    return {
      usedBytes: 0,
      maxBytes: 0,
      usagePercent: null,
      policy: 'unknown',
      status: 'unknown',
    };
  }
}

export async function isRedisMemorySafeForWrites(): Promise<boolean> {
  const snapshot = await getRedisMemorySnapshot();
  if (snapshot.status === 'critical') {
    logger.warn({ snapshot }, 'Redis memory is critical under noeviction policy');
    return false;
  }
  return snapshot.status !== 'unknown';
}

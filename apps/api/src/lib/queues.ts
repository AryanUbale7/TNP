import { Queue } from 'bullmq';
import { env } from '../config/env.js';
import { AppError } from './errors.js';
import { isRedisMemorySafeForWrites } from './redis.js';

export const EMAIL_QUEUE_NAME = 'email';
export const MAINTENANCE_QUEUE_NAME = 'maintenance';

export const emailQueue = new Queue(EMAIL_QUEUE_NAME, {
  connection: { url: env.REDIS_URL },
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export const maintenanceQueue = new Queue(MAINTENANCE_QUEUE_NAME, {
  connection: { url: env.REDIS_URL },
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: 'fixed', delay: 10000 },
    removeOnComplete: 50,
    removeOnFail: 100,
  },
});

export interface SendOtpJobPayload {
  to: string;
  otp: string;
  purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD';
}

/**
 * Enqueues an email job with queue-capacity and Redis memory safeguards
 * so `noeviction` memory exhaustion degrades gracefully instead of crashing.
 */
export async function enqueueOtpEmail(payload: SendOtpJobPayload): Promise<void> {
  const memorySafe = await isRedisMemorySafeForWrites();
  if (!memorySafe) {
    throw new AppError(
      503,
      'SERVICE_CAPACITY_EXCEEDED',
      'Email queue is temporarily unavailable due to capacity limits. Please try again shortly.'
    );
  }

  const counts = await emailQueue.getJobCounts('waiting', 'delayed');
  const pending = (counts.waiting ?? 0) + (counts.delayed ?? 0);

  if (pending >= env.EMAIL_QUEUE_MAX_WAITING) {
    throw new AppError(
      503,
      'QUEUE_CAPACITY_REACHED',
      'Email queue is currently busy. Please retry in a few moments.'
    );
  }

  await emailQueue.add(`send-otp-${payload.purpose.toLowerCase()}`, payload);
}

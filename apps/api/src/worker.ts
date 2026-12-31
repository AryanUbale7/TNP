import { Worker } from 'bullmq';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { EMAIL_QUEUE_NAME, type SendOtpJobPayload } from './lib/queues.js';
import { emailProvider } from './providers/email/index.js';

const worker = new Worker<SendOtpJobPayload>(
  EMAIL_QUEUE_NAME,
  async (job) => {
    const { to, otp, purpose } = job.data;
    const subject =
      purpose === 'VERIFY_EMAIL'
        ? 'Verify your College T&P Portal email'
        : 'Reset your College T&P Portal password';

    await emailProvider.send({
      to,
      subject,
      text: `Your one-time verification code is ${otp}. It expires in ${Math.floor(env.OTP_TTL_SECONDS / 60)} minutes.`,
    });
  },
  {
    connection: { url: env.REDIS_URL },
    concurrency: 3,
  }
);

worker.on('completed', (job) => {
  logger.info({ jobId: job.id, name: job.name }, 'Email job completed');
});

worker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, name: job?.name, err }, 'Email job failed');
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'Shutting down BullMQ worker');
  await worker.close();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

logger.info({ queue: EMAIL_QUEUE_NAME }, 'BullMQ worker started');

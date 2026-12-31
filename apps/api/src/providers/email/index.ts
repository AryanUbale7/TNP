import { env } from '../../config/env.js';
import { ConsoleEmailAdapter } from './console-email.adapter.js';
import { MailpitEmailAdapter } from './mailpit-email.adapter.js';
import type { EmailProvider } from './email.interface.js';

export function createEmailProvider(): EmailProvider {
  if (env.EMAIL_DRIVER === 'console') {
    return new ConsoleEmailAdapter();
  }
  if (env.EMAIL_DRIVER === 'mailpit') {
    return new MailpitEmailAdapter();
  }

  // Production SMTP / Resend / SES adapters will be added before production testing.
  throw new Error(
    `EMAIL_DRIVER="${env.EMAIL_DRIVER}" is not yet enabled in Phase 1A local-first scaffold.`
  );
}

export const emailProvider = createEmailProvider();

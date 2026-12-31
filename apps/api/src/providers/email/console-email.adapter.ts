import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import type { EmailMessage, EmailProvider } from './email.interface.js';

/**
 * Development-only email adapter that writes messages to stdout without external delivery.
 */
export class ConsoleEmailAdapter implements EmailProvider {
  async send(message: EmailMessage): Promise<void> {
    if (env.NODE_ENV === 'production') {
      throw new Error('ConsoleEmailAdapter cannot be used in production.');
    }
    logger.info(
      {
        emailDriver: 'console',
        to: message.to,
        subject: message.subject,
      },
      'DEV email dispatched (console adapter; body/OTP omitted from logs)'
    );
  }
}

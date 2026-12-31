import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';
import type { EmailMessage, EmailProvider } from './email.interface.js';

export class MailpitEmailAdapter implements EmailProvider {
  private readonly transport = nodemailer.createTransport({
    host: '127.0.0.1',
    port: env.SMTP_PORT,
    secure: false,
    connectionTimeout: 5_000,
    greetingTimeout: 5_000,
    socketTimeout: 10_000,
  });

  async send(message: EmailMessage): Promise<void> {
    if (env.NODE_ENV === 'production') {
      throw new Error('MailpitEmailAdapter cannot be used in production.');
    }
    await this.transport.sendMail({ from: env.EMAIL_FROM, ...message });
  }
}

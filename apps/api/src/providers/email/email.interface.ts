export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Email provider abstraction so local development (console/Mailpit) can later
 * switch cleanly to a production transactional email provider via env vars.
 */
export interface EmailProvider {
  send(message: EmailMessage): Promise<void>;
}

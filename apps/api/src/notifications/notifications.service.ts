import { Global, Injectable, Logger, Module } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { type NotificationTemplate, renderEmail } from './templates.js';

export type { NotificationTemplate } from './templates.js';

export type NotificationChannel = 'email';

export interface Notification {
  channel: NotificationChannel;
  to: string;
  template: NotificationTemplate;
  data: Record<string, unknown>;
}

/** Staff alert groups (from the owner): who hears about what. */
export type AlertGroup = 'orders' | 'payments';

function list(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

/**
 * Sends email through SMTP (any provider: Gmail, Amazon SES, …), set with SMTP_* env vars.
 * With no SMTP settings it only logs, so development never emails real people.
 * Sending problems are logged and never break the order or payment that triggered them.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger('Notifications');
  private readonly transport: Transporter | null;
  private readonly from = process.env.MAIL_FROM ?? 'Boldstone Coffee <hello@boldstonecoffee.com>';
  private readonly webUrl = process.env.WEB_URL ?? 'http://localhost:3000';
  private readonly alertTo: Record<AlertGroup, string[]> = {
    // New orders, wholesale enquiries, low stock.
    orders: list(process.env.ALERT_EMAILS_ORDERS),
    // Failed subscription payments.
    payments: list(process.env.ALERT_EMAILS_PAYMENTS),
  };
  /** Kept in memory so tests and scripts can inspect what was sent. */
  readonly outbox: Notification[] = [];

  constructor() {
    const host = process.env.SMTP_HOST;
    this.transport = host
      ? nodemailer.createTransport({
          host,
          port: Number(process.env.SMTP_PORT ?? 587),
          secure: Number(process.env.SMTP_PORT ?? 587) === 465,
          auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? '' } : undefined,
        })
      : null;
  }

  async send(notification: Notification): Promise<void> {
    this.outbox.push(notification);
    const email = renderEmail(notification.template, notification.data, this.webUrl);
    if (!this.transport) {
      this.logger.log(`[email, not sent: SMTP not set] ${notification.template} → ${notification.to}: ${email.subject}`);
      return;
    }
    try {
      await this.transport.sendMail({ from: this.from, to: notification.to, subject: email.subject, text: email.text, html: email.html });
      this.logger.log(`[email] ${notification.template} → ${notification.to}`);
    } catch (err) {
      this.logger.error(`[email] ${notification.template} → ${notification.to} failed: ${(err as Error).message}`);
    }
  }

  /** Email the staff who look after this kind of thing. */
  async alertStaff(group: AlertGroup, template: NotificationTemplate, data: Record<string, unknown>): Promise<void> {
    const recipients = this.alertTo[group];
    if (recipients.length === 0) {
      this.logger.log(`[staff alert, no ALERT_EMAILS_${group.toUpperCase()} set] ${template} ${JSON.stringify(data)}`);
      this.outbox.push({ channel: 'email', to: `staff:${group}`, template, data });
      return;
    }
    for (const to of recipients) await this.send({ channel: 'email', to, template, data });
  }
}

@Global()
@Module({
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}

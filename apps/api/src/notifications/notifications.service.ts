import { Global, Injectable, Logger, Module } from '@nestjs/common';

export type NotificationChannel = 'email' | 'sms' | 'whatsapp';

export type NotificationTemplate =
  | 'order.received'
  | 'subscription.reminder'
  | 'subscription.renewal-created'
  | 'subscription.renewal-failed'
  | 'inquiry.received';

export interface Notification {
  channel: NotificationChannel;
  to: string;
  template: NotificationTemplate;
  data: Record<string, unknown>;
}

/**
 * Notification stub. Today it only logs; later each channel gets a real sender
 * (email provider, SMS gateway, WhatsApp Business API) behind this same method.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger('Notifications');
  /** Kept in memory so tests and scripts can inspect what would have been sent. */
  readonly outbox: Notification[] = [];

  async send(notification: Notification): Promise<void> {
    this.outbox.push(notification);
    this.logger.log(`[${notification.channel}] ${notification.template} → ${notification.to} ${JSON.stringify(notification.data)}`);
  }
}

@Global()
@Module({
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}

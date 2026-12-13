import { Module } from '@nestjs/common';
import { AccountModule } from './account/account.module.js';
import { AdminModule } from './admin/admin.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { HealthModule } from './health/health.module.js';
import { InquiriesModule } from './inquiries/inquiries.module.js';
import { InventoryModule } from './inventory/inventory.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { LotsModule } from './lots/lots.module.js';
import { NewsletterModule } from './newsletter/newsletter.module.js';
import { NotificationsModule } from './notifications/notifications.service.js';
import { OrdersModule } from './orders/orders.module.js';
import { OriginsModule } from './origins/origins.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SubscriptionsModule } from './subscriptions/subscriptions.module.js';
import { TraceModule } from './trace/trace.module.js';

@Module({
  imports: [
    // infrastructure (global)
    PrismaModule,
    AuditModule,
    NotificationsModule,
    InventoryModule,
    PaymentsModule,
    AuthModule,
    // shop and B2B
    CatalogModule,
    OriginsModule,
    LotsModule,
    TraceModule,
    OrdersModule,
    InquiriesModule,
    SubscriptionsModule,
    NewsletterModule,
    // signed-in areas
    AccountModule,
    AdminModule,
    // background jobs (BullMQ, when REDIS_URL is set)
    JobsModule.register(),
    HealthModule,
  ],
})
export class AppModule {}

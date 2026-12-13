import 'reflect-metadata';
import 'dotenv/config';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AuditModule } from '../src/audit/audit.module.js';
import { CatalogModule } from '../src/catalog/catalog.module.js';
import { InventoryModule } from '../src/inventory/inventory.module.js';
import { NotificationsModule } from '../src/notifications/notifications.service.js';
import { PaymentsModule } from '../src/payments/payments.module.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { AdminModule } from '../src/admin/admin.module.js';
import { AuthModule } from '../src/auth/auth.module.js';
import { OrdersModule } from '../src/orders/orders.module.js';
import { SubscriptionsModule } from '../src/subscriptions/subscriptions.module.js';

/** The app without HTTP and without the BullMQ worker — for one-off ops scripts. */
@Module({
  imports: [
    PrismaModule,
    AuditModule,
    NotificationsModule,
    InventoryModule,
    PaymentsModule,
    AuthModule,
    CatalogModule,
    OrdersModule,
    SubscriptionsModule, // no queue: scripts call the services directly
    AdminModule,
  ],
})
class ScriptModule {}

export function createScriptContext() {
  return NestFactory.createApplicationContext(ScriptModule, { logger: ['log', 'warn', 'error'] });
}

export function argValue(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

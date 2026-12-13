import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module.js';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module.js';
import { AdminCatalogService } from './admin-catalog.service.js';
import { AdminController } from './admin.controller.js';
import { AdminExportService } from './admin-export.service.js';
import { AdminOrdersService } from './admin-orders.service.js';
import { AdminPeopleService } from './admin-people.service.js';
import { AdminRoastsService } from './admin-roasts.service.js';

@Module({
  imports: [OrdersModule, SubscriptionsModule],
  controllers: [AdminController],
  providers: [AdminOrdersService, AdminRoastsService, AdminPeopleService, AdminCatalogService, AdminExportService],
  exports: [AdminCatalogService],
})
export class AdminModule {}

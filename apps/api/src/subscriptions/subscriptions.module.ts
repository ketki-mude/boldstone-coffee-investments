import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { SubscriptionChangesService } from './subscription-changes.service.js';
import { SubscriptionsService } from './subscriptions.service.js';

/** Renewals (run by the jobs module or by hand) and changes from customers and staff. */
@Module({
  imports: [CatalogModule],
  providers: [SubscriptionsService, SubscriptionChangesService],
  exports: [SubscriptionsService, SubscriptionChangesService],
})
export class SubscriptionsModule {}

import { BullModule } from '@nestjs/bullmq';
import { type DynamicModule, Injectable, Logger, Module, type OnModuleInit } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module.js';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module.js';
import {
  SUBSCRIPTIONS_QUEUE,
  SubscriptionsProcessor,
  SubscriptionsScheduler,
} from '../subscriptions/subscriptions.worker.js';
import { MAINTENANCE_QUEUE, MaintenanceProcessor, MaintenanceScheduler } from './maintenance.worker.js';

@Injectable()
class QueueDisabledNotice implements OnModuleInit {
  onModuleInit(): void {
    new Logger('Jobs').warn(
      'REDIS_URL is not set: background jobs are off. Run them by hand with `npm run jobs:subscriptions` and `npm run jobs:maintenance`.',
    );
  }
}

/** Background jobs on BullMQ: daily subscription renewals and hourly housekeeping. */
@Module({})
export class JobsModule {
  static register(redisUrl = process.env.REDIS_URL): DynamicModule {
    if (!redisUrl) return { module: JobsModule, providers: [QueueDisabledNotice] };
    return {
      module: JobsModule,
      imports: [
        SubscriptionsModule,
        OrdersModule,
        BullModule.forRoot({ connection: { url: redisUrl, maxRetriesPerRequest: null } }),
        BullModule.registerQueue({ name: SUBSCRIPTIONS_QUEUE }, { name: MAINTENANCE_QUEUE }),
      ],
      providers: [SubscriptionsProcessor, SubscriptionsScheduler, MaintenanceProcessor, MaintenanceScheduler],
    };
  }
}

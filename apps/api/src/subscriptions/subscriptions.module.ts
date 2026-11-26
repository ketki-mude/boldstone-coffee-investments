import { BullModule } from '@nestjs/bullmq';
import { type DynamicModule, Injectable, Logger, Module, type OnModuleInit } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { SubscriptionsService } from './subscriptions.service.js';
import { SUBSCRIPTIONS_QUEUE, SubscriptionsProcessor, SubscriptionsScheduler } from './subscriptions.worker.js';

@Injectable()
class QueueDisabledNotice implements OnModuleInit {
  onModuleInit(): void {
    new Logger('Subscriptions').warn(
      'REDIS_URL is not set — the daily subscriptions job is disabled. Run it by hand with `npm run jobs:subscriptions`.',
    );
  }
}

@Module({})
export class SubscriptionsModule {
  /** With REDIS_URL: BullMQ worker + daily scheduler. Without it: service only (the app still boots). */
  static register(redisUrl = process.env.REDIS_URL, opts: { announceDisabled?: boolean } = {}): DynamicModule {
    if (!redisUrl) {
      return {
        module: SubscriptionsModule,
        imports: [CatalogModule],
        providers: [SubscriptionsService, ...(opts.announceDisabled === false ? [] : [QueueDisabledNotice])],
        exports: [SubscriptionsService],
      };
    }
    return {
      module: SubscriptionsModule,
      imports: [
        CatalogModule,
        BullModule.forRoot({ connection: { url: redisUrl, maxRetriesPerRequest: null } }),
        BullModule.registerQueue({ name: SUBSCRIPTIONS_QUEUE }),
      ],
      providers: [SubscriptionsService, SubscriptionsProcessor, SubscriptionsScheduler],
      exports: [SubscriptionsService],
    };
  }
}

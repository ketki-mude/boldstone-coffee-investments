import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import type { Job, Queue } from 'bullmq';
import { type DailyRunReport, SubscriptionsService } from './subscriptions.service.js';

export const SUBSCRIPTIONS_QUEUE = 'subscriptions';
export const DAILY_SCHEDULER_ID = 'subscriptions-daily';

/** Runs the daily renewal job. */
@Processor(SUBSCRIPTIONS_QUEUE)
export class SubscriptionsProcessor extends WorkerHost {
  constructor(private readonly subscriptions: SubscriptionsService) {
    super();
  }

  async process(job: Job): Promise<DailyRunReport> {
    return this.subscriptions.runDaily(job.data?.now ? new Date(job.data.now) : new Date());
  }
}

/** Registers the repeatable job: every day at 06:00 Melbourne time. Idempotent across restarts. */
@Injectable()
export class SubscriptionsScheduler implements OnModuleInit {
  private readonly logger = new Logger(SubscriptionsScheduler.name);

  constructor(@InjectQueue(SUBSCRIPTIONS_QUEUE) private readonly queue: Queue) {}

  async onModuleInit(): Promise<void> {
    await this.queue.upsertJobScheduler(
      DAILY_SCHEDULER_ID,
      { pattern: '0 6 * * *', tz: 'Australia/Melbourne' },
      { name: 'run-daily', data: {}, opts: { removeOnComplete: 30, removeOnFail: 100 } },
    );
    this.logger.log('Daily subscriptions job scheduled for 06:00 Australia/Melbourne');
  }
}

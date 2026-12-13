import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import type { Job, Queue } from 'bullmq';
import { type ExpiryReport, UnpaidOrdersService } from '../orders/unpaid-orders.service.js';

export const MAINTENANCE_QUEUE = 'maintenance';
export const HOURLY_SCHEDULER_ID = 'maintenance-hourly';

/** Hourly housekeeping: cancel checkout orders that were never paid, so their stock is free again. */
@Processor(MAINTENANCE_QUEUE)
export class MaintenanceProcessor extends WorkerHost {
  constructor(private readonly unpaid: UnpaidOrdersService) {
    super();
  }

  async process(job: Job): Promise<ExpiryReport> {
    return this.unpaid.expire(job.data?.now ? new Date(job.data.now) : new Date());
  }
}

@Injectable()
export class MaintenanceScheduler implements OnModuleInit {
  private readonly logger = new Logger(MaintenanceScheduler.name);

  constructor(@InjectQueue(MAINTENANCE_QUEUE) private readonly queue: Queue) {}

  async onModuleInit(): Promise<void> {
    await this.queue.upsertJobScheduler(
      HOURLY_SCHEDULER_ID,
      { pattern: '7 * * * *' },
      { name: 'run-hourly', data: {}, opts: { removeOnComplete: 48, removeOnFail: 100 } },
    );
    this.logger.log('Hourly maintenance job scheduled (unpaid checkout orders)');
  }
}

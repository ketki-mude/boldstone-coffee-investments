import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import type { Actor } from '../common/actor.js';
import { type Db, PrismaService } from '../prisma/prisma.service.js';

export interface AuditEntry {
  actor: Actor;
  /** dot.separated verb, e.g. "order.created" */
  action: string;
  entity: string;
  entityId: string;
  data?: Prisma.InputJsonValue;
}

/** Append-only log of every write: who (human, agent or system) did what to which record. */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuditEntry, db: Db = this.prisma): Promise<void> {
    await db.auditLog.create({
      data: {
        actorType: entry.actor.type,
        actorId: entry.actor.id,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        ...(entry.data === undefined ? {} : { data: entry.data }),
      },
    });
  }
}

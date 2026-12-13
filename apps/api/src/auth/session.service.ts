import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { SessionResult, StaffRole } from '@boldstone/shared';
import { PrismaService } from '../prisma/prisma.service.js';

export const CUSTOMER_SESSION_DAYS = 30;
export const STAFF_SESSION_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Don't write lastSeenAt on every request. */
const TOUCH_EVERY_MS = 5 * 60 * 1000;

export interface SignedInCustomer {
  id: string;
  email: string;
  fullName: string;
}

export interface SignedInStaff {
  id: string;
  username: string;
  name: string;
  roles: StaffRole[];
  sessionId: string;
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Sessions for customers (Google sign-in) and staff (username + password).
 * The browser cookie holds a random 256-bit token; only its SHA-256 hash is stored,
 * so a database leak doesn't hand out working sessions.
 */
@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async createForCustomer(customerId: string, now = new Date()): Promise<SessionResult> {
    return this.create({ kind: 'CUSTOMER', customerId }, CUSTOMER_SESSION_DAYS, now);
  }

  async createForStaff(staffId: string, now = new Date()): Promise<SessionResult> {
    return this.create({ kind: 'STAFF', staffId }, STAFF_SESSION_DAYS, now);
  }

  private async create(
    subject: { kind: 'CUSTOMER'; customerId: string } | { kind: 'STAFF'; staffId: string },
    days: number,
    now: Date,
  ): Promise<SessionResult> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(now.getTime() + days * DAY_MS);
    await this.prisma.session.create({ data: { ...subject, tokenHash: hashToken(token), expiresAt } });
    return { token, expiresAt: expiresAt.toISOString() };
  }

  async customer(token: string | undefined, now = new Date()): Promise<SignedInCustomer | null> {
    if (!token) return null;
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { customer: true },
    });
    if (!session || session.kind !== 'CUSTOMER' || !session.customer || session.expiresAt <= now) return null;
    if (session.customer.accountDeletedAt) return null;
    await this.touch(session.id, session.lastSeenAt, now);
    return { id: session.customer.id, email: session.customer.email, fullName: session.customer.fullName };
  }

  async staff(token: string | undefined, now = new Date()): Promise<SignedInStaff | null> {
    if (!token) return null;
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { staff: true },
    });
    if (!session || session.kind !== 'STAFF' || !session.staff || session.expiresAt <= now) return null;
    if (!session.staff.isActive) return null;
    await this.touch(session.id, session.lastSeenAt, now);
    const { id, username, name, roles } = session.staff;
    return { id, username, name, roles, sessionId: session.id };
  }

  async revoke(token: string | undefined): Promise<void> {
    if (!token) return;
    await this.prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  async revokeAllForStaff(staffId: string, exceptSessionId?: string): Promise<void> {
    await this.prisma.session.deleteMany({
      where: { staffId, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) },
    });
  }

  async revokeAllForCustomer(customerId: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { customerId } });
  }

  private async touch(id: string, lastSeenAt: Date, now: Date): Promise<void> {
    if (now.getTime() - lastSeenAt.getTime() < TOUCH_EVERY_MS) return;
    await this.prisma.session.update({ where: { id }, data: { lastSeenAt: now } });
  }
}

import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { SessionResult, StaffCredentials, StaffMe, StaffMember, StaffRole } from '@boldstone/shared';
import { type Actor, staffActor } from '../common/actor.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  DUMMY_HASH,
  MIN_PASSWORD_LENGTH,
  generatePassword,
  hashPassword,
  suggestUsername,
  verifyPassword,
} from './passwords.js';
import { SessionService, type SignedInStaff } from './session.service.js';

export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;
const WRONG = 'Wrong username or password.';

/**
 * Staff sign in with a username and a password the system generated for them.
 * The owner adds people and sees the password once, to pass on. Five wrong passwords
 * lock the account for 15 minutes.
 */
@Injectable()
export class StaffAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
  ) {}

  async login(usernameRaw: string, password: string, now = new Date()): Promise<SessionResult & { staff: StaffMe }> {
    const username = usernameRaw.trim().toLowerCase();
    const staff = await this.prisma.staffUser.findUnique({ where: { username } });
    if (!staff) {
      await verifyPassword(password, DUMMY_HASH); // same timing whether or not the username exists
      throw new UnauthorizedException(WRONG);
    }
    if (staff.lockedUntil && staff.lockedUntil > now) {
      const minutes = Math.ceil((staff.lockedUntil.getTime() - now.getTime()) / 60_000);
      throw new HttpException(
        `Too many wrong passwords. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}, or ask the owner to reset it.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const ok = await verifyPassword(password, staff.passwordHash);
    if (!ok || !staff.isActive) {
      const failed = staff.failedLogins + 1;
      const lock = failed >= MAX_FAILED_LOGINS;
      await this.prisma.staffUser.update({
        where: { id: staff.id },
        data: lock
          ? { failedLogins: 0, lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60_000) }
          : { failedLogins: failed },
      });
      if (lock) {
        await this.audit.record({
          actor: { type: 'SYSTEM', id: 'system:auth' },
          action: 'staff.locked',
          entity: 'StaffUser',
          entityId: staff.id,
          data: { minutes: LOCK_MINUTES },
        });
      }
      throw new UnauthorizedException(WRONG);
    }

    await this.prisma.staffUser.update({
      where: { id: staff.id },
      data: { failedLogins: 0, lockedUntil: null, lastLoginAt: now },
    });
    const session = await this.sessions.createForStaff(staff.id, now);
    return { ...session, staff: { id: staff.id, username: staff.username, name: staff.name, roles: staff.roles } };
  }

  async changePassword(me: SignedInStaff, current: string, next: string): Promise<void> {
    const staff = await this.prisma.staffUser.findUniqueOrThrow({ where: { id: me.id } });
    if (!(await verifyPassword(current, staff.passwordHash))) throw new BadRequestException('Your current password is wrong.');
    assertStrong(next);
    await this.prisma.staffUser.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next) } });
    // Sign out other browsers; keep this one.
    await this.sessions.revokeAllForStaff(me.id, me.sessionId);
    await this.audit.record({ actor: staffActor(me), action: 'staff.password_changed', entity: 'StaffUser', entityId: me.id });
  }

  async list(): Promise<StaffMember[]> {
    const rows = await this.prisma.staffUser.findMany({ orderBy: [{ isActive: 'desc' }, { name: 'asc' }] });
    return rows.map((s) => ({
      id: s.id,
      username: s.username,
      name: s.name,
      roles: s.roles,
      isActive: s.isActive,
      createdAt: s.createdAt.toISOString(),
      ...(s.lastLoginAt ? { lastLoginAt: s.lastLoginAt.toISOString() } : {}),
    }));
  }

  /** Adds a person and returns their username and a generated password, shown once. */
  async create(input: { name: string; roles: StaffRole[]; username?: string }, actor: Actor): Promise<StaffCredentials> {
    const name = input.name.trim();
    if (name.length < 2) throw new BadRequestException('Enter the person’s name.');
    const roles = uniqueRoles(input.roles);
    const existing = new Set((await this.prisma.staffUser.findMany({ select: { username: true } })).map((s) => s.username));
    let username: string;
    if (input.username) {
      username = input.username.trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9._-]{1,30}$/.test(username)) {
        throw new BadRequestException('Usernames use lowercase letters, numbers, dots and dashes (2–31 characters).');
      }
      if (existing.has(username)) throw new ConflictException(`The username "${username}" is taken.`);
    } else {
      username = suggestUsername(name, (u) => existing.has(u));
    }
    const password = generatePassword();
    const staff = await this.prisma.staffUser.create({
      data: { username, name, roles, passwordHash: await hashPassword(password) },
    });
    await this.audit.record({ actor, action: 'staff.added', entity: 'StaffUser', entityId: staff.id, data: { username, roles } });
    return { username, password };
  }

  async update(id: string, input: { roles?: StaffRole[]; isActive?: boolean; name?: string }, actor: Actor): Promise<void> {
    const staff = await this.prisma.staffUser.findUnique({ where: { id } });
    if (!staff) throw new NotFoundException('No such staff member.');
    const roles = input.roles ? uniqueRoles(input.roles) : staff.roles;
    const isActive = input.isActive ?? staff.isActive;
    if (staff.roles.includes('OWNER') && staff.isActive && (!roles.includes('OWNER') || !isActive)) {
      const owners = await this.prisma.staffUser.count({ where: { isActive: true, roles: { has: 'OWNER' } } });
      if (owners <= 1) throw new BadRequestException('There must always be at least one active owner.');
    }
    await this.prisma.staffUser.update({
      where: { id },
      data: { roles, isActive, ...(input.name?.trim() ? { name: input.name.trim() } : {}) },
    });
    if (!isActive) await this.sessions.revokeAllForStaff(id);
    await this.audit.record({ actor, action: 'staff.updated', entity: 'StaffUser', entityId: id, data: { roles, isActive } });
  }

  /** New generated password, shown once. Signs the person out everywhere and clears any lock. */
  async resetPassword(id: string, actor: Actor): Promise<StaffCredentials> {
    const staff = await this.prisma.staffUser.findUnique({ where: { id } });
    if (!staff) throw new NotFoundException('No such staff member.');
    const password = generatePassword();
    await this.prisma.staffUser.update({
      where: { id },
      data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null },
    });
    await this.sessions.revokeAllForStaff(id);
    await this.audit.record({ actor, action: 'staff.password_reset', entity: 'StaffUser', entityId: id });
    return { username: staff.username, password };
  }
}

function uniqueRoles(roles: StaffRole[]): StaffRole[] {
  const unique = [...new Set(roles)];
  if (unique.length === 0) throw new BadRequestException('Pick at least one role.');
  return unique;
}

function assertStrong(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new BadRequestException(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
}

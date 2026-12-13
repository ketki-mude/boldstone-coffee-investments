import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '../audit/audit.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { CustomerAuthService } from './customer-auth.service.js';
import type { GoogleIdentity, GoogleVerifier } from './google-verifier.js';
import { hashPassword } from './passwords.js';
import { SessionService, hashToken } from './session.service.js';
import { LOCK_MINUTES, MAX_FAILED_LOGINS, StaffAuthService } from './staff-auth.service.js';

const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService;

/* A tiny in-memory stand-in for the Prisma tables these services touch. */
function fakeDb() {
  const customers: Record<string, any>[] = [];
  const staff: Record<string, any>[] = [];
  const sessions: Record<string, any>[] = [];
  const match = (row: Record<string, any>, where: Record<string, any>) => Object.entries(where).every(([k, v]) => row[k] === v);
  const table = (rows: Record<string, any>[], prefix: string) => ({
    findUnique: async ({ where, include }: any) => {
      const row = rows.find((r) => match(r, where));
      if (!row) return null;
      if (include?.customer) return { ...row, customer: customers.find((c) => c.id === row.customerId) ?? null };
      if (include?.staff) return { ...row, staff: staff.find((s) => s.id === row.staffId) ?? null };
      return row;
    },
    findUniqueOrThrow: async ({ where }: any) => rows.find((r) => match(r, where))!,
    create: async ({ data }: any) => {
      const row = { id: `${prefix}${rows.length + 1}`, createdAt: new Date(), lastSeenAt: new Date(), ...data };
      rows.push(row);
      return row;
    },
    update: async ({ where, data }: any) => {
      const row = rows.find((r) => match(r, where))!;
      Object.assign(row, data);
      return row;
    },
    deleteMany: async ({ where }: any) => {
      for (let i = rows.length - 1; i >= 0; i--) if (match(rows[i], where)) rows.splice(i, 1);
    },
  });
  const prisma = { customer: table(customers, 'cus'), staffUser: table(staff, 'stf'), session: table(sessions, 'ses') };
  return { prisma: prisma as unknown as PrismaService, customers, staff, sessions };
}

const google = (identity: Partial<GoogleIdentity>): GoogleVerifier => ({
  verify: async () => ({ sub: 'g-1', email: 'jane@example.com', emailVerified: true, name: 'Jane Citizen', ...identity }),
});

describe('Continue with Google', () => {
  it('creates an account and a session for a new customer', async () => {
    const db = fakeDb();
    const auth = new CustomerAuthService(db.prisma, new SessionService(db.prisma), audit, google({}));
    const result = await auth.signInWithGoogle('id-token');
    expect(result.customer).toMatchObject({ email: 'jane@example.com', fullName: 'Jane Citizen' });
    expect(db.customers[0]).toMatchObject({ googleSub: 'g-1' });
    // Only the hash of the session token is stored.
    expect(db.sessions[0].tokenHash).toBe(hashToken(result.token));
    expect(db.sessions[0].tokenHash).not.toBe(result.token);
  });

  it('attaches to the guest customer with the same email, so past orders show up', async () => {
    const db = fakeDb();
    db.customers.push({ id: 'guest', email: 'jane@example.com', fullName: 'Jane C', phone: '0412 345 678', googleSub: null });
    const auth = new CustomerAuthService(db.prisma, new SessionService(db.prisma), audit, google({}));
    const result = await auth.signInWithGoogle('id-token');
    expect(result.customer.id).toBe('guest');
    expect(db.customers).toHaveLength(1);
    expect(db.customers[0]).toMatchObject({ googleSub: 'g-1', fullName: 'Jane C' });
  });

  it('refuses Google accounts whose email is not verified', async () => {
    const db = fakeDb();
    const auth = new CustomerAuthService(db.prisma, new SessionService(db.prisma), audit, google({ emailVerified: false }));
    await expect(auth.signInWithGoogle('id-token')).rejects.toThrow(/not verified/);
    expect(db.sessions).toHaveLength(0);
  });
});

describe('sessions', () => {
  it('expire, and a customer session is never accepted as staff', async () => {
    const db = fakeDb();
    db.customers.push({ id: 'c1', email: 'a@b.co', fullName: 'A', accountDeletedAt: null });
    const sessions = new SessionService(db.prisma);
    const now = new Date('2026-12-13T00:00:00Z');
    const { token } = await sessions.createForCustomer('c1', now);
    expect(await sessions.customer(token, now)).toMatchObject({ id: 'c1' });
    expect(await sessions.staff(token, now)).toBeNull();
    expect(await sessions.customer(token, new Date('2027-02-01T00:00:00Z'))).toBeNull();
    expect(await sessions.customer('made-up', now)).toBeNull();
  });
});

describe('staff sign-in', () => {
  async function setup() {
    const db = fakeDb();
    db.staff.push({
      id: 's1',
      username: 'patrick',
      name: 'Patrick',
      roles: ['ORDERS', 'VIEWER'],
      passwordHash: await hashPassword('right-password-123'),
      isActive: true,
      failedLogins: 0,
      lockedUntil: null,
    });
    return { db, auth: new StaffAuthService(db.prisma, new SessionService(db.prisma), audit) };
  }

  it('signs in with the right password, any username case', async () => {
    const { auth } = await setup();
    const result = await auth.login('Patrick', 'right-password-123');
    expect(result.staff).toMatchObject({ username: 'patrick', roles: ['ORDERS', 'VIEWER'] });
  });

  it('gives the same message for a wrong password and an unknown username', async () => {
    const { auth } = await setup();
    await expect(auth.login('patrick', 'nope')).rejects.toThrow('Wrong username or password.');
    await expect(auth.login('nobody', 'nope')).rejects.toThrow('Wrong username or password.');
  });

  it(`locks the account for ${LOCK_MINUTES} minutes after ${MAX_FAILED_LOGINS} wrong passwords`, async () => {
    const { auth, db } = await setup();
    const now = new Date('2026-12-13T00:00:00Z');
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) await expect(auth.login('patrick', 'nope', now)).rejects.toThrow();
    expect(db.staff[0].lockedUntil).toEqual(new Date(now.getTime() + LOCK_MINUTES * 60_000));
    // Even the right password waits until the lock ends.
    await expect(auth.login('patrick', 'right-password-123', new Date(now.getTime() + 60_000))).rejects.toThrow(/Try again in 14 minutes/);
    await expect(auth.login('patrick', 'right-password-123', new Date(now.getTime() + 16 * 60_000))).resolves.toBeTruthy();
  });

  it('refuses switched-off accounts', async () => {
    const { auth, db } = await setup();
    db.staff[0].isActive = false;
    await expect(auth.login('patrick', 'right-password-123')).rejects.toThrow('Wrong username or password.');
  });
});

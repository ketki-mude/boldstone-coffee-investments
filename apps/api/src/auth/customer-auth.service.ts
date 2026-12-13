import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { CustomerMe, SessionResult } from '@boldstone/shared';
import { customerActor } from '../common/actor.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { GOOGLE_VERIFIER, type GoogleVerifier } from './google-verifier.js';
import { SessionService } from './session.service.js';
import { toCustomerMe } from './customer-me.js';

/**
 * "Continue with Google": the browser gets a signed ID token from Google and we check it here.
 * Orders are tied to the customer by email, so guest orders placed with the same email
 * show up in the account automatically.
 */
@Injectable()
export class CustomerAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
    @Inject(GOOGLE_VERIFIER) private readonly google: GoogleVerifier,
  ) {}

  async signInWithGoogle(credential: string, now = new Date()): Promise<SessionResult & { customer: CustomerMe }> {
    const identity = await this.google.verify(credential);
    if (!identity.emailVerified) {
      throw new UnauthorizedException('Your Google account email is not verified yet. Verify it with Google, then try again.');
    }

    const byGoogle = await this.prisma.customer.findUnique({ where: { googleSub: identity.sub } });
    const existing = byGoogle ?? (await this.prisma.customer.findUnique({ where: { email: identity.email } }));

    const customer = existing
      ? await this.prisma.customer.update({
          where: { id: existing.id },
          data: {
            googleSub: identity.sub,
            lastSignInAt: now,
            accountDeletedAt: null,
            // Keep the name they typed at checkout; fill it in only if we had none.
            ...(existing.fullName ? {} : { fullName: identity.name ?? '' }),
          },
        })
      : await this.prisma.customer.create({
          data: {
            email: identity.email,
            fullName: identity.name ?? '',
            phone: '',
            googleSub: identity.sub,
            lastSignInAt: now,
          },
        });

    if (!existing) {
      await this.audit.record({
        actor: customerActor(customer.email),
        action: 'customer.signed_up',
        entity: 'Customer',
        entityId: customer.id,
        data: { via: 'google' },
      });
    }

    const session = await this.sessions.createForCustomer(customer.id, now);
    return { ...session, customer: toCustomerMe(customer) };
  }
}

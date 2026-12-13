import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import {
  type AccountOrder,
  type AccountOrderSummary,
  type CustomerMe,
  type SubscriptionView,
  isAustralianPhone,
} from '@boldstone/shared';
import { customerActor } from '../common/actor.js';
import { AuditService } from '../audit/audit.service.js';
import { toCustomerMe } from '../auth/customer-me.js';
import { CurrentCustomer, CustomerAuthGuard } from '../auth/guards.js';
import { SessionService, type SignedInCustomer } from '../auth/session.service.js';
import { parseAddress, parseSubscriptionAction } from '../admin/input-parsers.js';
import { OrderActionsService } from '../orders/order-actions.service.js';
import { ORDER_LIST_INCLUDE, toAccountOrder, toAccountSummary } from '../orders/order-views.js';
import { OrdersModule } from '../orders/orders.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  SUBSCRIPTION_INCLUDE,
  SubscriptionChangesService,
  toSubscriptionView,
} from '../subscriptions/subscription-changes.service.js';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module.js';

type Body_ = Record<string, unknown>;

/** A signed-in customer's own orders, subscriptions and details. Every query is scoped to them. */
@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly actions: OrderActionsService,
    private readonly subscriptions: SubscriptionChangesService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
  ) {}

  async orders(me: SignedInCustomer): Promise<AccountOrderSummary[]> {
    const rows = await this.prisma.order.findMany({
      // Unpaid checkouts that were never completed aren't real orders for the customer.
      where: { customerId: me.id, NOT: { status: 'cancelled', paidAt: null, source: 'CHECKOUT' } },
      include: ORDER_LIST_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map(toAccountSummary);
  }

  async order(me: SignedInCustomer, number: string): Promise<AccountOrder> {
    const row = await this.actions.find(number).catch(() => null);
    if (!row || row.customerId !== me.id) throw new NotFoundException('We couldn’t find that order on your account.');
    return toAccountOrder(row);
  }

  async cancelOrder(me: SignedInCustomer, number: string): Promise<AccountOrder> {
    await this.order(me, number);
    await this.actions.cancel(number, 'Cancelled by the customer', customerActor(me.email), 'customer');
    return this.order(me, number);
  }

  async changeOrderAddress(me: SignedInCustomer, number: string, body: unknown): Promise<AccountOrder> {
    await this.order(me, number);
    await this.actions.changeAddress(number, parseAddress(body), customerActor(me.email), 'customer');
    return this.order(me, number);
  }

  async subscriptionList(me: SignedInCustomer): Promise<SubscriptionView[]> {
    const rows = await this.prisma.subscription.findMany({
      where: { customerId: me.id },
      include: SUBSCRIPTION_INCLUDE,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
    return rows.map(toSubscriptionView);
  }

  async changeSubscription(me: SignedInCustomer, id: string, body: unknown): Promise<SubscriptionView> {
    return this.subscriptions.apply(id, parseSubscriptionAction(body), customerActor(me.email), { customerId: me.id });
  }

  async updateDetails(me: SignedInCustomer, body: Body_): Promise<CustomerMe> {
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 30) : '';
    if (fullName.length < 2) throw new BadRequestException('Enter your name.');
    if (phone && !isAustralianPhone(phone)) throw new BadRequestException('Enter an Australian phone number, like 0412 345 678.');
    const address = body.address ? parseAddress(body.address) : null;
    const updated = await this.prisma.customer.update({
      where: { id: me.id },
      data: {
        fullName,
        phone,
        ...(address
          ? {
              savedLine1: address.line1,
              savedSuburb: address.suburb,
              savedState: address.state,
              savedPostcode: address.postcode,
              savedDirections: address.directions ?? null,
            }
          : {}),
      },
    });
    return toCustomerMe(updated);
  }

  /**
   * Deleting an account: sign-in, saved address and phone are removed, subscriptions stop and every
   * browser is signed out. Past orders stay (name, email, what was bought) because the business has to
   * keep sales records for tax.
   */
  async deleteAccount(me: SignedInCustomer): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.subscription.updateMany({ where: { customerId: me.id, status: { not: 'CANCELLED' } }, data: { status: 'CANCELLED' } });
      await tx.customer.update({
        where: { id: me.id },
        data: {
          googleSub: null,
          phone: '',
          savedLine1: null,
          savedSuburb: null,
          savedState: null,
          savedPostcode: null,
          savedDirections: null,
          accountDeletedAt: new Date(),
        },
      });
      await this.audit.record({ actor: customerActor(me.email), action: 'customer.account_deleted', entity: 'Customer', entityId: me.id }, tx);
    });
    await this.sessions.revokeAllForCustomer(me.id);
  }
}

@ApiExcludeController()
@UseGuards(CustomerAuthGuard)
@Controller('account')
export class AccountController {
  constructor(
    private readonly account: AccountService,
    private readonly subscriptions: SubscriptionChangesService,
  ) {}

  @Get('orders')
  orders(@CurrentCustomer() me: SignedInCustomer) {
    return this.account.orders(me);
  }

  @Get('orders/:number')
  order(@CurrentCustomer() me: SignedInCustomer, @Param('number') number: string) {
    return this.account.order(me, number);
  }

  @Post('orders/:number/cancel')
  cancel(@CurrentCustomer() me: SignedInCustomer, @Param('number') number: string) {
    return this.account.cancelOrder(me, number);
  }

  @Put('orders/:number/address')
  address(@CurrentCustomer() me: SignedInCustomer, @Param('number') number: string, @Body() body: Body_) {
    return this.account.changeOrderAddress(me, number, body);
  }

  @Get('subscriptions')
  subscriptionList(@CurrentCustomer() me: SignedInCustomer) {
    return this.account.subscriptionList(me);
  }

  @Post('subscriptions/:id')
  changeSubscription(@CurrentCustomer() me: SignedInCustomer, @Param('id') id: string, @Body() body: Body_) {
    return this.account.changeSubscription(me, id, body);
  }

  /** Update card, step 1: a secret for Stripe's card form. */
  @Post('card')
  startCard(@CurrentCustomer() me: SignedInCustomer) {
    return this.subscriptions.startCardUpdate(me.id);
  }

  /** Update card, step 2: after the browser confirmed it. Retries any failed renewal. */
  @Post('card/confirm')
  confirmCard(@CurrentCustomer() me: SignedInCustomer, @Body() body: Body_) {
    const ref = typeof body.setupIntentId === 'string' ? body.setupIntentId.slice(0, 100) : '';
    if (!ref) throw new BadRequestException('Missing card setup.');
    return this.subscriptions.finishCardUpdate(me.id, ref, customerActor(me.email));
  }

  @Put('details')
  details(@CurrentCustomer() me: SignedInCustomer, @Body() body: Body_) {
    return this.account.updateDetails(me, body);
  }

  @Post('delete')
  @HttpCode(204)
  async delete(@CurrentCustomer() me: SignedInCustomer): Promise<void> {
    await this.account.deleteAccount(me);
  }
}

@Module({
  imports: [OrdersModule, SubscriptionsModule],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}

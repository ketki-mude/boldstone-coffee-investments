import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import {
  INQUIRY_STAGES,
  type InquiryStageId,
  type InquiryType,
  type NoteEntity,
  toOrderTab,
  type SubscriptionTab,
} from '@boldstone/shared';
import { staffActor } from '../common/actor.js';
import { CurrentStaff, RequirePermission, StaffAuthGuard } from '../auth/guards.js';
import type { SignedInStaff } from '../auth/session.service.js';
import { OrderActionsService } from '../orders/order-actions.service.js';
import type { StaffMove } from '../orders/order-rules.js';
import { SubscriptionChangesService, toSubscriptionView } from '../subscriptions/subscription-changes.service.js';
import { AdminCatalogService } from './admin-catalog.service.js';
import { AdminExportService, EXPORT_KINDS, type ExportKind } from './admin-export.service.js';
import { AdminOrdersService } from './admin-orders.service.js';
import { AdminPeopleService } from './admin-people.service.js';
import { AdminRoastsService } from './admin-roasts.service.js';
import { parseAddress, parseLotInput, parseProductInput, parseSubscriptionAction } from './input-parsers.js';

type Body_ = Record<string, unknown>;
const text = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v: unknown) => (typeof v === 'number' ? Math.round(v) : Math.round(Number(v)));
const page = (v?: string) => Math.max(1, Number(v) || 1);
/** { "250": "20", "1000": "" } → { 250: 20 } (empty boxes left out). */
const bagsBySize = (v: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(v)
      .filter(([grams, bags]) => /^\d+$/.test(grams) && bags !== '' && bags !== null && bags !== undefined)
      .map(([grams, bags]) => [Number(grams), int(bags)]),
  ) as Record<number, number>;

/** Back office. Reading needs any signed-in staff member; changes need the role's permission. */
@ApiExcludeController()
@UseGuards(StaffAuthGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly orders: AdminOrdersService,
    private readonly actions: OrderActionsService,
    private readonly roasts: AdminRoastsService,
    private readonly people: AdminPeopleService,
    private readonly catalog: AdminCatalogService,
    private readonly subscriptions: SubscriptionChangesService,
    private readonly exports: AdminExportService,
  ) {}

  @Get('today')
  today() {
    return this.people.today();
  }

  /* ───────────── Orders ───────────── */

  @Get('orders')
  listOrders(@Query('tab') tab?: string, @Query('q') q?: string, @Query('page') p?: string) {
    return this.orders.list(toOrderTab(tab), q, page(p));
  }

  @Get('orders-to-roast')
  toRoast() {
    return this.orders.toRoast();
  }

  @Get('orders/:number')
  getOrder(@Param('number') number: string) {
    return this.orders.get(number);
  }

  @Post('orders/move')
  @RequirePermission('orders')
  move(@CurrentStaff() me: SignedInStaff, @Body() body: Body_) {
    const to = text(body.to) as StaffMove;
    if (!['paid', 'roasting', 'packed', 'delivered'].includes(to)) throw new BadRequestException('Unknown step.');
    const numbers = Array.isArray(body.numbers) ? body.numbers.filter((n): n is string => typeof n === 'string').slice(0, 200) : [];
    if (numbers.length === 0) throw new BadRequestException('Tick at least one order.');
    return this.actions.move(numbers, to, staffActor(me));
  }

  @Post('orders/:number/ship')
  @RequirePermission('orders')
  ship(@CurrentStaff() me: SignedInStaff, @Param('number') number: string, @Body() body: Body_) {
    const carrier = text(body.carrier, 60);
    if (!carrier) throw new BadRequestException('Pick the carrier.');
    return this.actions.ship(number, { carrier, trackingNumber: text(body.trackingNumber, 60) }, staffActor(me));
  }

  @Post('orders/:number/cancel')
  @RequirePermission('orders')
  cancel(@CurrentStaff() me: SignedInStaff, @Param('number') number: string, @Body() body: Body_) {
    const reason = text(body.reason, 300);
    if (!reason) throw new BadRequestException('Say why it’s being cancelled.');
    return this.actions.cancel(number, reason, staffActor(me), 'staff');
  }

  @Post('orders/:number/refund')
  @RequirePermission('orders')
  refund(@CurrentStaff() me: SignedInStaff, @Param('number') number: string, @Body() body: Body_) {
    const reason = text(body.reason, 300);
    if (!reason) throw new BadRequestException('Say why you’re refunding.');
    return this.actions.refund(number, int(body.amount), reason, staffActor(me));
  }

  @Post('orders/:number/replacement')
  @RequirePermission('orders')
  replacement(@CurrentStaff() me: SignedInStaff, @Param('number') number: string, @Body() body: Body_) {
    const reason = text(body.reason, 300);
    if (!reason) throw new BadRequestException('Say what happened (lost, damaged…).');
    return this.actions.replacement(number, reason, staffActor(me));
  }

  @Put('orders/:number/address')
  @HttpCode(204)
  @RequirePermission('orders')
  async address(@CurrentStaff() me: SignedInStaff, @Param('number') number: string, @Body() body: Body_): Promise<void> {
    await this.actions.changeAddress(number, parseAddress(body), staffActor(me), 'staff');
  }

  @Post('orders/:number/resend')
  @HttpCode(204)
  @RequirePermission('orders')
  async resend(@CurrentStaff() me: SignedInStaff, @Param('number') number: string, @Body() body: Body_): Promise<void> {
    const template = body.template === 'order.shipped' ? 'order.shipped' : 'order.received';
    await this.actions.resendEmail(number, template, staffActor(me));
  }

  /* ───────────── Notes (orders, customers, subscriptions, enquiries) ───────────── */

  @Post('notes')
  @HttpCode(204)
  async note(@CurrentStaff() me: SignedInStaff, @Body() body: Body_): Promise<void> {
    const entity = text(body.entity) as NoteEntity;
    if (!['Order', 'Customer', 'Subscription', 'Inquiry'].includes(entity)) throw new BadRequestException('Unknown record.');
    await this.actions.addNote(entity, text(body.entityId, 60), me.id, text(body.body, 4000));
  }

  /* ───────────── Roasts ───────────── */

  @Get('roasts')
  listRoasts() {
    return this.roasts.list();
  }

  @Get('roasts/:code')
  getRoast(@Param('code') code: string) {
    return this.roasts.get(code);
  }

  @Post('roasts')
  @RequirePermission('orders')
  recordRoast(@CurrentStaff() me: SignedInStaff, @Body() body: Body_) {
    const greenKg = Number(body.greenKg);
    const roastedKg = body.roastedKg === '' || body.roastedKg === undefined ? undefined : Number(body.roastedKg);
    return this.roasts.create(
      {
        productId: text(body.productId, 60),
        ...(text(body.lotCode, 40) ? { lotCode: text(body.lotCode, 40) } : {}),
        roastedOn: text(body.roastedOn, 10),
        bestBefore: text(body.bestBefore, 10),
        greenKg,
        ...(roastedKg !== undefined && Number.isFinite(roastedKg) ? { roastedKg } : {}),
        notes: text(body.notes, 500),
        ...(body.bags && typeof body.bags === 'object' ? { bags: bagsBySize(body.bags as Record<string, unknown>) } : {}),
      },
      staffActor(me),
    );
  }

  /* ───────────── Subscriptions ───────────── */

  @Get('subscriptions')
  listSubscriptions(@Query('tab') tab?: string, @Query('q') q?: string) {
    const t: SubscriptionTab = ['active', 'attention', 'paused', 'cancelled'].includes(tab ?? '') ? (tab as SubscriptionTab) : 'active';
    return this.people.subscriptions(t, q);
  }

  @Get('subscriptions/:id')
  async getSubscription(@Param('id') id: string) {
    const view = toSubscriptionView(await this.subscriptions.get(id));
    return { ...view, notes: await this.orders.notes('Subscription', id) };
  }

  @Post('subscriptions/:id')
  @RequirePermission('orders')
  changeSubscription(@CurrentStaff() me: SignedInStaff, @Param('id') id: string, @Body() body: Body_) {
    return this.subscriptions.apply(id, parseSubscriptionAction(body), staffActor(me));
  }

  /* ───────────── Customers ───────────── */

  @Get('customers')
  listCustomers(@Query('q') q?: string, @Query('page') p?: string) {
    return this.people.customers(q, page(p));
  }

  @Get('customers/:id')
  getCustomer(@Param('id') id: string) {
    return this.people.customer(id);
  }

  /* ───────────── Enquiries ───────────── */

  @Get('enquiries')
  listEnquiries(@Query('stage') stage?: string, @Query('type') type?: string, @Query('q') q?: string) {
    const s = INQUIRY_STAGES.includes(stage as InquiryStageId) ? (stage as InquiryStageId) : undefined;
    const t = ['sample', 'quote', 'general', 'wholesale'].includes(type ?? '') ? (type as InquiryType) : undefined;
    return this.people.inquiries(s, t, q);
  }

  @Get('enquiries/:id')
  getEnquiry(@Param('id') id: string) {
    return this.people.inquiry(id);
  }

  @Patch('enquiries/:id')
  @HttpCode(204)
  @RequirePermission('orders')
  async setStage(@CurrentStaff() me: SignedInStaff, @Param('id') id: string, @Body() body: Body_): Promise<void> {
    await this.people.setStage(id, text(body.stage) as InquiryStageId, staffActor(me));
  }

  /* ───────────── Coffees and stock ───────────── */

  @Get('coffees')
  listCoffees() {
    return this.catalog.listProducts();
  }

  @Get('coffees/:id')
  getCoffee(@Param('id') id: string) {
    return this.catalog.getProduct(id);
  }

  @Post('coffees')
  @RequirePermission('content')
  addCoffee(@CurrentStaff() me: SignedInStaff, @Body() body: Body_) {
    return this.catalog.createProduct(parseProductInput(body), staffActor(me));
  }

  @Put('coffees/:id')
  @HttpCode(204)
  @RequirePermission('content')
  async editCoffee(@CurrentStaff() me: SignedInStaff, @Param('id') id: string, @Body() body: Body_): Promise<void> {
    await this.catalog.updateProduct(id, parseProductInput(body), staffActor(me));
  }

  @Post('stock/:variantId')
  @HttpCode(204)
  @RequirePermission('orders')
  async stock(@CurrentStaff() me: SignedInStaff, @Param('variantId') variantId: string, @Body() body: Body_): Promise<void> {
    const kind = body.kind === 'adjust' ? 'adjust' : 'in';
    await this.catalog.changeStock(variantId, kind, int(body.quantity), text(body.note, 200), staffActor(me));
  }

  /* ───────────── Green lots ───────────── */

  @Get('lots')
  listLots() {
    return this.catalog.listLots();
  }

  @Get('lots/:code')
  getLot(@Param('code') code: string) {
    return this.catalog.getLot(code);
  }

  @Post('lots')
  @RequirePermission('content')
  addLot(@CurrentStaff() me: SignedInStaff, @Body() body: Body_) {
    return this.catalog.createLot(parseLotInput(body), staffActor(me));
  }

  @Put('lots/:code')
  @HttpCode(204)
  @RequirePermission('content')
  async editLot(@CurrentStaff() me: SignedInStaff, @Param('code') code: string, @Body() body: Body_): Promise<void> {
    await this.catalog.updateLot(code, parseLotInput(body), staffActor(me));
  }

  @Post('lots/:code/allocations')
  @HttpCode(204)
  @RequirePermission('orders')
  async allocate(@CurrentStaff() me: SignedInStaff, @Param('code') code: string, @Body() body: Body_): Promise<void> {
    await this.catalog.allocate(
      code,
      {
        bags: int(body.bags),
        buyerName: text(body.buyerName, 120),
        ...(text(body.inquiryId, 40) ? { inquiryId: text(body.inquiryId, 40) } : {}),
        note: text(body.note, 300),
      },
      staffActor(me),
    );
  }

  /** "Mark as won": optionally sells bags from a lot to this buyer, and sets the stage to Won. */
  @Post('enquiries/:id/won')
  @HttpCode(204)
  @RequirePermission('orders')
  async markWon(@CurrentStaff() me: SignedInStaff, @Param('id') id: string, @Body() body: Body_): Promise<void> {
    const lotCode = text(body.lotCode, 40);
    const bags = body.bags === '' || body.bags === undefined || body.bags === null ? undefined : int(body.bags);
    await this.catalog.markWon(
      id,
      { ...(lotCode ? { lotCode } : {}), ...(bags !== undefined ? { bags } : {}), note: text(body.note, 300) },
      staffActor(me),
    );
  }

  @Post('allocations/:id/cancel')
  @HttpCode(204)
  @RequirePermission('orders')
  async cancelAllocation(@CurrentStaff() me: SignedInStaff, @Param('id') id: string): Promise<void> {
    await this.catalog.cancelAllocation(id, staffActor(me));
  }

  /* ───────────── Newsletter and exports ───────────── */

  @Get('newsletter')
  newsletter() {
    return this.people.newsletter();
  }

  @Get('export/:kind')
  @RequirePermission('export')
  @Header('Cache-Control', 'no-store')
  async export(
    @Param('kind') kind: string,
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    if (!EXPORT_KINDS.includes(kind as ExportKind)) throw new BadRequestException('Unknown export.');
    const { filename, csv } = await this.exports.build(kind as ExportKind, { from, to });
    await reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', `attachment; filename="${filename}"`)
      .send(csv);
  }
}

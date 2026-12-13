import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  type AdminLot,
  type AdminLotListItem,
  type AdminProduct,
  type AdminProductListItem,
  type AdminVariant,
  type AllocationView,
  type BagLabel,
  type BrewMethod,
  type FarmType,
  type LotInput,
  type LotStatus,
  type Process,
  type ProductInput,
  type RoastLevel,
  type Species,
  type TasteProfile,
  money,
} from '@boldstone/shared';
import { Prisma } from '../generated/prisma/client.js';
import type {
  BrewMethod as DbBrew,
  FarmType as DbFarmType,
  LotStatus as DbLotStatus,
  PriceType,
  RoastLevel as DbRoast,
} from '../generated/prisma/enums.js';
import { type Actor, describeActor } from '../common/actor.js';
import { fromDb, fromDbList, toDb } from '../common/enum-map.js';
import { AuditService } from '../audit/audit.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';

const PRODUCT_INCLUDE = { variants: { orderBy: { weightGrams: 'asc' } } } satisfies Prisma.ProductInclude;
type ProductRow = Prisma.ProductGetPayload<{ include: typeof PRODUCT_INCLUDE }>;

export function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/** "Legacy Coffee Estate" → "LCE"; "Tooro" → "TOO". */
export function skuStem(name: string): string {
  const words = slugify(name).split('-').filter(Boolean);
  const stem = words.length >= 3 ? words.slice(0, 3).map((w) => w[0]).join('') : (words.join('') + 'xxx').slice(0, 3);
  return stem.toUpperCase();
}

/** Available bags of a green lot after active allocations. */
export function lotAvailability(bagsTotal: number, activeAllocated: number): { available: number; soldOut: boolean } {
  const available = Math.max(0, bagsTotal - activeAllocated);
  return { available, soldOut: available === 0 };
}

/**
 * Coffees (retail) and green lots (B2B), as PM adds and edits them, plus stock:
 * retail stock is bags per size on the inventory ledger; green lots are bags per lot,
 * reduced by allocations to buyers.
 */
@Injectable()
export class AdminCatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
    private readonly audit: AuditService,
  ) {}

  /* ───────────── Retail coffees ───────────── */

  async listProducts(): Promise<AdminProductListItem[]> {
    const rows = await this.prisma.product.findMany({ include: PRODUCT_INCLUDE, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
    const counts = await this.inventory.countsByVariant(rows.flatMap((p) => p.variants.map((v) => v.id)));
    return rows.map((p) => this.listItem(p, counts));
  }

  async getProduct(id: string): Promise<AdminProduct> {
    const p = await this.prisma.product.findUnique({ where: { id }, include: PRODUCT_INCLUDE });
    if (!p) throw new NotFoundException('No such coffee.');
    const variantIds = p.variants.map((v) => v.id);
    const [counts, movements] = await Promise.all([
      this.inventory.countsByVariant(variantIds),
      this.prisma.inventoryMovement.findMany({
        where: { variantId: { in: variantIds }, reason: { in: ['RECEIVED', 'ADJUSTED', 'SOLD'] } },
        include: { variant: { select: { sku: true } }, order: { select: { number: true } } },
        orderBy: { createdAt: 'desc' },
        take: 60,
      }),
    ]);
    return {
      ...this.listItem(p, counts),
      input: this.productInput(p),
      movements: movements.map((m) => ({
        at: m.createdAt.toISOString(),
        sku: m.variant.sku,
        delta: m.delta,
        reason: m.reason,
        ...(m.note ? { note: m.note } : {}),
        who: describeActor(m.actor),
        ...(m.order ? { orderNumber: m.order.number } : {}),
      })),
    };
  }

  async createProduct(input: ProductInput, actor: Actor): Promise<{ id: string; slug: string }> {
    this.checkProduct(input, true);
    const base = slugify(input.name);
    if (!base) throw new BadRequestException('Give the coffee a name.');
    const taken = new Set((await this.prisma.product.findMany({ select: { slug: true } })).map((p) => p.slug));
    let slug = base;
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
    const id = `prd_${slug.replace(/-/g, '_')}`;
    const skus = new Set((await this.prisma.productVariant.findMany({ select: { sku: true } })).map((v) => v.sku));
    const stem = skuStem(input.name);
    const last = await this.prisma.product.aggregate({ _max: { sortOrder: true } });

    await this.prisma.$transaction(async (tx) => {
      await tx.product.create({
        data: {
          id,
          slug,
          ...this.productData(input),
          grinds: ['whole_bean', 'ground'],
          subscriptionDiscountPct: 10,
          badges: [],
          isSample: false,
          sortOrder: (last._max.sortOrder ?? 0) + 1,
        },
      });
      for (const v of input.variants) {
        let sku = `BS-${stem}-${v.weightGrams}`;
        for (let i = 2; skus.has(sku); i++) sku = `BS-${stem}${i}-${v.weightGrams}`;
        skus.add(sku);
        const variant = await tx.productVariant.create({
          data: {
            sku,
            productId: id,
            weightGrams: v.weightGrams,
            priceAmount: v.price,
            isActive: v.isActive,
            ...(v.lowStockAt !== undefined ? { lowStockAt: v.lowStockAt } : {}),
          },
        });
        if (v.initialStock && v.initialStock > 0) {
          await this.inventory.receive(tx, variant.id, v.initialStock, actor.id, 'Starting stock');
        }
      }
      await this.audit.record({ actor, action: 'product.created', entity: 'Product', entityId: id, data: { name: input.name } }, tx);
    });
    return { id, slug };
  }

  async updateProduct(id: string, input: ProductInput, actor: Actor): Promise<void> {
    const p = await this.prisma.product.findUnique({ where: { id }, include: PRODUCT_INCLUDE });
    if (!p) throw new NotFoundException('No such coffee.');
    this.checkProduct(input, false);
    const stem = skuStem(p.name);
    const skus = new Set((await this.prisma.productVariant.findMany({ select: { sku: true } })).map((v) => v.sku));
    await this.prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          ...this.productData(input),
          ...(input.farmId ? {} : { farm: { disconnect: true } }),
          ...(input.lotCode ? {} : { lot: { disconnect: true } }),
          // Edited by staff: it's real now.
          isSample: false,
        },
      });
      for (const v of input.variants) {
        const existing = v.id ? p.variants.find((x) => x.id === v.id) : p.variants.find((x) => x.weightGrams === v.weightGrams);
        if (existing) {
          await tx.productVariant.update({
            where: { id: existing.id },
            data: { priceAmount: v.price, isActive: v.isActive, ...(v.lowStockAt !== undefined ? { lowStockAt: v.lowStockAt } : {}) },
          });
        } else {
          let sku = `BS-${stem}-${v.weightGrams}`;
          for (let i = 2; skus.has(sku); i++) sku = `BS-${stem}${i}-${v.weightGrams}`;
          skus.add(sku);
          const created = await tx.productVariant.create({
            data: { sku, productId: id, weightGrams: v.weightGrams, priceAmount: v.price, isActive: v.isActive, ...(v.lowStockAt !== undefined ? { lowStockAt: v.lowStockAt } : {}) },
          });
          if (v.initialStock && v.initialStock > 0) await this.inventory.receive(tx, created.id, v.initialStock, actor.id, 'Starting stock');
        }
      }
      await this.audit.record({ actor, action: 'product.updated', entity: 'Product', entityId: id, data: { name: input.name } }, tx);
    });
  }

  /** Stock in (bags packed and ready) or an adjustment with a reason. */
  async changeStock(variantId: string, kind: 'in' | 'adjust', quantity: number, note: string, actor: Actor): Promise<void> {
    if (!Number.isInteger(quantity) || quantity === 0) throw new BadRequestException('Enter a whole number of bags.');
    if (kind === 'in' && quantity < 0) throw new BadRequestException('Stock in must be a positive number. Use Adjust to take bags off.');
    if (kind === 'adjust' && !note.trim()) throw new BadRequestException('Say why (damaged, recount, return…).');
    await this.prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findUnique({ where: { id: variantId } });
      if (!variant) throw new NotFoundException('No such size.');
      await this.inventory.lockVariants(tx, [variantId]);
      if (kind === 'adjust' && quantity < 0) {
        const left = (await this.inventory.availableByVariant([variantId], tx)).get(variantId) ?? 0;
        if (left + quantity < 0) throw new BadRequestException(`Only ${left} bags are free to take off.`);
      }
      if (kind === 'in') await this.inventory.receive(tx, variantId, quantity, actor.id, note.trim() || 'Stock in');
      else await this.inventory.adjust(tx, variantId, quantity, actor.id, note.trim());
      await this.audit.record(
        { actor, action: kind === 'in' ? 'stock.received' : 'stock.adjusted', entity: 'ProductVariant', entityId: variantId, data: { quantity, note } },
        tx,
      );
    });
  }

  private listItem(p: ProductRow, counts: Map<string, AdminVariant['stock']>): AdminProductListItem {
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      isActive: p.isActive,
      isSample: p.isSample,
      label: p.label as unknown as BagLabel,
      variants: p.variants.map((v) => {
        const stock = counts.get(v.id) ?? { received: 0, sold: 0, held: 0, adjusted: 0, left: 0 };
        return {
          id: v.id,
          sku: v.sku,
          weightGrams: v.weightGrams,
          price: money(v.priceAmount, v.currency),
          isActive: v.isActive,
          lowStockAt: v.lowStockAt,
          stock,
          isLow: v.isActive && stock.left <= v.lowStockAt,
        };
      }),
    };
  }

  private productInput(p: ProductRow): ProductInput {
    return {
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      species: p.species as Species[],
      process: p.process as Process,
      roastLevel: fromDb<RoastLevel>(p.roastLevel),
      regionId: p.regionId,
      ...(p.farmId ? { farmId: p.farmId } : {}),
      ...(p.lotCode ? { lotCode: p.lotCode } : {}),
      varieties: p.varieties,
      tastingNotes: p.tastingNotes,
      profile: p.profile as unknown as TasteProfile,
      bestFor: fromDbList<BrewMethod>(p.bestFor),
      label: p.label as unknown as BagLabel,
      isActive: p.isActive,
      variants: p.variants.map((v) => ({
        id: v.id,
        weightGrams: v.weightGrams as 250 | 500 | 1000,
        price: v.priceAmount,
        isActive: v.isActive,
        lowStockAt: v.lowStockAt,
      })),
    };
  }

  private productData(input: ProductInput) {
    return {
      name: input.name.trim(),
      tagline: input.tagline.trim(),
      description: input.description.trim(),
      species: input.species,
      composition: Prisma.DbNull,
      process: input.process,
      roastLevel: toDb<DbRoast>(input.roastLevel),
      region: { connect: { id: input.regionId } },
      ...(input.farmId ? { farm: { connect: { id: input.farmId } } } : {}),
      ...(input.lotCode ? { lot: { connect: { code: input.lotCode } } } : {}),
      varieties: input.varieties.map((v) => v.trim()).filter(Boolean),
      tastingNotes: input.tastingNotes.map((v) => v.trim()).filter(Boolean),
      profile: input.profile as unknown as Prisma.InputJsonValue,
      bestFor: input.bestFor.map((b) => toDb<DbBrew>(b)),
      label: input.label as unknown as Prisma.InputJsonValue,
      isActive: input.isActive,
    };
  }

  /** Throws a BadRequest listing every problem. Public so the Excel import can check all rows first. */
  checkProduct(input: ProductInput, creating: boolean): void {
    const problems: string[] = [];
    if (input.name.trim().length < 2) problems.push('Name is needed.');
    if (input.tagline.trim().length < 2) problems.push('Short tagline is needed.');
    if (input.description.trim().length < 10) problems.push('Description is needed (a sentence or two).');
    if (input.species.length === 0) problems.push('Pick Arabica, Robusta or both.');
    if (!input.regionId) problems.push('Pick the region.');
    for (const k of ['acidity', 'body', 'sweetness', 'intensity'] as const) {
      const n = input.profile?.[k];
      if (!Number.isInteger(n) || n < 1 || n > 5) problems.push(`Taste: ${k} must be 1 to 5.`);
    }
    if (input.variants.length === 0) problems.push('Add at least one size.');
    const sizes = new Set<number>();
    for (const v of input.variants) {
      if (![250, 500, 1000].includes(v.weightGrams)) problems.push('Sizes are 250 g, 500 g or 1 kg.');
      if (sizes.has(v.weightGrams)) problems.push(`The ${v.weightGrams} g size is listed twice.`);
      sizes.add(v.weightGrams);
      if (!Number.isInteger(v.price) || v.price < 100 || v.price > 100_000) problems.push(`Price for ${v.weightGrams} g must be between $1 and $1,000.`);
      if (creating && v.initialStock !== undefined && (!Number.isInteger(v.initialStock) || v.initialStock < 0)) {
        problems.push(`Starting bags for ${v.weightGrams} g must be 0 or more.`);
      }
    }
    if (problems.length) throw new BadRequestException({ message: problems, error: 'Check the form' });
  }

  /* ───────────── Green lots (B2B) ───────────── */

  async listLots(): Promise<AdminLotListItem[]> {
    const rows = await this.prisma.greenLot.findMany({
      include: { region: true, allocations: { where: { status: 'ACTIVE' } } },
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    });
    return rows.map((l) => this.lotItem(l, l.allocations.reduce((n, a) => n + a.bags, 0)));
  }

  async getLot(code: string): Promise<AdminLot> {
    const l = await this.prisma.greenLot.findUnique({
      where: { code },
      include: { region: true, allocations: { include: { inquiry: true }, orderBy: { createdAt: 'desc' } } },
    });
    if (!l) throw new NotFoundException(`No lot ${code}`);
    const active = l.allocations.filter((a) => a.status === 'ACTIVE').reduce((n, a) => n + a.bags, 0);
    return {
      ...this.lotItem(l, active),
      input: {
        code: l.code,
        name: l.name,
        species: l.species as Species,
        process: l.process as Process,
        producerType: fromDb<FarmType>(l.producerType),
        varieties: l.varieties,
        grade: l.grade,
        regionId: l.regionId,
        ...(l.farmId ? { farmId: l.farmId } : {}),
        harvestSeason: l.harvestSeason,
        harvestMonths: l.harvestMonths,
        bagKg: l.bagKg,
        bagType: l.bagType,
        bagsTotal: l.bagsTotal,
        minBags: l.minBags,
        warehouse: l.warehouse,
        incoterms: l.incoterms,
        shipmentWindow: l.shipmentWindow,
        priceType: fromDb<'on-request' | 'indicative'>(l.priceType),
        ...(l.priceAmount != null ? { pricePerKg: l.priceAmount } : {}),
        ...(l.priceBasis ? { priceBasis: l.priceBasis } : {}),
        ...(l.cupScore > 0 ? { cupScore: l.cupScore } : {}),
        cupNotes: l.cupNotes,
        ...(l.moisturePct > 0 ? { moisturePct: l.moisturePct } : {}),
        ...(l.screen ? { screen: l.screen } : {}),
        ...(l.altitudeMin > 0 ? { altitudeMin: l.altitudeMin, altitudeMax: l.altitudeMax } : {}),
        summary: l.summary,
        status: (fromDb<LotStatus>(l.status) === 'sold-out' ? 'contracted' : fromDb<LotStatus>(l.status)) as LotInput['status'],
      },
      allocations: l.allocations.map((a) => allocationView(a, l.name)),
    };
  }

  async createLot(input: LotInput, actor: Actor): Promise<{ code: string }> {
    const code = input.code.trim().toUpperCase();
    this.checkLot({ ...input, code });
    if (await this.prisma.greenLot.findUnique({ where: { code } })) throw new ConflictException(`Lot ${code} already exists.`);
    const last = await this.prisma.greenLot.aggregate({ _max: { sortOrder: true } });
    await this.prisma.$transaction(async (tx) => {
      await tx.greenLot.create({
        data: {
          code,
          ...this.lotData(input),
          bagsAvailable: input.bagsTotal,
          cupping: { fragrance: 0, flavor: 0, aftertaste: 0, acidity: 0, body: 0, balance: 0, overall: 0 },
          waterActivity: 0,
          defects: '',
          density: 0,
          certifications: [],
          eudrPlotsMapped: 0,
          eudrPlotsTotal: 0,
          isSample: false,
          sortOrder: (last._max.sortOrder ?? 0) + 1,
        },
      });
      await this.audit.record({ actor, action: 'lot.created', entity: 'GreenLot', entityId: code, data: { bagsTotal: input.bagsTotal } }, tx);
    });
    return { code };
  }

  async updateLot(code: string, input: LotInput, actor: Actor): Promise<void> {
    const lot = await this.prisma.greenLot.findUnique({ where: { code }, include: { allocations: { where: { status: 'ACTIVE' } } } });
    if (!lot) throw new NotFoundException(`No lot ${code}`);
    this.checkLot({ ...input, code });
    const allocated = lot.allocations.reduce((n, a) => n + a.bags, 0);
    if (input.bagsTotal < allocated) {
      throw new BadRequestException(`${allocated} bags are already allocated, so the total can’t be lower than that.`);
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.greenLot.update({
        where: { code },
        data: { ...this.lotData(input), ...(input.farmId ? {} : { farm: { disconnect: true } }), isSample: false },
      });
      await this.refreshLot(tx, code);
      await this.audit.record({ actor, action: 'lot.updated', entity: 'GreenLot', entityId: code }, tx);
    });
  }

  /** Sell bags from a lot to a buyer (usually from a won enquiry). Shown to staff as "bags sold". */
  async allocate(
    code: string,
    input: { bags: number; buyerName: string; inquiryId?: string; note?: string },
    actor: Actor,
  ): Promise<void> {
    if (!Number.isInteger(input.bags) || input.bags < 1) throw new BadRequestException('Enter a whole number of bags.');
    if (input.buyerName.trim().length < 2) throw new BadRequestException('Who are the bags for?');
    await this.prisma.$transaction(
      async (tx) => {
        if (input.inquiryId && !(await tx.inquiry.findUnique({ where: { id: input.inquiryId } }))) {
          throw new BadRequestException('That enquiry no longer exists.');
        }
        await this.allocateIn(tx, code, input, actor);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );
  }

  /**
   * "Mark as won" on an enquiry: sell the bags from a lot to this buyer (when it's a green coffee
   * deal) and set the enquiry to Won, together, so the two never disagree.
   */
  async markWon(inquiryId: string, input: { lotCode?: string; bags?: number; note?: string }, actor: Actor): Promise<void> {
    const selling = Boolean(input.lotCode) || input.bags !== undefined;
    if (selling) {
      if (!input.lotCode) throw new BadRequestException('Pick the lot the bags come from.');
      if (!Number.isInteger(input.bags) || (input.bags ?? 0) < 1) throw new BadRequestException('Enter a whole number of bags.');
    }
    await this.prisma.$transaction(
      async (tx) => {
        const inquiry = await tx.inquiry.findUnique({ where: { id: inquiryId } });
        if (!inquiry) throw new NotFoundException('No such enquiry.');
        if (selling) {
          const buyerName = inquiry.company?.trim() || inquiry.contactName;
          await this.allocateIn(tx, input.lotCode!, { bags: input.bags!, buyerName, inquiryId, note: input.note }, actor);
        }
        if (inquiry.stage !== 'CONTRACTED') {
          await tx.inquiry.update({ where: { id: inquiryId }, data: { stage: 'CONTRACTED' } });
          await this.audit.record(
            { actor, action: 'inquiry.stage_changed', entity: 'Inquiry', entityId: inquiryId, data: { from: inquiry.stage, to: 'CONTRACTED', label: 'Won' } },
            tx,
          );
        }
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );
  }

  /** Locks the lot, checks bags are left, records the sale and updates the lot's count. */
  private async allocateIn(
    tx: Tx,
    code: string,
    input: { bags: number; buyerName: string; inquiryId?: string; note?: string },
    actor: Actor,
  ): Promise<void> {
    await tx.$queryRaw`SELECT code FROM "GreenLot" WHERE code = ${code} FOR UPDATE`;
    const lot = await tx.greenLot.findUnique({ where: { code }, include: { allocations: { where: { status: 'ACTIVE' } } } });
    if (!lot) throw new NotFoundException(`No lot ${code}`);
    const { available } = lotAvailability(lot.bagsTotal, lot.allocations.reduce((n, a) => n + a.bags, 0));
    if (input.bags > available) throw new BadRequestException(`Only ${available} bags are left in ${code}.`);
    await tx.lotAllocation.create({
      data: {
        lotCode: code,
        bags: input.bags,
        buyerName: input.buyerName.trim(),
        inquiryId: input.inquiryId ?? null,
        note: input.note?.trim() || null,
        actor: actor.id,
      },
    });
    await this.refreshLot(tx, code);
    const data = { lotCode: code, bags: input.bags, buyer: input.buyerName };
    await this.audit.record({ actor, action: 'lot.allocated', entity: 'GreenLot', entityId: code, data }, tx);
    if (input.inquiryId) await this.audit.record({ actor, action: 'lot.allocated', entity: 'Inquiry', entityId: input.inquiryId, data }, tx);
  }

  async cancelAllocation(id: string, actor: Actor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const a = await tx.lotAllocation.findUnique({ where: { id } });
      if (!a) throw new NotFoundException('No such allocation.');
      if (a.status === 'CANCELLED') return;
      await tx.lotAllocation.update({ where: { id }, data: { status: 'CANCELLED', cancelledAt: new Date() } });
      await this.refreshLot(tx, a.lotCode);
      const data = { lotCode: a.lotCode, bags: a.bags, buyer: a.buyerName };
      await this.audit.record({ actor, action: 'lot.allocation_cancelled', entity: 'GreenLot', entityId: a.lotCode, data }, tx);
      if (a.inquiryId) await this.audit.record({ actor, action: 'lot.allocation_cancelled', entity: 'Inquiry', entityId: a.inquiryId, data }, tx);
    });
  }

  /** bagsAvailable = total − active allocations; at 0 the lot shows Sold out, and comes back when bags free up. */
  private async refreshLot(tx: Tx, code: string): Promise<void> {
    const lot = await tx.greenLot.findUniqueOrThrow({ where: { code }, include: { allocations: { where: { status: 'ACTIVE' } } } });
    const { available, soldOut } = lotAvailability(lot.bagsTotal, lot.allocations.reduce((n, a) => n + a.bags, 0));
    const status: DbLotStatus = soldOut ? 'sold_out' : lot.status === 'sold_out' ? 'available' : lot.status;
    await tx.greenLot.update({ where: { code }, data: { bagsAvailable: available, status } });
  }

  private lotItem(
    l: { code: string; name: string; species: string; process: string; region: { name: string }; status: string; bagKg: number; bagsTotal: number; isSample: boolean },
    allocated: number,
  ): AdminLotListItem {
    return {
      code: l.code,
      name: l.name,
      species: l.species as Species,
      process: l.process as Process,
      regionName: l.region.name,
      status: fromDb<LotStatus>(l.status),
      bagKg: l.bagKg,
      bagsTotal: l.bagsTotal,
      bagsAllocated: allocated,
      bagsAvailable: lotAvailability(l.bagsTotal, allocated).available,
      isSample: l.isSample,
    };
  }

  private lotData(input: LotInput) {
    const indicative = input.priceType === 'indicative' && input.pricePerKg;
    return {
      name: input.name.trim(),
      species: input.species,
      process: input.process,
      producerType: toDb<DbFarmType>(input.producerType),
      varieties: input.varieties.map((v) => v.trim()).filter(Boolean),
      grade: input.grade.trim(),
      region: { connect: { id: input.regionId } },
      ...(input.farmId ? { farm: { connect: { id: input.farmId } } } : {}),
      altitudeMin: input.altitudeMin ?? 0,
      altitudeMax: input.altitudeMax ?? input.altitudeMin ?? 0,
      harvestSeason: input.harvestSeason.trim(),
      harvestMonths: input.harvestMonths.trim(),
      cupScore: input.cupScore ?? 0,
      cupNotes: input.cupNotes.map((v) => v.trim()).filter(Boolean),
      moisturePct: input.moisturePct ?? 0,
      screen: input.screen?.trim() ?? '',
      bagKg: input.bagKg,
      bagType: input.bagType.trim(),
      bagsTotal: input.bagsTotal,
      minBags: input.minBags,
      warehouse: input.warehouse.trim(),
      incoterms: input.incoterms.map((v) => v.trim()).filter(Boolean),
      shipmentWindow: input.shipmentWindow.trim(),
      priceType: toDb<PriceType>(indicative ? 'indicative' : 'on-request'),
      priceAmount: indicative ? input.pricePerKg! : null,
      priceCurrency: indicative ? ('USD' as const) : null,
      priceBasis: indicative ? input.priceBasis?.trim() || null : null,
      summary: input.summary.trim(),
      status: toDb<DbLotStatus>(input.status),
    };
  }

  checkLot(input: LotInput): void {
    const problems: string[] = [];
    if (!/^[A-Z0-9][A-Z0-9-]{2,39}$/.test(input.code)) problems.push('Lot code: letters, numbers and dashes, e.g. BSL-27-KYE-02.');
    if (input.name.trim().length < 2) problems.push('Name is needed.');
    if (!input.regionId) problems.push('Pick the region.');
    if (!input.grade.trim()) problems.push('Grade is needed.');
    if (!input.harvestSeason.trim()) problems.push('Harvest season is needed.');
    if (!Number.isInteger(input.bagKg) || input.bagKg < 1 || input.bagKg > 100) problems.push('Bag size must be 1–100 kg.');
    if (!Number.isInteger(input.bagsTotal) || input.bagsTotal < 1) problems.push('Total bags must be 1 or more.');
    if (!Number.isInteger(input.minBags) || input.minBags < 1) problems.push('Minimum order must be 1 bag or more.');
    if (!input.warehouse.trim()) problems.push('Where are the bags stored?');
    if (input.priceType === 'indicative' && !(input.pricePerKg && input.pricePerKg > 0)) problems.push('Enter the indicative price per kg.');
    if (input.cupScore !== undefined && (input.cupScore < 0 || input.cupScore > 100)) problems.push('Cup score is 0–100.');
    if (input.summary.trim().length < 10) problems.push('Add a short summary for buyers.');
    if (problems.length) throw new BadRequestException({ message: problems, error: 'Check the form' });
  }
}

export function allocationView(
  a: { id: string; lotCode: string; buyerName: string; bags: number; status: 'ACTIVE' | 'CANCELLED'; note: string | null; inquiryId: string | null; createdAt: Date; cancelledAt: Date | null; inquiry?: { reference: string } | null },
  lotName: string,
): AllocationView {
  return {
    id: a.id,
    lotCode: a.lotCode,
    lotName,
    buyerName: a.buyerName,
    bags: a.bags,
    status: a.status,
    ...(a.note ? { note: a.note } : {}),
    ...(a.inquiryId ? { inquiryId: a.inquiryId } : {}),
    ...(a.inquiry ? { inquiryReference: a.inquiry.reference } : {}),
    createdAt: a.createdAt.toISOString(),
    ...(a.cancelledAt ? { cancelledAt: a.cancelledAt.toISOString() } : {}),
  };
}

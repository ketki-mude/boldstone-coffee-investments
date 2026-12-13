import { describe, expect, it, vi } from 'vitest';
import type { Actor } from '../common/actor.js';
import { AdminCatalogService } from './admin-catalog.service.js';
import { AdminRoastsService } from './admin-roasts.service.js';

/* Small in-memory stand-ins for the parts of Prisma these two workflows touch. */

const actor: Actor = { type: 'HUMAN', id: 'staff:s1:Patrick' };
const NOW = new Date('2026-12-14T00:00:00Z');

function roastWorld() {
  const product = {
    id: 'p1',
    slug: 'legacy-coffee-estate',
    name: 'Legacy Coffee Estate',
    lotCode: 'KYE-01',
    farmId: 'farm-1',
    roastLevel: 'medium',
    variants: [
      { id: 'v250', weightGrams: 250 },
      { id: 'v1k', weightGrams: 1000 },
    ],
  };
  let seq = 0;
  const batches: Record<string, unknown>[] = [];
  const traces: Record<string, unknown>[] = [];
  const tx = {
    counter: { upsert: vi.fn(async () => ({ value: ++seq })) },
    roastBatch: { create: vi.fn(async ({ data }) => batches.push(data)) },
    traceRecord: { create: vi.fn(async ({ data }) => traces.push(data)) },
  };
  const prisma = {
    product: { findUnique: vi.fn(async () => product) },
    greenLot: { findUnique: vi.fn(async () => ({ code: 'KYE-01', farmId: 'farm-1' })) },
    roastBatch: {
      findUnique: vi.fn(async () => ({
        code: 'RB-2612-0001',
        roastedOn: NOW,
        lotCode: 'KYE-01',
        roastLevel: 'medium',
        greenKg: 6,
        roastedKg: null,
        notes: null,
        createdAt: NOW,
        traceRecords: traces.map((t) => ({ ...t, product: { id: 'p1', name: product.name } })),
      })),
    },
    $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  const inventory = { receive: vi.fn(async () => undefined) };
  const audit = { record: vi.fn(async () => undefined) };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const service = new AdminRoastsService(prisma as any, audit as any, inventory as any);
  return { service, inventory, traces, audit };
}

const roast = { productId: 'p1', roastedOn: '2026-12-14', bestBefore: '2027-06-14', greenKg: 6 };

describe('recording a roast', () => {
  it('makes one bag code per size and adds the packed bags to stock', async () => {
    const { service, inventory, traces } = roastWorld();
    await service.create({ ...roast, bags: { 250: 20, 1000: 0 } }, actor, NOW);
    expect(traces).toHaveLength(2);
    expect(inventory.receive).toHaveBeenCalledTimes(1);
    expect(inventory.receive).toHaveBeenCalledWith(expect.anything(), 'v250', 20, actor.id, expect.stringMatching(/^From roast RB-/));
  });

  it('adds nothing to stock when no bags are given (roasting to order)', async () => {
    const { service, inventory } = roastWorld();
    await service.create(roast, actor, NOW);
    expect(inventory.receive).not.toHaveBeenCalled();
  });

  it('refuses sizes the coffee is not sold in, and odd numbers', async () => {
    const { service } = roastWorld();
    await expect(service.create({ ...roast, bags: { 500: 5 } }, actor, NOW)).rejects.toThrow(/isn't sold in 500 g/);
    await expect(service.create({ ...roast, bags: { 250: 2.5 } }, actor, NOW)).rejects.toThrow(/whole number/);
    await expect(service.create({ ...roast, bags: { 250: -3 } }, actor, NOW)).rejects.toThrow(/whole number/);
  });
});

function lotWorld(stage = 'NEW') {
  const inquiry = { id: 'inq1', company: 'Hill Roasters', contactName: 'Ana', stage };
  const lot = { code: 'KYE-01', bagsTotal: 100, status: 'available', allocations: [{ bags: 16 }] };
  const sales: Record<string, unknown>[] = [];
  const tx = {
    $queryRaw: vi.fn(async () => []),
    inquiry: {
      findUnique: vi.fn(async () => inquiry),
      update: vi.fn(async ({ data }: { data: { stage: string } }) => Object.assign(inquiry, data)),
    },
    greenLot: {
      findUnique: vi.fn(async () => lot),
      findUniqueOrThrow: vi.fn(async () => ({ ...lot, allocations: [...lot.allocations, ...sales] })),
      update: vi.fn(async () => undefined),
    },
    lotAllocation: { create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => sales.push(data)) },
  };
  const prisma = { $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)) };
  const audit = { record: vi.fn(async () => undefined) };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const service = new AdminCatalogService(prisma as any, {} as any, audit as any);
  return { service, inquiry, sales, tx };
}

describe('marking an enquiry as won', () => {
  it('sells the bags to the buyer and sets the stage to Won together', async () => {
    const { service, inquiry, sales } = lotWorld();
    await service.markWon('inq1', { lotCode: 'KYE-01', bags: 40 }, actor);
    expect(sales).toEqual([expect.objectContaining({ lotCode: 'KYE-01', bags: 40, buyerName: 'Hill Roasters', inquiryId: 'inq1' })]);
    expect(inquiry.stage).toBe('CONTRACTED');
  });

  it('can be won without selling green coffee (e.g. a wholesale café)', async () => {
    const { service, inquiry, sales } = lotWorld();
    await service.markWon('inq1', {}, actor);
    expect(sales).toHaveLength(0);
    expect(inquiry.stage).toBe('CONTRACTED');
  });

  it('refuses more bags than are left, and changes nothing', async () => {
    const { service, inquiry, sales } = lotWorld();
    await expect(service.markWon('inq1', { lotCode: 'KYE-01', bags: 85 }, actor)).rejects.toThrow(/Only 84 bags/);
    expect(sales).toHaveLength(0);
    expect(inquiry.stage).toBe('NEW');
  });

  it('needs both the lot and a whole number of bags', async () => {
    const { service } = lotWorld();
    await expect(service.markWon('inq1', { bags: 10 }, actor)).rejects.toThrow(/Pick the lot/);
    await expect(service.markWon('inq1', { lotCode: 'KYE-01', bags: 0 }, actor)).rejects.toThrow(/whole number/);
  });
});

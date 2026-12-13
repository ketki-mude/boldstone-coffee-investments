import { describe, expect, it } from 'vitest';
import {
  canMove,
  canShip,
  customerCanCancel,
  customerCanEditAddress,
  itemsSummary,
  refundProblem,
  refundable,
  staffCanCancel,
} from './order-rules.js';

describe('order status rules', () => {
  it('moves forward one or more steps up to Packed, and Shipped → Delivered', () => {
    expect(canMove('paid', 'roasting')).toBe(true);
    expect(canMove('paid', 'packed')).toBe(true);
    expect(canMove('roasting', 'packed')).toBe(true);
    expect(canMove('out-for-delivery', 'delivered')).toBe(true);
  });

  it('allows one step back to fix a mistake, but not once shipped', () => {
    expect(canMove('roasting', 'paid')).toBe(true);
    expect(canMove('packed', 'roasting')).toBe(true);
    expect(canMove('packed', 'paid')).toBe(false);
    expect(canMove('out-for-delivery', 'packed')).toBe(false);
  });

  it('never moves unpaid, cancelled or delivered orders', () => {
    expect(canMove('awaiting-payment', 'roasting')).toBe(false);
    expect(canMove('cancelled', 'roasting')).toBe(false);
    expect(canMove('paid', 'delivered')).toBe(false);
    expect(canMove('delivered', 'packed')).toBe(false);
  });

  it('ships only orders that are paid and not yet shipped', () => {
    expect(canShip('packed')).toBe(true);
    expect(canShip('paid')).toBe(true);
    expect(canShip('cancelled')).toBe(false);
    expect(canShip('awaiting-payment')).toBe(false);
    expect(canShip('out-for-delivery')).toBe(false);
  });

  it('lets customers cancel only while New; staff until it leaves', () => {
    expect(customerCanCancel('paid')).toBe(true);
    expect(customerCanCancel('roasting')).toBe(false);
    expect(staffCanCancel('packed')).toBe(true);
    expect(staffCanCancel('out-for-delivery')).toBe(false);
    expect(customerCanEditAddress('roasting')).toBe(true);
    expect(customerCanEditAddress('packed')).toBe(false);
  });
});

describe('refund limits', () => {
  const paid = [{ status: 'SUCCEEDED', amount: 5000, refundedAmount: 1000 }];

  it('refunds at most what was paid and not yet refunded', () => {
    expect(refundable(paid)).toBe(4000);
    expect(refundProblem(4000, paid)).toBeNull();
    expect(refundProblem(4001, paid)).toMatch(/at most \$40\.00/);
  });

  it('ignores failed or pending payments and rejects zero or fractions', () => {
    expect(refundable([{ status: 'FAILED', amount: 5000, refundedAmount: 0 }])).toBe(0);
    expect(refundProblem(100, [{ status: 'PENDING', amount: 5000, refundedAmount: 0 }])).toMatch(/Nothing has been paid/);
    expect(refundProblem(0, paid)).toMatch(/above \$0/);
    expect(refundProblem(10.5, paid)).toMatch(/above \$0/);
  });

  it('a fully refunded payment can’t be refunded again', () => {
    expect(refundProblem(1, [{ status: 'REFUNDED', amount: 5000, refundedAmount: 5000 }])).toMatch(/already been refunded/);
  });
});

describe('itemsSummary', () => {
  it('reads like a packing list', () => {
    expect(
      itemsSummary([
        { quantity: 2, productName: 'Legacy Coffee Estate', weightGrams: 250, grind: 'whole_bean' },
        { quantity: 1, productName: 'Tooro', weightGrams: 1000, grind: 'ground' },
      ]),
    ).toBe('2 × Legacy Coffee Estate 250 g (beans), 1 × Tooro 1 kg (ground)');
  });
});

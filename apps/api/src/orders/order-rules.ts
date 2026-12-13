import type { OrderStatus } from '@boldstone/shared';

/**
 * Order rules in one place, shared by the admin and customer accounts.
 *
 *   awaiting-payment → paid (New) → roasting → packed → out-for-delivery (Shipped) → delivered
 *   cancelled can be reached from anything before Shipped.
 */
const FLOW: OrderStatus[] = ['paid', 'roasting', 'packed', 'out-for-delivery', 'delivered'];

export type StaffMove = 'paid' | 'roasting' | 'packed' | 'delivered';

/** Staff can move an order forward through the flow, or one step back to fix a mistake (not once shipped). */
export function canMove(from: OrderStatus, to: StaffMove): boolean {
  const a = FLOW.indexOf(from);
  const b = FLOW.indexOf(to);
  if (a < 0 || b < 0 || a === b) return false;
  if (to === 'delivered') return from === 'out-for-delivery';
  if (b > a) return b <= FLOW.indexOf('packed');
  // Back one step, only before shipping.
  return a - b === 1 && a <= FLOW.indexOf('packed');
}

export function canShip(status: OrderStatus): boolean {
  return status === 'paid' || status === 'roasting' || status === 'packed';
}

/** Staff may cancel anything that hasn't left the building. */
export function staffCanCancel(status: OrderStatus): boolean {
  return status === 'awaiting-payment' || status === 'paid' || status === 'roasting' || status === 'packed';
}

/** Customers may cancel on their own only while the order is New (not started yet). */
export function customerCanCancel(status: OrderStatus): boolean {
  return status === 'paid' || status === 'awaiting-payment';
}

export function staffCanEditAddress(status: OrderStatus): boolean {
  return status !== 'out-for-delivery' && status !== 'delivered' && status !== 'cancelled';
}

/** Customers can change the address until the order is packed. */
export function customerCanEditAddress(status: OrderStatus): boolean {
  return status === 'awaiting-payment' || status === 'paid' || status === 'roasting';
}

interface PaymentLike {
  status: string;
  amount: number;
  refundedAmount: number;
}

/** Money taken and not yet given back: the most that can still be refunded. */
export function refundable(payments: PaymentLike[]): number {
  return payments
    .filter((p) => p.status === 'SUCCEEDED' || p.status === 'REFUNDED')
    .reduce((sum, p) => sum + Math.max(0, p.amount - p.refundedAmount), 0);
}

/** Checks a refund request. Returns a problem in plain English, or null when it's fine. */
export function refundProblem(amount: number, payments: PaymentLike[]): string | null {
  if (!Number.isInteger(amount) || amount <= 0) return 'Enter an amount above $0.';
  const max = refundable(payments);
  if (max === 0) return 'Nothing has been paid on this order, or it has already been refunded in full.';
  if (amount > max) return `You can refund at most $${(max / 100).toFixed(2)} on this order.`;
  return null;
}

/** "2 × Legacy Coffee Estate 250 g (beans)" lines → one short summary. */
export function itemsSummary(lines: { quantity: number; productName: string; weightGrams: number; grind: string }[]): string {
  return lines
    .map((l) => `${l.quantity} × ${l.productName} ${sizeLabel(l.weightGrams)} (${l.grind.startsWith('whole') ? 'beans' : 'ground'})`)
    .join(', ');
}

export function sizeLabel(grams: number): string {
  return grams >= 1000 ? `${grams / 1000} kg` : `${grams} g`;
}

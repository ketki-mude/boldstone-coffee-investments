import type { Db } from '../prisma/prisma.service.js';
import { yymmLocal } from './dates.js';

/**
 * Human-friendly sequential numbers, reset every month:
 *   BS-2611-0001 (orders)  INQ-2611-0001 (inquiries)  RB-2612-0001 (roast batches)  BSK-2612-0001 (bag trace codes)
 * The counter row is incremented with an atomic upsert, so concurrent requests never collide.
 */
export async function nextNumber(db: Db, prefix: 'BS' | 'INQ' | 'PAY' | 'RB' | 'BSK', now: Date = new Date()): Promise<string> {
  const yymm = yymmLocal(now);
  const key = `${prefix}:${yymm}`;
  const row = await db.counter.upsert({
    where: { key },
    create: { key, value: 1 },
    update: { value: { increment: 1 } },
  });
  return formatNumber(prefix, yymm, row.value);
}

export function formatNumber(prefix: string, yymm: string, seq: number): string {
  return `${prefix}-${yymm}-${String(seq).padStart(4, '0')}`;
}

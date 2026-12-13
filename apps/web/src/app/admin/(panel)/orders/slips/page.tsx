import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminOrder, company } from '@boldstone/shared';
import { Empty, Notice } from '@/components/admin/ui';
import { fmtDate, grindLabel, sizeLabel } from '@/lib/admin-format';
import { apiFetch, staffToken } from '@/lib/server-api';
import { PrintButton } from '../print-button';

export const metadata: Metadata = { title: 'Packing slips' };

/** One packing slip per order, one per printed page: address, bags to pack, gift message. */
export default async function PackingSlipsPage({ searchParams }: { searchParams: Promise<{ numbers?: string }> }) {
  const { numbers = '' } = await searchParams;
  const wanted = [...new Set(numbers.split(',').map((n) => n.trim()).filter(Boolean))].slice(0, 100);
  const token = await staffToken();
  const results = await Promise.all(
    wanted.map((n) => apiFetch<AdminOrder>(`/admin/orders/${encodeURIComponent(n)}`, { token })),
  );
  const orders = results.filter((r) => r.ok).map((r) => r.data);
  const missing = wanted.filter((_, i) => !results[i].ok);

  if (orders.length === 0) {
    return (
      <Empty>
        No orders to print. Tick orders on the{' '}
        <Link href="/admin/orders" className="underline">
          Orders
        </Link>{' '}
        page first.
      </Empty>
    );
  }

  return (
    <div className="print-sheet">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-2">
          {orders.length} packing slip{orders.length === 1 ? '' : 's'}. Each prints on its own page.
        </p>
        <div className="flex gap-2">
          <Link href="/admin/orders" className="text-sm underline">
            Back to orders
          </Link>
          <PrintButton label="Print slips" />
        </div>
      </div>
      {missing.length > 0 && (
        <div className="no-print mb-4">
          <Notice tone="warn">Couldn’t load: {missing.join(', ')}.</Notice>
        </div>
      )}

      {orders.map((o, i) => (
        <article
          key={o.number}
          className="mx-auto mb-8 max-w-[46rem] rounded-[4px] border border-line bg-white p-8 print:mb-0 print:max-w-none print:border-0 print:p-0"
          style={i < orders.length - 1 ? { breakAfter: 'page' } : undefined}
        >
          <div className="flex items-start justify-between gap-6 border-b border-ink pb-4">
            <div>
              <p className="eyebrow text-leaf">{company.brand}</p>
              <p className="mt-1 text-sm text-ink-3">Roasted in Melbourne · Grown in Uganda</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-xl font-medium">{o.number}</p>
              <p className="text-sm text-ink-3">{fmtDate(o.paidAt ?? o.createdAt)}</p>
            </div>
          </div>

          <section className="mt-6">
            <p className="eyebrow text-ink-3">Ship to</p>
            {o.address ? (
              <address className="mt-2 text-[1.35rem] not-italic leading-snug">
                {o.customer.fullName}
                <br />
                {o.address.line1}
                <br />
                {o.address.suburb} {o.address.state} {o.address.postcode}
              </address>
            ) : (
              <p className="mt-2 text-ink-3">No address on this order.</p>
            )}
            {o.customer.phone && <p className="mt-1 text-sm text-ink-2">{o.customer.phone}</p>}
            {o.address?.directions && <p className="mt-2 text-sm">Delivery notes: {o.address.directions}</p>}
          </section>

          <section className="mt-8">
            <p className="eyebrow text-ink-3">Pack</p>
            <table className="mt-2 w-full border-collapse text-[1rem]">
              <tbody>
                {o.lines.map((l) => (
                  <tr key={l.id} className="border-b border-line">
                    <td className="w-8 py-3 align-top">
                      <span className="inline-block size-5 rounded-[2px] border-2 border-ink" aria-hidden />
                    </td>
                    <td className="py-3 pr-3 align-top font-mono text-lg font-medium">{l.quantity} ×</td>
                    <td className="py-3 align-top">
                      {l.productName}
                      <span className="block text-sm text-ink-2">
                        {sizeLabel(l.weightGrams)} · {grindLabel(l.grind)}
                        {l.traceCode && <span className="font-mono"> · {l.traceCode}</span>}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-sm text-ink-3">
              {o.lines.reduce((n, l) => n + l.quantity, 0)} bag{o.lines.reduce((n, l) => n + l.quantity, 0) === 1 ? '' : 's'} in all
            </p>
          </section>

          {o.giftMessage && (
            <section className="mt-6 rounded-[3px] border border-dashed border-ink/40 p-4">
              <p className="eyebrow text-ink-3">Gift message: write on a card</p>
              <p className="mt-2 text-lg">{o.giftMessage}</p>
            </section>
          )}

          <p className="mt-10 font-display text-xl">Thank you for drinking Boldstone.</p>
          <p className="mt-1 text-sm text-ink-2">
            Scan the code on your bag to see the farm it came from. Questions? {company.email}
          </p>
        </article>
      ))}
    </div>
  );
}

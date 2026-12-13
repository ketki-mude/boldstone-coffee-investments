import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminToday, can, formatMoney } from '@boldstone/shared';
import { LinkButton } from '@/components/ui';
import { sizeLabel } from '@/lib/admin-format';
import { getStaff, staffGet } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Home' };

interface Todo {
  text: React.ReactNode;
  detail?: string;
  href: string;
  action: string;
  urgent?: boolean;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Home: what needs doing, one button each (like Shopify's home "things to do"). */
export default async function HomePage() {
  const [today, staff] = await Promise.all([staffGet<AdminToday>('/admin/today'), getStaff()]);
  const hour = Number(new Intl.DateTimeFormat('en-AU', { hour: 'numeric', hour12: false, timeZone: 'Australia/Melbourne' }).format(new Date()));
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const first = staff?.name.split(' ')[0] ?? '';
  const canOrders = staff ? can(staff.roles, 'orders') : false;
  const canContent = staff ? can(staff.roles, 'content') : false;

  // Only the jobs this person can do. Unpaid checkouts aren't listed: they cancel themselves after an hour.
  const todos: Todo[] = [];
  if (canOrders) {
    if (today.toSend > 0) {
      todos.push({
        text: <>{plural(today.toSend, 'order')} to send</>,
        detail: 'Paid and waiting. Pack the bags, post them and add the tracking number.',
        href: '/admin/orders',
        action: 'Send orders',
        urgent: true,
      });
    }
    if (today.needsAttention > 0) {
      todos.push({
        text: <>{plural(today.needsAttention, 'subscription payment')} failed</>,
        detail: 'The customer was emailed a link to update their card. Get in touch if it’s been a few days.',
        href: '/admin/subscriptions?tab=attention',
        action: 'See who',
        urgent: true,
      });
    }
    if (today.newEnquiries > 0) {
      todos.push({
        text: <>{plural(today.newEnquiries, 'new wholesale enquiry', 'new wholesale enquiries')}</>,
        detail: 'Cafés, roasters and green coffee buyers waiting for a reply.',
        href: '/admin/enquiries',
        action: 'Reply',
      });
    }
    for (const s of today.lowStock) {
      todos.push({
        text: (
          <>
            {s.productName} {sizeLabel(s.weightGrams)}: {s.left === 0 ? 'sold out' : `only ${plural(s.left, 'bag')} left`}
          </>
        ),
        detail: s.left === 0 ? 'Customers can’t buy this size until you add bags.' : 'Add bags when the next ones are packed.',
        href: '/admin/coffees',
        action: 'Add bags',
        urgent: s.left === 0,
      });
    }
  }

  return (
    <div className="max-w-4xl">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-[2rem] leading-tight sm:text-[2.4rem]">
          {greeting}
          {first ? `, ${first}` : ''}
        </h1>
        <p className="text-[0.9375rem] text-ink-2">
          This week: <strong className="tabular font-semibold text-ink">{formatMoney(today.salesThisWeek)}</strong> from{' '}
          {plural(today.ordersThisWeek, 'order')}
        </p>
      </header>

      <section aria-labelledby="todo-title">
        <h2 id="todo-title" className="mb-3 text-[1.05rem] font-semibold">
          To do
        </h2>
        {todos.length === 0 ? (
          <div className="rounded-[4px] border border-line bg-white/70 px-5 py-8">
            <p className="font-display text-2xl">All done.</p>
            <p className="mt-1 text-ink-2">
              {canOrders ? 'Nothing needs you right now. New orders and enquiries show up here.' : 'Nothing needs you right now.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-[4px] border border-line bg-white/70">
            {todos.map((t, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="flex items-center gap-2.5 text-[1.0625rem] font-medium text-ink">
                    {t.urgent && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-cherry" />}
                    {t.text}
                  </p>
                  {t.detail && <p className="mt-0.5 text-sm text-ink-3">{t.detail}</p>}
                </div>
                <LinkButton href={t.href} size="sm" variant={t.urgent ? 'primary' : 'secondary'} className="shrink-0">
                  {t.action}
                </LinkButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="shortcuts-title" className="mt-10">
        <h2 id="shortcuts-title" className="mb-3 text-[1.05rem] font-semibold">
          Shortcuts
        </h2>
        <div className="flex flex-wrap gap-2">
          <Shortcut href="/admin/orders?tab=all">Find an order</Shortcut>
          {canOrders && <Shortcut href="/admin/roasts">Record a roast</Shortcut>}
          {canOrders && <Shortcut href="/admin/coffees">Add bags to stock</Shortcut>}
          {canContent && <Shortcut href="/admin/coffees/new">Add a coffee</Shortcut>}
          <Shortcut href="/admin/customers">Find a customer</Shortcut>
        </div>
      </section>
    </div>
  );
}

function Shortcut({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="rounded-[3px] border border-line-2 bg-white/70 px-3.5 py-2 text-sm text-ink hover:border-ink">
      {children}
    </Link>
  );
}

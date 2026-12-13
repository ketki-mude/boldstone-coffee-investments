import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminProductListItem, can, formatMoney } from '@boldstone/shared';
import { Badge, Empty, PageHeader } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { sizeLabel } from '@/lib/admin-format';
import { cn } from '@/lib/format';
import { getStaff, staffGet } from '@/lib/server-api';
import { StockLine } from './stock-line';

export const metadata: Metadata = { title: 'Coffees & stock' };

export default async function CoffeesPage() {
  const [coffees, staff] = await Promise.all([staffGet<AdminProductListItem[]>('/admin/coffees'), getStaff()]);
  const lowCount = coffees.reduce((n, c) => n + c.variants.filter((v) => v.isActive && v.isLow).length, 0);

  return (
    <>
      <PageHeader title="Coffees & stock" eyebrow="Retail">
        {lowCount > 0 && <p className="text-sm text-cherry">{lowCount} size{lowCount === 1 ? ' is' : 's are'} low on stock</p>}
        {staff && can(staff.roles, 'content') && (
          <Link href="/admin/coffees/new" className={buttonClass('primary', 'md')}>
            Add coffee
          </Link>
        )}
      </PageHeader>

      {coffees.length === 0 ? (
        <Empty>No coffees yet. Add the first one.</Empty>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {coffees.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/coffees/${encodeURIComponent(c.id)}`}
                className="block h-full rounded-[4px] border border-line bg-white/70 p-4 transition-colors hover:border-ink sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="relative mt-0.5 h-11 w-8 shrink-0 overflow-hidden rounded-[2px]"
                    style={{ background: c.label.base }}
                    aria-hidden
                  >
                    <span className="absolute inset-x-0 bottom-0 h-2" style={{ background: c.label.accent }} />
                    <span className="absolute left-1.5 top-2 h-1 w-4 rounded-full" style={{ background: c.label.ink }} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-[1.25rem] leading-tight">{c.name}</h2>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Badge className={c.isActive ? 'border-leaf/40 bg-leaf-3 text-leaf' : 'border-line-2 bg-paper-2 text-ink-3'}>
                        {c.isActive ? 'On the shop' : 'Hidden'}
                      </Badge>
                      {c.isSample && <Badge className="border-dashed border-ink-3/60 bg-transparent text-ink-3">Sample</Badge>}
                    </div>
                  </div>
                  <span className="text-sm text-ink-3">Edit →</span>
                </div>
                <ul className="mt-4 space-y-3">
                  {c.variants.map((v) => (
                    <li key={v.id} className={cn(!v.isActive && 'opacity-60')}>
                      <p className="mb-1 text-sm">
                        <span className="font-medium">{sizeLabel(v.weightGrams)}</span>
                        <span className="text-ink-3"> · {formatMoney(v.price)}</span>
                        {!v.isActive && <span className="text-ink-3"> · not on sale</span>}
                      </p>
                      <StockLine variant={v} />
                    </li>
                  ))}
                </ul>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { products, traceRecords } from '@boldstone/shared';
import { IconScan } from '@/components/icons';
import { Photo } from '@/components/photo';
import { TraceForm } from '@/components/trace-form';
import { isoDate } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Trace your bag',
  description: 'Enter the code on your Boldstone bag to see the farm, the harvest and the roast it came from.',
};

export default function TracePage() {
  return (
    <section className="container-x grid gap-12 pb-24 pt-10 lg:grid-cols-12 lg:gap-16 lg:pt-16">
      <div className="lg:col-span-6">
        <IconScan size={34} className="text-leaf" />
        <h1 className="mt-6 text-[2.8rem] leading-[0.98] sm:text-[4rem]">Where did your coffee come from?</h1>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-2">
          Scan the QR code on the back of your bag, or type the code printed under it. You’ll see the farm, the day it was
          picked, how it was dried and when it was roasted.
        </p>
        <TraceForm className="mt-8 max-w-lg" />

        <div className="mt-14">
          <p className="eyebrow text-ink-3">Recent roasts</p>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {traceRecords.map((t) => {
              const p = products.find((x) => x.slug === t.productSlug);
              return (
                <li key={t.code}>
                  <Link href={`/trace/${t.code}`} className="flex items-center justify-between gap-4 py-4 hover:bg-paper-2/50">
                    <span>
                      <span className="block font-mono text-sm">{t.code}</span>
                      <span className="text-sm text-ink-3">
                        {p?.name} · roasted {isoDate(t.roastedOn)}
                      </span>
                    </span>
                    <span className="text-sm font-medium">View →</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="lg:col-span-6">
        <Photo subject="drying" className="aspect-[4/5] rounded-[3px]" priority />
      </div>
    </section>
  );
}

import Link from 'next/link';
import { FREE_DELIVERY_THRESHOLD, formatMoney, traceRecords } from '@boldstone/shared';
import { IconArrowRight, IconLeaf, IconScan, IconTruck } from '@/components/icons';
import { JuteBags } from '@/components/jute-bags';
import { Photo } from '@/components/photo';
import { ProductCard } from '@/components/product-card';
import { TraceForm } from '@/components/trace-form';
import { traceTagInfo } from '@/components/trace-tag';
import { LinkButton, TextLink } from '@/components/ui';
import { getProducts } from '@/lib/data';

/*
 * The home page does three jobs, in this order: sell the coffee, prove where it comes from, and send businesses
 * to the right door. Everything else (farms, subscriptions, lots, news) lives on its own page.
 */
export default async function HomePage() {
  const products = await getProducts();
  const [first, second] = traceRecords;

  return (
    <>
      {/* ───────────── Hero ───────────── */}
      <section className="container-x grid gap-8 pb-14 pt-8 sm:pt-12 lg:grid-cols-12 lg:gap-12 lg:pb-20 lg:pt-14">
        <div className="flex flex-col justify-center lg:col-span-6 lg:pr-4">
          <h1 className="text-[2.75rem] leading-[0.98] sm:text-[4rem] lg:text-[4.9rem] xl:text-[5.4rem]">
            Coffee you can trace back to <em className="italic text-leaf" style={{ fontVariationSettings: "'SOFT' 100, 'WONK' 1" }}>the&nbsp;tree.</em>
          </h1>
          <p className="mt-5 max-w-[30rem] text-[1.0625rem] leading-relaxed text-ink-2 sm:text-lg">
            Grown and roasted in Western Uganda, delivered to your door. Every bag has a code that shows the farm it came from.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/shop" size="lg" arrow>
              Shop coffee
            </LinkButton>
            <LinkButton href="/business" size="lg" variant="secondary">
              Buying for a business?
            </LinkButton>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-2">
            <li className="flex items-center gap-2">
              <IconLeaf size={16} className="text-leaf" /> Roasted every week
            </li>
            <li className="flex items-center gap-2">
              <IconTruck size={16} className="text-leaf" /> Free delivery over {formatMoney(FREE_DELIVERY_THRESHOLD, { compact: true })}
            </li>
            <li className="flex items-center gap-2">
              <span className="rounded-[2px] bg-[#ffcc00] px-1 font-mono text-[0.625rem] font-medium leading-4 text-[#1b1b1b]">MoMo</span> Pay by mobile money
            </li>
          </ul>
        </div>

        <div className="@container relative lg:col-span-6">
          <Photo subject="picking" priority className="aspect-square w-full rounded-[3px]" sizes="(min-width: 1024px) 45vw, 100vw" />
          {/* Two sacks standing at the foot of the photo; the top ~40% of each overlaps it. */}
          <JuteBags
            tags={[traceTagInfo(first), traceTagInfo(second ?? first)]}
            className="z-10 -mt-[calc(min(100cqw,30rem)*0.27)] w-[min(100cqw,30rem)] sm:ml-8 lg:-ml-10"
          />
        </div>
      </section>

      {/* ───────────── Coffees ───────────── */}
      <section className="border-t border-line py-14 lg:py-20">
        <div className="container-x">
          <div className="flex items-end justify-between gap-6">
            <div>
              <h2 className="text-[2rem] sm:text-[2.6rem]">Our coffees</h2>
              <p className="mt-2 text-ink-2">Whole bean or ground. Subscribe to any coffee and save 10%.</p>
            </div>
            <TextLink href="/shop" className="shrink-0">
              Shop all
            </TextLink>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:mt-10 lg:grid-cols-4 lg:gap-x-6">
            {products.map((p, i) => (
              <ProductCard key={p.slug} product={p} priority={i < 2} />
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Trace ───────────── */}
      <section className="container-x pb-14 lg:pb-20">
        <div className="grain grid gap-6 overflow-hidden rounded-[3px] bg-forest p-6 text-paper sm:p-10 lg:grid-cols-2 lg:items-center lg:gap-12">
          <div className="flex items-start gap-4">
            <IconScan size={30} className="mt-1 shrink-0 text-sun" />
            <div>
              <h2 className="text-[1.75rem] leading-tight sm:text-[2.2rem]">Every bag has a code.</h2>
              <p className="mt-2 text-paper/75">Enter it to see the farm, the harvest date and the day it was roasted.</p>
            </div>
          </div>
          <TraceForm tone="dark" />
        </div>
      </section>

      {/* ───────────── For business ───────────── */}
      <section className="border-t border-line py-14 lg:py-20">
        <div className="container-x">
          <h2 className="text-[2rem] sm:text-[2.6rem]">For business</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <BusinessDoor
              href="/wholesale"
              who="Cafés, hotels & offices"
              title="Roasted coffee in bulk"
              body="Wholesale prices from 5 kg a month, delivered across Uganda. Pay by invoice."
              cta="Apply for wholesale"
            />
            <BusinessDoor
              href="/green-coffee"
              who="Roasters & importers"
              title="Green coffee, lot by lot"
              body="Robusta and Arabica lots with full specs and farm data. Request samples online."
              cta="See this season’s lots"
              dark
            />
          </div>
        </div>
      </section>
    </>
  );
}

function BusinessDoor({ href, who, title, body, cta, dark }: { href: string; who: string; title: string; body: string; cta: string; dark?: boolean }) {
  return (
    <Link
      href={href}
      className={
        dark
          ? 'grain group flex flex-col justify-between gap-8 rounded-[3px] bg-forest p-6 text-paper sm:p-8'
          : 'group flex flex-col justify-between gap-8 rounded-[3px] bg-paper-2 p-6 sm:p-8'
      }
    >
      <div>
        <p className={dark ? 'eyebrow text-paper/55' : 'eyebrow text-ink-3'}>{who}</p>
        <h3 className="mt-3 text-[1.75rem] leading-tight sm:text-[2rem]">{title}</h3>
        <p className={dark ? 'mt-2 max-w-sm text-paper/75' : 'mt-2 max-w-sm text-ink-2'}>{body}</p>
      </div>
      <span className="flex items-center gap-2 font-medium">
        {cta} <IconArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
  );
}

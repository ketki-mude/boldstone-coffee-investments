import Link from 'next/link';
import { PROCESS_LABEL, SPECIES_LABEL, company, farms, traceRecords } from '@boldstone/shared';
import { BillingCalendar } from '@/components/billing-calendar';
import { IconArrowRight, IconLeaf, IconMountain, IconPin, IconScan } from '@/components/icons';
import { OriginMap } from '@/components/origin-map';
import { Photo } from '@/components/photo';
import { ProductBag } from '@/components/product-bag';
import { ProductCard } from '@/components/product-card';
import { TraceForm } from '@/components/trace-form';
import { TraceTag } from '@/components/trace-tag';
import { LinkButton, SectionHeader, StatusChip, TextLink } from '@/components/ui';
import { getLots, getProducts } from '@/lib/data';
import { altitude } from '@/lib/format';

export default async function HomePage() {
  const [products, lots] = await Promise.all([getProducts(), getLots()]);
  const featuredTrace = traceRecords[0];
  const estate = farms.find((f) => f.id === 'kyenjojo-estate');
  const openLots = lots.filter((l) => l.status === 'available' || l.status === 'pre-shipment');

  return (
    <>
      {/* ───────────── Hero ───────────── */}
      <section className="container-x grid gap-10 pb-16 pt-8 sm:pt-12 lg:grid-cols-12 lg:gap-12 lg:pb-24 lg:pt-16">
        <div className="flex flex-col justify-center lg:col-span-6 lg:pr-4">
          <p className="eyebrow flex items-center gap-2 text-ink-3">
            <IconPin size={14} /> Fort Portal · Western Uganda
          </p>
          <h1 className="mt-5 text-[2.9rem] leading-[0.98] sm:text-[4rem] lg:text-[4.9rem] xl:text-[5.4rem]">
            Coffee you can trace back to <em className="italic text-leaf" style={{ fontVariationSettings: "'SOFT' 100, 'WONK' 1" }}>the&nbsp;tree.</em>
          </h1>
          <p className="mt-6 max-w-[34rem] text-[1.0625rem] leading-relaxed text-ink-2 sm:text-lg">
            We farm and source coffee in Kyenjojo, Kabarole and the Rwenzori foothills, roast it in Fort Portal and
            deliver it across Uganda. Every bag carries a code that shows exactly where it came from.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/shop" size="lg" arrow>
              Shop coffee
            </LinkButton>
            <LinkButton href="/green-coffee" size="lg" variant="secondary">
              Green coffee for roasters
            </LinkButton>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-6">
            {[
              { k: '300+', v: 'partner farmers' },
              { k: '100%', v: 'plots GPS-mapped on our estate' },
              { k: '2,300 m', v: 'highest farms, Rwenzori foothills' },
            ].map((s) => (
              <div key={s.v}>
                <dt className="font-display text-[1.35rem] leading-none sm:text-2xl">{s.k}</dt>
                <dd className="mt-2 text-[0.8125rem] leading-snug text-ink-3">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative lg:col-span-6">
          <Photo
            subject="picking"
            priority
            className="aspect-[4/5] w-full rounded-[3px] sm:aspect-[5/5] lg:aspect-[4/5]"
            sizes="(min-width: 1024px) 45vw, 100vw"
          />
          <TraceTag record={featuredTrace} className="absolute -bottom-8 left-4 rotate-[-2.5deg] sm:left-8 lg:-left-10 lg:bottom-12" />
        </div>
      </section>

      {/* ───────────── Two ways in ───────────── */}
      <section className="container-x pb-20 pt-6 lg:pb-28">
        <div className="grid gap-4 md:grid-cols-2">
          <Link href="/shop" className="group relative flex min-h-[23rem] flex-col justify-between overflow-hidden rounded-[3px] bg-paper-2 p-6 sm:p-8">
            <div className="relative z-10 max-w-sm">
              <p className="eyebrow text-ink-3">For coffee drinkers</p>
              <h2 className="mt-3 text-[2rem] sm:text-[2.4rem]">Roasted beans &amp; ground coffee</h2>
              <p className="mt-3 text-ink-2">
                Four coffees, roasted in small batches. Buy a bag, or subscribe and we’ll deliver at the start of every month.
              </p>
            </div>
            <div className="relative z-10 mt-6 flex items-center gap-2 font-medium">
              Shop coffee <IconArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </div>
            <div className="pointer-events-none relative -mb-12 mt-6 flex items-end justify-center sm:absolute sm:-bottom-6 sm:right-6 sm:mb-0 sm:mt-0 sm:justify-end">
              {products.slice(0, 3).map((p, i) => (
                <ProductBag
                  key={p.slug}
                  product={p}
                  idSuffix="-door"
                  shadow={false}
                  className={`w-24 transition-transform duration-500 sm:w-28 ${
                    i === 0 ? 'translate-x-6 rotate-[-6deg] group-hover:rotate-[-9deg]' : i === 1 ? 'z-10 -translate-y-3' : '-translate-x-6 rotate-[6deg] group-hover:rotate-[9deg]'
                  }`}
                />
              ))}
            </div>
          </Link>

          <Link
            href="/green-coffee"
            className="grain group relative flex min-h-[23rem] flex-col justify-between overflow-hidden rounded-[3px] bg-forest p-6 text-paper sm:p-8"
          >
            <div className="relative z-10 max-w-sm">
              <p className="eyebrow text-paper/55">For roasters &amp; importers</p>
              <h2 className="mt-3 text-[2rem] sm:text-[2.4rem]">Green coffee, lot by lot</h2>
              <p className="mt-3 text-paper/75">
                Robusta and Arabica lots with full specs, cupping scores and farm GPS data. Request samples online.
              </p>
            </div>
            <div className="relative z-10 mt-8 space-y-0 divide-y divide-paper/10 border-y border-paper/10 font-mono text-[0.75rem]">
              {openLots.slice(0, 3).map((l) => (
                <div key={l.code} className="flex items-center justify-between gap-4 py-2.5">
                  <span className="truncate text-paper/80">{l.code}</span>
                  <span className="hidden text-paper/55 sm:inline">
                    {SPECIES_LABEL[l.species]} · {PROCESS_LABEL[l.process]}
                  </span>
                  <span className="tabular text-sun">{l.cupScore.toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="relative z-10 mt-6 flex items-center gap-2 font-medium">
              See this season’s lots <IconArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        </div>
      </section>

      {/* ───────────── Coffees ───────────── */}
      <section className="border-t border-line py-20 lg:py-28">
        <div className="container-x">
          <SectionHeader
            index="01"
            eyebrow="Roasted in Fort Portal"
            title="This season’s coffees"
            intro="From our own shade-grown Robusta estate to high-mountain Arabica dried in the cherry. Whole bean or ground for the way you brew."
            action={<TextLink href="/shop">All coffee</TextLink>}
          />
        </div>
        <div className="container-x mt-12">
          <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {products.map((p, i) => (
              <ProductCard key={p.slug} product={p} priority={i < 2} className="w-[78%] shrink-0 snap-start sm:w-auto" />
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Traceability ───────────── */}
      <section className="grain bg-forest py-20 text-paper lg:py-28">
        <div className="container-x grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <p className="eyebrow flex items-center gap-3 text-paper/55">
              <span className="text-paper">02</span>
              <span className="h-px w-8 bg-paper/25" />
              Every bag has a code
            </p>
            <h2 className="mt-4 text-[2.2rem] leading-[1.04] sm:text-[3rem]">Scan the bag. Meet the farm.</h2>
            <p className="mt-5 max-w-md text-[1.0625rem] leading-relaxed text-paper/75">
              Each bag is printed with a code from the roast batch it came from. Scan the QR or type the code to see the
              rows it was picked from, how long it dried and when it was roasted.
            </p>

            <ol className="mt-10 space-y-0 border-l border-paper/15">
              {featuredTrace.events.map((e) => (
                <li key={e.stage} className="relative pb-5 pl-6 last:pb-0">
                  <span className="absolute -left-[4.5px] top-[0.45rem] size-2 rounded-full bg-sun" />
                  <p className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-paper/50">
                    {e.date.slice(8)}.{e.date.slice(5, 7)} · {e.stage}
                  </p>
                  <p className="mt-0.5 text-paper/90">{e.title}</p>
                </li>
              ))}
            </ol>

            <div className="mt-10">
              <TraceForm tone="dark" />
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-[3px] border border-paper/10 bg-forest-2/60">
              <OriginMap tone="dark" className="w-full" />
              <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-paper/10 px-4 py-3 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-paper/60">
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-sun" /> Boldstone estate & mill
                </span>
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full border border-paper/70" /> Partner growers
                </span>
                <span className="flex items-center gap-2">
                  <IconMountain size={13} /> Rwenzori
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── Subscriptions ───────────── */}
      <section className="py-20 lg:py-28">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeader
              index="03"
              eyebrow="Subscriptions"
              title={
                <>
                  Never run out.
                  <br />
                  <span className="text-ink-3">Never think about it.</span>
                </>
              }
            />
            <ol className="mt-10 divide-y divide-line border-y border-line">
              {[
                { t: 'Choose your coffee, grind and bag size', d: 'Or let us pick — a different coffee each month.' },
                { t: 'We charge 2 days before the month ends', d: 'With a reminder 3 days earlier, so you can skip or change.' },
                { t: 'Fresh coffee arrives at the start of the month', d: 'Roasted that week. 10% off every subscription bag.' },
              ].map((s, i) => (
                <li key={s.t} className="grid grid-cols-[2.5rem_1fr] gap-2 py-5">
                  <span className="font-mono text-sm text-ink-3">0{i + 1}</span>
                  <div>
                    <p className="font-medium">{s.t}</p>
                    <p className="mt-1 text-ink-2">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <LinkButton href="/subscriptions" arrow>
                Start a subscription
              </LinkButton>
              <p className="text-sm text-ink-3">Skip, pause or cancel from your phone, any time.</p>
            </div>
          </div>
          <div className="grain rounded-[3px] bg-forest p-4 sm:p-8">
            <BillingCalendar />
          </div>
        </div>
      </section>

      {/* ───────────── Shade-grown ───────────── */}
      <section className="border-t border-line bg-paper-2/60 py-20 lg:py-28">
        <div className="container-x grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <Photo subject="shade" className="aspect-[4/5] w-full rounded-[3px]" sizes="(min-width: 1024px) 40vw, 100vw" />
          </div>
          <div className="flex flex-col justify-center lg:col-span-7">
            <SectionHeader
              index="04"
              eyebrow="How it’s grown"
              title="Planted under native trees, not cleared for them."
              intro={estate?.story}
            />
            <div className="mt-10 grid gap-8 sm:grid-cols-3">
              <div>
                <IconLeaf size={22} className="text-leaf" />
                <p className="mt-3 font-medium">Native shade</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{estate?.shadeTrees.slice(0, 2).join(' and ')} between the coffee rows.</p>
              </div>
              <div>
                <IconPin size={22} className="text-leaf" />
                <p className="mt-3 font-medium">Mapped plots</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">GPS boundaries for every plot — the data EU buyers now ask for.</p>
              </div>
              <div>
                <IconMountain size={22} className="text-leaf" />
                <p className="mt-3 font-medium">Value at source</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">Processing close to the farms, so more of the price stays with growers.</p>
              </div>
            </div>
            <div className="mt-10">
              <TextLink href="/origins">Meet the farms and growers</TextLink>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── Green coffee table ───────────── */}
      <section className="py-20 lg:py-28">
        <div className="container-x">
          <SectionHeader
            index="05"
            eyebrow={`Harvest ${lots[0]?.harvestSeason ?? '2026/27'}`}
            title="For roasters: this season’s lots"
            intro="Specs, cupping scores and availability, updated as lots are sampled and contracted."
            action={<LinkButton href="/green-coffee" variant="secondary" arrow>Open the lot list</LinkButton>}
          />
          <div className="mt-12 overflow-x-auto">
            <table className="w-full min-w-[40rem] border-t border-ink text-left">
              <thead>
                <tr className="eyebrow text-ink-3">
                  <th className="py-3 pr-4 font-medium">Lot</th>
                  <th className="py-3 pr-4 font-medium">Coffee</th>
                  <th className="hidden py-3 pr-4 font-medium md:table-cell">Altitude</th>
                  <th className="py-3 pr-4 text-right font-medium">Score</th>
                  <th className="py-3 pr-4 text-right font-medium">Bags</th>
                  <th className="py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line border-b border-line">
                {lots.slice(0, 5).map((l) => (
                  <tr key={l.code} className="group">
                    <td className="py-4 pr-4 font-mono text-[0.8125rem]">
                      <Link href={`/green-coffee/${l.code}`} className="group-hover:text-leaf">
                        {l.code}
                      </Link>
                    </td>
                    <td className="py-4 pr-4">
                      <Link href={`/green-coffee/${l.code}`} className="font-medium group-hover:underline">
                        {l.name}
                      </Link>
                      <p className="text-sm text-ink-3">
                        {SPECIES_LABEL[l.species]} · {PROCESS_LABEL[l.process]} · {l.grade}
                      </p>
                    </td>
                    <td className="hidden py-4 pr-4 text-ink-2 md:table-cell">{altitude(l.altitudeM)}</td>
                    <td className="tabular py-4 pr-4 text-right font-mono">{l.cupScore.toFixed(2)}</td>
                    <td className="tabular py-4 pr-4 text-right font-mono text-ink-2">
                      {l.bagsAvailable}
                      <span className="text-ink-3">/{l.bagsTotal}</span>
                    </td>
                    <td className="py-4">
                      <StatusChip status={l.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ───────────── Numbers + news ───────────── */}
      <section className="border-t border-line">
        <div className="container-x grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
          {company.numbers.map((n) => (
            <div key={n.label} className="bg-paper py-10 sm:px-6 lg:py-14">
              <p className="font-display text-[2.6rem] leading-none lg:text-[3.2rem]">{n.value}</p>
              <p className="mt-3 text-ink-2">{n.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-line py-14">
        <div className="container-x flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <span className="mt-1 inline-flex shrink-0 rounded-[2px] bg-cherry px-2 py-0.5 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-paper">
              News
            </span>
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.1em] text-ink-3">17 June 2026</p>
              <p className="mt-1 max-w-3xl font-display text-xl leading-snug sm:text-2xl">
                Boldstone announces a UGX 500 million (US$140,000) equity and debt plan to build coffee processing
                infrastructure and support smallholder farmers.
              </p>
            </div>
          </div>
          <TextLink href="/about#news" className="shrink-0">
            Read more
          </TextLink>
        </div>
      </section>

      {/* ───────────── Trace CTA (mobile helper) ───────────── */}
      <section className="border-t border-line bg-paper-2/60 py-10 md:hidden">
        <div className="container-x flex items-center gap-4">
          <IconScan size={28} className="shrink-0 text-leaf" />
          <div className="flex-1">
            <p className="font-medium">Have a Boldstone bag?</p>
            <p className="text-sm text-ink-2">Type the code on the back to see its journey.</p>
          </div>
          <Link href="/trace" className="font-medium text-leaf">
            Trace
          </Link>
        </div>
      </section>
    </>
  );
}

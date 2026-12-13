import type { Metadata } from 'next';
import Link from 'next/link';
import { FARM_TYPE_LABEL, SPECIES_LABEL, lots, products } from '@boldstone/shared';
import { IconCheck } from '@/components/icons';
import { OriginMap } from '@/components/origin-map';
import { Photo } from '@/components/photo';
import { SampleBadge, StatusChip } from '@/components/ui';
import { getFarms, getRegions } from '@/lib/data';
import { altitude, cn } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Origins — farms and growers',
  description:
    'Legacy Coffee Estate and the farmer co-operatives we buy from in Kyenjojo, Kyegegwa and Fort Portal, Western Uganda.',
};

const FARM_PHOTO: Record<string, string> = {
  'legacy-coffee-estate': 'drying',
};

export default async function OriginsPage() {
  const [regions, farms] = await Promise.all([getRegions(), getFarms()]);
  // Farms with a full profile get their own section; the rest are listed until their details arrive.
  const profiled = farms.filter((f) => f.story);
  const partners = farms.filter((f) => !f.story);

  return (
    <>
      <section className="grain bg-forest text-paper">
        <div className="container-x grid gap-10 pb-12 pt-12 lg:grid-cols-12 lg:pb-16 lg:pt-16">
          <div className="lg:col-span-4">
            <p className="eyebrow text-paper/55">Origins</p>
            <h1 className="mt-4 text-[2.8rem] leading-[0.98] sm:text-[3.8rem]">Between the mountains and the lakes.</h1>
            <p className="mt-6 text-lg leading-relaxed text-paper/75">
              All our coffee comes from a few hundred square kilometres around Fort Portal — from 1,150 m in Kamwenge to 2,300 m on
              the Rwenzori slopes.
            </p>
            <ul className="mt-8 divide-y divide-paper/10 border-y border-paper/10">
              {regions.map((r) => (
                <li key={r.id}>
                  <a href={`#${r.id}`} className="flex items-baseline justify-between gap-4 py-3 hover:text-sun">
                    <span>{r.name}</span>
                    <span className="font-mono text-xs text-paper/50">{altitude(r.altitudeM)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-[3px] border border-paper/10 bg-forest-2/60">
              <OriginMap tone="dark" className="w-full" />
            </div>
          </div>
        </div>
      </section>

      {/* Farms */}
      <section className="py-16 lg:py-24">
        <div className="container-x space-y-20 lg:space-y-28">
          {profiled.map((f, i) => {
            const region = regions.find((r) => r.id === f.regionId);
            const farmLots = lots.filter((l) => l.farmId === f.id);
            const farmProducts = products.filter((p) => p.farmId === f.id);
            return (
              <article key={f.id} id={f.id} className="grid scroll-mt-28 gap-10 lg:grid-cols-12 lg:gap-14">
                <div className={cn('lg:col-span-6', i % 2 === 1 && 'lg:order-2')}>
                  <Photo subject={FARM_PHOTO[f.id] ?? 'cherries'} className="aspect-[4/3] rounded-[3px]" sizes="(min-width:1024px) 45vw, 100vw" />
                </div>
                <div className="flex flex-col justify-center lg:col-span-6">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="eyebrow text-ink-3">
                      {FARM_TYPE_LABEL[f.type]} · {region?.name}
                    </p>
                    <SampleBadge show={f.isSample} />
                  </div>
                  <h2 className="mt-3 text-[2.2rem] leading-[1.05] sm:text-[2.8rem]">{f.name}</h2>
                  <p className="mt-4 text-[1.0625rem] leading-relaxed text-ink-2">{f.story}</p>
                  <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid-cols-4">
                    {f.altitudeM && (
                      <div>
                        <dt className="eyebrow text-ink-3">Altitude</dt>
                        <dd className="mt-1">{altitude(f.altitudeM)}</dd>
                      </div>
                    )}
                    {f.acres && (
                      <div>
                        <dt className="eyebrow text-ink-3">Area</dt>
                        <dd className="mt-1">{f.acres} acres</dd>
                      </div>
                    )}
                    <div>
                      <dt className="eyebrow text-ink-3">Grown by</dt>
                      <dd className="mt-1">
                        {f.grownBy ?? (f.producers && f.producers > 1 ? `${f.producers}+ growers` : 'Estate team')}
                      </dd>
                    </div>
                    <div>
                      <dt className="eyebrow text-ink-3">Grows</dt>
                      <dd className="mt-1">{f.species.map((s) => SPECIES_LABEL[s]).join(', ')}</dd>
                    </div>
                  </dl>
                  <ul className="mt-6 space-y-2">
                    {f.practices.map((p) => (
                      <li key={p} className="flex items-center gap-2.5 text-[0.9375rem] text-ink-2">
                        <IconCheck size={16} className="shrink-0 text-leaf" /> {p}
                      </li>
                    ))}
                  </ul>
                  {f.shadeTrees.length > 0 && <p className="mt-4 text-sm text-ink-3">Shade trees: {f.shadeTrees.join(', ')}</p>}
                  {(farmLots.length > 0 || farmProducts.length > 0) && (
                    <div className="mt-8 flex flex-wrap gap-2">
                      {farmProducts.map((p) => (
                        <Link key={p.slug} href={`/shop/${p.slug}`} className="inline-flex h-9 items-center rounded-full border border-line-2 px-4 text-sm hover:border-ink">
                          Roasted: {p.name}
                        </Link>
                      ))}
                      {farmLots.map((l) => (
                        <Link key={l.code} href={`/green-coffee/${l.code}`} className="inline-flex h-9 items-center gap-2 rounded-full border border-line-2 pl-4 pr-1.5 text-sm hover:border-ink">
                          <span className="font-mono text-xs">{l.code}</span>
                          <StatusChip status={l.status} className="scale-90" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}

          {partners.length > 0 && (
            <div>
              <p className="eyebrow text-ink-3">Co-operatives and partner farms</p>
              <h2 className="mt-3 text-[2.2rem] leading-[1.05] sm:text-[2.8rem]">Who else we buy from</h2>
              <ul className="mt-8 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
                {partners.map((f) => {
                  const region = regions.find((r) => r.id === f.regionId);
                  return (
                    <li key={f.id} id={f.id} className="scroll-mt-28 bg-paper p-6">
                      <p className="eyebrow text-ink-3">
                        {FARM_TYPE_LABEL[f.type]} · {region?.name}
                      </p>
                      <p className="mt-2 font-display text-xl leading-snug">{f.name}</p>
                      <p className="mt-2 text-sm text-ink-3">{f.summary}</p>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Regions */}
      <section className="border-t border-line bg-paper-2/50 py-20">
        <div className="container-x">
          <p className="eyebrow text-ink-3">Growing regions</p>
          <h2 className="mt-3 text-[2.2rem] sm:text-[2.8rem]">Five districts, one watershed</h2>
          <div className="mt-10 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
            {regions.map((r) => (
              <div key={r.id} id={r.id} className="scroll-mt-28 bg-paper p-6">
                <p className="font-display text-xl">{r.name}</p>
                <p className="mt-1 font-mono text-xs uppercase tracking-[0.08em] text-ink-3">
                  {r.district} · {altitude(r.altitudeM)}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-ink-2">{r.summary}</p>
                <p className="mt-4 text-sm text-ink-3">{r.species.map((s) => SPECIES_LABEL[s]).join(' & ')}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data */}
      <section className="py-20">
        <div className="container-x grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow text-ink-3">Data first</p>
            <h2 className="mt-3 text-[2.2rem] leading-[1.05] sm:text-[2.8rem]">What we record for every lot</h2>
            <p className="mt-4 max-w-lg text-ink-2">
              The same records that let you trace a bag also give roasters and importers what they need for EU deforestation (EUDR)
              due diligence.
            </p>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-2">
            {[
              ['Plot boundaries', 'GPS polygons for every farm plot'],
              ['Land-use check', 'No deforestation after 31 Dec 2020'],
              ['Harvest & drying', 'Dates, method and moisture'],
              ['Milling & grading', 'Screen size, defects, density'],
              ['Cupping', 'Scores and notes for each lot'],
              ['Roasting', 'Batch, date and roast profile'],
            ].map(([t, d]) => (
              <li key={t} className="bg-paper p-5">
                <p className="font-medium">{t}</p>
                <p className="mt-1 text-sm text-ink-2">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

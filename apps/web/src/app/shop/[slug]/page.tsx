import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  BREW_LABEL,
  FARM_TYPE_LABEL,
  PROCESS_LABEL,
  SPECIES_LABEL,
  farms,
  lots,
  regions,
  traceRecords,
  type Grind,
} from '@boldstone/shared';
import { IconArrowRight, IconScan } from '@/components/icons';
import { Photo } from '@/components/photo';
import { ProductBag } from '@/components/product-bag';
import { ProductCard } from '@/components/product-card';
import { PurchasePanel } from '@/components/purchase-panel';
import { RoastMeter, SampleBadge, ScaleBar, Spec, StatusChip, TextLink } from '@/components/ui';
import { BREW_GUIDES } from '@/lib/brew';
import { getProduct, getProducts, sampleProductSlugs } from '@/lib/data';
import { altitude, joinNatural, regionLabel } from '@/lib/format';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ grind?: string; purchase?: string }> };

export function generateStaticParams() {
  return sampleProductSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return {};
  return {
    title: `${product.name} — ${product.tastingNotes.join(', ')}`,
    description: `${product.tagline}. ${product.description}`,
  };
}

const ORIGIN_PHOTO: Record<string, string> = {
  kyenjojo: 'drying',
  rwenzori: 'landscape',
  kabarole: 'landscape-2',
  kamwenge: 'shade',
  kyegegwa: 'cherries',
};

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ slug }, { grind, purchase }] = await Promise.all([params, searchParams]);
  const product = await getProduct(slug);
  if (!product) notFound();

  const all = await getProducts();
  const region = regions.find((r) => r.id === product.regionId);
  const farm = farms.find((f) => f.id === product.farmId);
  const lot = lots.find((l) => l.code === product.lotCode);
  const trace = traceRecords.find((t) => t.code === product.sampleTraceCode);
  const others = all.filter((p) => p.slug !== product.slug).slice(0, 3);
  const species = product.composition
    ? product.composition.map((c) => `${c.percent}% ${SPECIES_LABEL[c.species]}`).join(', ')
    : product.species.map((s) => SPECIES_LABEL[s]).join(', ');

  return (
    <>
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="container-x pt-6">
        <ol className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-ink-3">
          <li>
            <Link href="/shop" className="hover:text-ink">
              Shop
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-ink">{product.name}</li>
        </ol>
      </nav>

      <section className="container-x grid gap-10 pb-20 pt-6 lg:grid-cols-12 lg:gap-14 lg:pt-8">
        {/* Gallery */}
        <div className="lg:col-span-7">
          <div className="grid gap-3 lg:sticky lg:top-24">
            <div className="relative flex aspect-[5/5] items-end justify-center overflow-hidden rounded-[3px] bg-paper-2 sm:aspect-[6/5]">
              <div
                className="absolute inset-0"
                style={{ background: `radial-gradient(55% 60% at 50% 95%, ${product.label.base}26, transparent 70%)` }}
              />
              <ProductBag product={product} className="relative w-[52%] max-w-[22rem] translate-y-[4%]" idSuffix="-hero" />
              <SampleBadge show={product.isSample} className="absolute right-4 top-4 bg-paper/70" />
              <div className="absolute left-4 top-4 flex flex-col gap-1.5">
                {product.badges.map((b) => (
                  <span key={b} className="w-fit rounded-[2px] bg-paper/90 px-2 py-0.5 font-mono text-[0.625rem] uppercase tracking-[0.1em]">
                    {b}
                  </span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Photo subject={ORIGIN_PHOTO[product.regionId] ?? 'cherries'} className="aspect-[4/3] rounded-[3px]" sizes="(min-width:1024px) 28vw, 50vw" />
              <Photo subject={product.roastLevel === 'light' ? 'cup' : 'roasted-beans'} className="aspect-[4/3] rounded-[3px]" sizes="(min-width:1024px) 28vw, 50vw" />
            </div>
          </div>
        </div>

        {/* Details + purchase */}
        <div className="lg:col-span-5">
          <p className="eyebrow text-ink-3">
            {region?.name}, Uganda · {PROCESS_LABEL[product.process]}
          </p>
          <h1 className="mt-3 text-[2.6rem] leading-[1] sm:text-[3.4rem]">{product.name}</h1>
          <p className="mt-3 font-display text-xl text-ink-2" style={{ fontVariationSettings: "'SOFT' 100" }}>
            <em>{product.tastingNotes.join(' · ')}</em>
          </p>
          <p className="mt-5 leading-relaxed text-ink-2">{product.description}</p>

          <div className="mt-6">
            <RoastMeter level={product.roastLevel} />
          </div>

          <div className="mt-8 border-t border-line pt-8">
            <PurchasePanel
              product={product}
              initialGrind={grind as Grind | undefined}
              initialPurchase={purchase === 'subscription' ? 'subscription' : 'one-time'}
            />
          </div>
        </div>
      </section>

      {/* In the cup + origin */}
      <section className="border-t border-line bg-paper-2/50 py-20">
        <div className="container-x grid gap-14 lg:grid-cols-3 lg:gap-10">
          <div>
            <p className="eyebrow text-ink-3">In the cup</p>
            <h2 className="mt-3 text-[1.9rem]">What to expect</h2>
            <div className="mt-6 space-y-3">
              <ScaleBar label="Acidity" value={product.profile.acidity} />
              <ScaleBar label="Body" value={product.profile.body} />
              <ScaleBar label="Sweetness" value={product.profile.sweetness} />
              <ScaleBar label="Intensity" value={product.profile.intensity} />
            </div>
            <p className="mt-6 text-sm text-ink-2">
              Best for {joinNatural(product.bestFor.map((b) => BREW_LABEL[b].toLowerCase()))}.
            </p>
          </div>

          <div>
            <p className="eyebrow text-ink-3">The coffee</p>
            <h2 className="mt-3 text-[1.9rem]">Where it’s from</h2>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5">
              <Spec label="Region" value={regionLabel(region, ', ')} />
              <Spec label="Altitude" value={altitude(product.altitudeM)} />
              <Spec label="Species" value={species} />
              <Spec label="Varieties" value={product.varieties.join(', ')} />
              <Spec label="Process" value={PROCESS_LABEL[product.process]} />
              <Spec label="Grown by" value={farm ? `${farm.name}` : 'Partner growers'} />
            </dl>
          </div>

          <div>
            <p className="eyebrow text-ink-3">The farm</p>
            <h2 className="mt-3 text-[1.9rem]">{farm?.name ?? region?.name}</h2>
            <p className="mt-6 leading-relaxed text-ink-2">{farm?.summary ?? region?.summary}</p>
            {farm && (
              <p className="mt-3 text-sm text-ink-3">
                {FARM_TYPE_LABEL[farm.type]} · {farm.acres} acres · {farm.producers > 1 ? `${farm.producers} growers` : 'single estate'}
              </p>
            )}
            <div className="mt-6 flex flex-col gap-3">
              <TextLink href={`/origins#${farm?.id ?? region?.id}`}>Visit the origin</TextLink>
              {lot && (
                <Link
                  href={`/green-coffee/${lot.code}`}
                  className="group flex items-center justify-between gap-3 rounded-[3px] border border-line-2 px-4 py-3 text-sm hover:border-ink"
                >
                  <span>
                    <span className="block font-mono text-xs">{lot.code}</span>
                    <span className="text-ink-3">Roaster? Buy this lot green</span>
                  </span>
                  <StatusChip status={lot.status} />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Brew guide */}
      <section className="py-20">
        <div className="container-x">
          <p className="eyebrow text-ink-3">Brew guide</p>
          <h2 className="mt-3 text-[2rem] sm:text-[2.4rem]">How we brew {product.name}</h2>
          <div className="mt-10 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line md:grid-cols-3">
            {product.bestFor.slice(0, 3).map((m) => {
              const g = BREW_GUIDES[m];
              return (
                <div key={m} className="bg-paper p-6">
                  <p className="font-display text-2xl">{g.title}</p>
                  <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-line py-3 font-mono text-[0.6875rem] uppercase tracking-[0.06em]">
                    <div>
                      <dt className="text-ink-3">Ratio</dt>
                      <dd className="mt-1 normal-case tracking-normal text-ink">{g.ratio}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-3">Water</dt>
                      <dd className="mt-1 normal-case tracking-normal text-ink">{g.water}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-3">Time</dt>
                      <dd className="mt-1 normal-case tracking-normal text-ink">{g.time}</dd>
                    </div>
                  </dl>
                  <ol className="mt-4 space-y-2 text-[0.9375rem] text-ink-2">
                    {g.steps.map((s, i) => (
                      <li key={i} className="grid grid-cols-[1.25rem_1fr]">
                        <span className="font-mono text-xs leading-6 text-ink-3">{i + 1}</span>
                        {s}
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trace teaser */}
      {trace && (
        <section className="container-x pb-20">
          <Link
            href={`/trace/${trace.code}`}
            className="grain group flex flex-col gap-6 overflow-hidden rounded-[3px] bg-forest p-6 text-paper sm:flex-row sm:items-center sm:justify-between sm:p-8"
          >
            <div className="flex items-start gap-4">
              <IconScan size={30} className="shrink-0 text-sun" />
              <div>
                <p className="font-display text-2xl">Every bag of {product.name} has a code.</p>
                <p className="mt-1 text-paper/70">
                  See a real journey: picked {trace.events[0].date.split('-').reverse().slice(0, 2).join('.')}, roasted{' '}
                  {trace.roastedOn.split('-').reverse().slice(0, 2).join('.')} — batch {trace.roastBatch}.
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 font-medium">
              Trace bag {trace.code} <IconArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        </section>
      )}

      {/* More */}
      <section className="border-t border-line py-20">
        <div className="container-x">
          <h2 className="text-[2rem]">You might also like</h2>
          <div className="mt-10 grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  BREW_LABEL,
  PROCESS_LABEL,
  SPECIES_LABEL,
  farms,
  lots,
  regions,
  traceRecords,
  type Grind,
} from '@boldstone/shared';
import { IconPlus } from '@/components/icons';
import { Photo } from '@/components/photo';
import { ProductBag } from '@/components/product-bag';
import { ProductCard } from '@/components/product-card';
import { PurchasePanel } from '@/components/purchase-panel';
import { RoastMeter, SampleBadge, ScaleBar, Spec, TextLink } from '@/components/ui';
import { BREW_GUIDES } from '@/lib/brew';
import { getProduct, getProducts, sampleProductSlugs } from '@/lib/data';
import { altitude, joinNatural, tasteLine } from '@/lib/format';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ grind?: string; purchase?: string }> };

export function generateStaticParams() {
  return sampleProductSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return {};
  return {
    title: `${product.name} — ${tasteLine(product)}`,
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
      <nav aria-label="Breadcrumb" className="container-x pt-5">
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

      <section className="container-x grid gap-8 pb-16 pt-5 lg:grid-cols-12 lg:gap-14 lg:pb-20 lg:pt-8">
        {/* Gallery */}
        <div className="lg:col-span-7">
          <div className="grid gap-3 lg:sticky lg:top-24">
            <div className="relative flex aspect-[4/3] items-end justify-center overflow-hidden rounded-[3px] bg-paper-2 sm:aspect-[6/5]">
              <div
                className="absolute inset-0"
                style={{ background: `radial-gradient(55% 60% at 50% 95%, ${product.label.base}26, transparent 70%)` }}
              />
              <ProductBag product={product} className="relative w-[44%] max-w-[22rem] translate-y-[4%] sm:w-[52%]" idSuffix="-hero" />
              <SampleBadge show={product.isSample} className="absolute right-4 top-4 bg-paper/70" />
              <div className="absolute left-4 top-4 flex flex-col gap-1.5">
                {product.badges.map((b) => (
                  <span key={b} className="w-fit rounded-[2px] bg-paper/90 px-2 py-0.5 font-mono text-[0.625rem] uppercase tracking-[0.1em]">
                    {b}
                  </span>
                ))}
              </div>
            </div>
            <div className="hidden grid-cols-2 gap-3 lg:grid">
              <Photo subject={ORIGIN_PHOTO[product.regionId] ?? 'cherries'} className="aspect-[4/3] rounded-[3px]" sizes="28vw" />
              <Photo subject={product.roastLevel === 'light' ? 'cup' : 'roasted-beans'} className="aspect-[4/3] rounded-[3px]" sizes="28vw" />
            </div>
          </div>
        </div>

        {/* Details + purchase */}
        <div className="lg:col-span-5">
          <p className="eyebrow text-ink-3">{region?.name}, Uganda</p>
          <h1 className="mt-2 text-[2.4rem] leading-[1] sm:text-[3.2rem]">{product.name}</h1>
          <p className="mt-2 font-display text-xl text-ink-2" style={{ fontVariationSettings: "'SOFT' 100" }}>
            <em>{tasteLine(product, ' · ')}</em>
          </p>
          {product.tastingNotes.length > 0 && <p className="mt-4 leading-relaxed text-ink-2">{product.tagline}.</p>}
          <RoastMeter level={product.roastLevel} className="mt-4" />

          <div className="mt-7 border-t border-line pt-7">
            <PurchasePanel
              product={product}
              initialGrind={grind as Grind | undefined}
              initialPurchase={purchase === 'subscription' ? 'subscription' : 'one-time'}
            />
          </div>

          {/* Everything else is one tap away, not in the way */}
          <div className="mt-8 border-t border-line">
            <Disclosure title="Taste">
              <p className="mb-4 leading-relaxed text-ink-2">{product.description}</p>
              <div className="space-y-3">
                <ScaleBar label="Acidity" value={product.profile.acidity} />
                <ScaleBar label="Body" value={product.profile.body} />
                <ScaleBar label="Sweetness" value={product.profile.sweetness} />
                <ScaleBar label="Intensity" value={product.profile.intensity} />
              </div>
              <p className="mt-4 text-sm text-ink-2">Best for {joinNatural(product.bestFor.map((b) => BREW_LABEL[b].toLowerCase()))}.</p>
            </Disclosure>

            <Disclosure title="Where it’s from">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                <Spec label="Region" value={region ? `${region.name}, Western Uganda` : 'Western Uganda'} />
                {product.altitudeM && <Spec label="Altitude" value={altitude(product.altitudeM)} />}
                <Spec label="Coffee" value={species} />
                <Spec label="Process" value={PROCESS_LABEL[product.process]} />
                <Spec label="Grown by" value={farm?.grownBy ?? farm?.name ?? 'Partner growers'} />
                {farm?.acres && <Spec label="Farm" value={`${farm.name} · ${farm.acres} acres`} />}
              </dl>
              {(farm?.summary ?? region?.summary) && <p className="mt-4 leading-relaxed text-ink-2">{farm?.summary ?? region?.summary}</p>}
              <div className="mt-4 flex flex-col items-start gap-2.5">
                <TextLink href={`/origins#${farm?.id ?? region?.id}`}>Visit the farm</TextLink>
                {trace && <TextLink href={`/trace/${trace.code}`}>Trace a real bag ({trace.code})</TextLink>}
                {lot && (
                  <Link href={`/green-coffee/${lot.code}`} className="text-sm text-ink-3 underline underline-offset-2 hover:text-ink">
                    Roaster? Buy this lot green ({lot.code})
                  </Link>
                )}
              </div>
            </Disclosure>

            <Disclosure title="How to brew">
              <div className="space-y-6">
                {product.bestFor.slice(0, 3).map((m) => {
                  const g = BREW_GUIDES[m];
                  return (
                    <div key={m}>
                      <p className="font-medium">{g.title}</p>
                      <p className="mt-0.5 font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-ink-3">
                        {g.ratio} · {g.water} · {g.time}
                      </p>
                      <ol className="mt-2 space-y-1 text-[0.9375rem] text-ink-2">
                        {g.steps.map((step, i) => (
                          <li key={i} className="grid grid-cols-[1.25rem_1fr]">
                            <span className="font-mono text-xs leading-6 text-ink-3">{i + 1}</span>
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  );
                })}
              </div>
            </Disclosure>
          </div>
        </div>
      </section>

      {/* More */}
      <section className="border-t border-line py-14 lg:py-20">
        <div className="container-x">
          <h2 className="text-[1.75rem] sm:text-[2rem]">You might also like</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3 lg:gap-x-6">
            {others.map((p, i) => (
              <ProductCard key={p.slug} product={p} className={i === 2 ? 'hidden lg:block' : undefined} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function Disclosure({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group border-b border-line">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[1.0625rem] font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <IconPlus size={18} className="shrink-0 text-ink-3 transition-transform duration-300 group-open:rotate-45" />
      </summary>
      <div className="pb-6">{children}</div>
    </details>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { farms, lots, products, regions, type TraceEvent } from '@boldstone/shared';
import { IconArrowRight, IconDrop, IconLeaf, IconMountain, IconPin, IconScan } from '@/components/icons';
import { OriginMap } from '@/components/origin-map';
import { Photo } from '@/components/photo';
import { ProductBag } from '@/components/product-bag';
import { TraceForm } from '@/components/trace-form';
import { LinkButton, SampleBadge, StatusChip } from '@/components/ui';
import { getTrace, sampleTraceCodes } from '@/lib/data';
import { altitude, isoDate, weight } from '@/lib/format';

type Props = { params: Promise<{ code: string }> };

export function generateStaticParams() {
  return sampleTraceCodes().map((code) => ({ code }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  return { title: `Bag ${decodeURIComponent(code).toUpperCase()}`, robots: { index: false } };
}

const STAGE_PHOTO: Record<TraceEvent['stage'], string> = {
  harvest: 'cherries',
  processing: 'drying',
  drying: 'drying',
  milling: 'green-beans',
  roasting: 'roasting',
  packing: 'roasted-beans',
};

function StageIcon({ stage }: { stage: TraceEvent['stage'] }) {
  if (stage === 'harvest') return <IconLeaf size={18} />;
  if (stage === 'drying' || stage === 'processing') return <IconDrop size={18} />;
  if (stage === 'roasting') return <IconMountain size={18} />;
  return <IconPin size={18} />;
}

function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

export default async function TraceResultPage({ params }: Props) {
  const { code } = await params;
  const record = await getTrace(decodeURIComponent(code));

  if (!record) {
    return (
      <section className="container-x max-w-2xl pb-24 pt-16">
        <IconScan size={34} className="text-ink-3" />
        <h1 className="mt-6 text-[2.6rem] leading-none">We couldn’t find that code</h1>
        <p className="mt-4 text-lg text-ink-2">
          Check the code printed under the QR on the back of your bag — it looks like <span className="font-mono">BSK-2611-0142</span>.
        </p>
        <TraceForm className="mt-8" autoFocus />
      </section>
    );
  }

  const product = products.find((p) => p.slug === record.productSlug);
  const farm = farms.find((f) => f.id === record.farmId);
  const region = regions.find((r) => r.id === farm?.regionId);
  const lot = lots.find((l) => l.code === record.lotCode);
  const harvest = record.events[0];
  const fromTreeToRoast = daysBetween(harvest.date, record.roastedOn);

  return (
    <>
      <section className="grain bg-forest text-paper">
        <div className="container-x grid items-end gap-10 pb-14 pt-10 lg:grid-cols-12 lg:pt-16">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-mono text-sm tracking-[0.06em] text-sun">Bag {record.code}</p>
              <SampleBadge show={record.isSample} className="border-paper/40 text-paper/60" />
            </div>
            <h1 className="mt-4 text-[2.6rem] leading-[1] sm:text-[3.8rem]">
              This coffee left the tree <span className="text-paper/55">{fromTreeToRoast} days before it was roasted.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-paper/75">
              {product?.name}, {weight(record.weightGrams)} · roast batch {record.roastBatch} · best before {isoDate(record.bestBefore)}
            </p>
          </div>
          {product && (
            <div className="hidden justify-end lg:col-span-4 lg:flex">
              <ProductBag product={product} weightGrams={record.weightGrams} className="w-48" idSuffix="-trace" />
            </div>
          )}
        </div>
      </section>

      <section className="container-x grid gap-14 py-16 lg:grid-cols-12 lg:py-20">
        <ol className="relative lg:col-span-7">
          {record.events.map((e, i) => (
            <li key={e.stage + e.date} className="relative grid grid-cols-[3rem_1fr] gap-4 pb-12 last:pb-0">
              {i < record.events.length - 1 && <span className="absolute left-[1.45rem] top-12 h-[calc(100%-3rem)] w-px bg-line-2" aria-hidden="true" />}
              <span className="grid size-12 place-items-center rounded-full border border-line-2 bg-paper text-leaf">
                <StageIcon stage={e.stage} />
              </span>
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.1em] text-ink-3">
                  {isoDate(e.date)} · {e.stage}
                </p>
                <h2 className="mt-1.5 text-[1.6rem] leading-tight">{e.title}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-2">
                  <IconPin size={14} /> {e.place}
                </p>
                <p className="mt-3 max-w-lg leading-relaxed text-ink-2">{e.detail}</p>
                {(e.stage === 'harvest' || e.stage === 'roasting') && (
                  <Photo subject={STAGE_PHOTO[e.stage]} className="mt-5 aspect-[16/9] max-w-lg rounded-[3px]" sizes="(min-width:1024px) 32rem, 100vw" />
                )}
              </div>
            </li>
          ))}
        </ol>

        <aside className="space-y-6 lg:col-span-5">
          <div className="overflow-hidden rounded-[3px] border border-line bg-paper-2/60">
            <OriginMap highlight={record.farmId} className="w-full" />
          </div>
          {farm && (
            <div className="rounded-[3px] border border-line p-6">
              <p className="eyebrow text-ink-3">Grown by</p>
              <p className="mt-2 font-display text-2xl">{farm.name}</p>
              <p className="mt-2 text-ink-2">{farm.summary}</p>
              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm">
                <div>
                  <dt className="eyebrow text-ink-3">Region</dt>
                  <dd className="mt-1">{region?.name}</dd>
                </div>
                {farm.altitudeM ? (
                  <div>
                    <dt className="eyebrow text-ink-3">Altitude</dt>
                    <dd className="mt-1">{altitude(farm.altitudeM)}</dd>
                  </div>
                ) : (
                  farm.acres && (
                    <div>
                      <dt className="eyebrow text-ink-3">Farm size</dt>
                      <dd className="mt-1">{farm.acres} acres</dd>
                    </div>
                  )
                )}
                {farm.grownBy && (
                  <div className="col-span-2">
                    <dt className="eyebrow text-ink-3">Farmers</dt>
                    <dd className="mt-1">{farm.grownBy}</dd>
                  </div>
                )}
                {farm.shadeTrees.length > 0 && (
                  <div className="col-span-2">
                    <dt className="eyebrow text-ink-3">Shade trees</dt>
                    <dd className="mt-1">{farm.shadeTrees.join(', ')}</dd>
                  </div>
                )}
              </dl>
              <Link href={`/origins#${farm.id}`} className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-leaf">
                More about the farm <IconArrowRight size={15} />
              </Link>
            </div>
          )}
          {lot && (
            <Link href={`/green-coffee/${lot.code}`} className="flex items-center justify-between gap-4 rounded-[3px] border border-line p-5 hover:border-ink">
              <span>
                <span className="eyebrow block text-ink-3">Green lot</span>
                <span className="mt-1 block font-mono text-sm">{lot.code}</span>
              </span>
              <StatusChip status={lot.status} />
            </Link>
          )}
          {product && (
            <LinkButton href={`/shop/${product.slug}`} size="lg" className="w-full" arrow>
              Order {product.name} again
            </LinkButton>
          )}
        </aside>
      </section>
    </>
  );
}

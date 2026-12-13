import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  FARM_TYPE_LABEL,
  PROCESS_LABEL,
  SPECIES_LABEL,
  farms,
  formatMoney,
  products,
  regions,
} from '@boldstone/shared';
import { CuppingRadar } from '@/components/cupping-radar';
import { IconCheck, IconPin } from '@/components/icons';
import { InquiryForm } from '@/components/inquiry-form';
import { OriginMap } from '@/components/origin-map';
import { PrintButton } from '@/components/print-button';
import { SampleBadge, StatusChip, TextLink } from '@/components/ui';
import { getLot, getLots, sampleLotCodes } from '@/lib/data';
import { altitude, cn, regionLabel } from '@/lib/format';

type Props = { params: Promise<{ code: string }> };

export function generateStaticParams() {
  return sampleLotCodes().map((code) => ({ code }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const lot = await getLot(code);
  if (!lot) return {};
  return {
    title: `${lot.code} · ${lot.name}`,
    description: `${SPECIES_LABEL[lot.species]} ${PROCESS_LABEL[lot.process]}, ${lot.grade}${lot.cupScore > 0 ? `, cup score ${lot.cupScore}` : ''}. ${lot.summary}`,
  };
}

export default async function LotPage({ params }: Props) {
  const { code } = await params;
  const lot = await getLot(code);
  if (!lot) notFound();

  const all = await getLots();
  const region = regions.find((r) => r.id === lot.regionId);
  const farm = farms.find((f) => f.id === lot.farmId);
  const roastedAs = products.find((p) => p.lotCode === lot.code);
  const canSample = lot.status === 'available' || lot.status === 'pre-shipment';
  const related = all.filter((l) => l.code !== lot.code && l.species === lot.species).slice(0, 3);
  const pct = lot.bagsTotal ? lot.bagsAvailable / lot.bagsTotal : 0;
  // Lots added from the admin may not have their cupping report yet: those values are 0 or empty.
  const cupped = lot.cupScore > 0;

  const specs = (
    [
      ['Species', SPECIES_LABEL[lot.species]],
      ['Varieties', lot.varieties.join(', ')],
      ['Process', PROCESS_LABEL[lot.process]],
      ['Grade', lot.grade],
      ['Screen', lot.screen],
      ['Defects', lot.defects],
      ['Moisture', lot.moisturePct > 0 ? `${lot.moisturePct.toFixed(1)}%` : ''],
      ['Water activity', lot.waterActivity > 0 ? lot.waterActivity.toFixed(2) : ''],
      ['Density', lot.density > 0 ? `${lot.density} g/L` : ''],
      ['Altitude', lot.altitudeM[0] > 0 ? altitude(lot.altitudeM) : ''],
      ['Harvest', [lot.harvestMonths, lot.harvestSeason].filter(Boolean).join(' · ')],
      ['Packaging', [`${lot.bagKg} kg`, lot.bagType].filter(Boolean).join(' · ')],
    ] as [string, string][]
  ).filter(([, v]) => v);

  const logistics: [string, string][] = [
    ['Warehouse', lot.warehouse],
    ['Terms', lot.incoterms.join(' · ')],
    ['Shipment', lot.shipmentWindow],
    ['Minimum', `${lot.minBags} ${lot.minBags === 1 ? 'bag' : 'bags'}`],
  ];

  return (
    <div className="print-sheet">
      <nav aria-label="Breadcrumb" className="container-x no-print pt-6">
        <ol className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-ink-3">
          <li>
            <Link href="/green-coffee" className="hover:text-ink">
              Green coffee
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-ink">{lot.code}</li>
        </ol>
      </nav>

      <section className="container-x pb-12 pt-8">
        <div className="flex flex-col gap-6 border-b border-ink pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm tracking-[0.06em]">{lot.code}</span>
              <StatusChip status={lot.status} />
              <SampleBadge show={lot.isSample} />
            </div>
            <h1 className="mt-4 text-[2.6rem] leading-[1] sm:text-[3.6rem]">{lot.name}</h1>
            <p className="mt-3 max-w-2xl text-lg text-ink-2">{lot.summary}</p>
          </div>
          <div className="flex items-end gap-8">
            <div>
              <p className="eyebrow text-ink-3">Cup score</p>
              {cupped ? (
                <p className="tabular mt-1 font-display text-[3.4rem] leading-none">{lot.cupScore.toFixed(2)}</p>
              ) : (
                <p className="mt-2 text-ink-2">Cupping report coming soon</p>
              )}
            </div>
            <div className="no-print hidden sm:block">
              <PrintButton />
            </div>
          </div>
        </div>

        <div className="grid gap-12 pt-10 lg:grid-cols-12 lg:gap-14">
          {/* Spec sheet */}
          <div className="space-y-12 lg:col-span-8">
            {lot.cupNotes.length > 0 && (
              <div>
                <p className="eyebrow text-ink-3">Cup notes</p>
                <p className="mt-2 font-display text-[1.7rem] leading-snug" style={{ fontVariationSettings: "'SOFT' 100" }}>
                  <em>{lot.cupNotes.join(', ')}</em>
                </p>
              </div>
            )}

            <div className="grid gap-10 md:grid-cols-[1fr_17rem] md:items-center">
              <dl className="grid grid-cols-2 gap-x-6 sm:grid-cols-3">
                {specs.map(([k, v]) => (
                  <div key={k} className="border-t border-line py-3">
                    <dt className="eyebrow text-ink-3">{k}</dt>
                    <dd className="mt-1 text-[0.9375rem]">{v}</dd>
                  </div>
                ))}
              </dl>
              {cupped ? (
                <CuppingRadar scores={lot.cupping} className="mx-auto w-full max-w-[17rem] text-ink" />
              ) : (
                <p className="rounded-[3px] border border-dashed border-line-2 px-4 py-8 text-center text-sm text-ink-3">
                  Cupping report coming soon
                </p>
              )}
            </div>

            {/* Availability + logistics */}
            <div className="rounded-[3px] border border-line bg-paper-2/50 p-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow text-ink-3">Availability</p>
                  <p className="tabular mt-1 font-display text-3xl">
                    {lot.bagsAvailable} <span className="text-ink-3">of {lot.bagsTotal} bags</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="eyebrow text-ink-3">Price</p>
                  <p className="mt-1 text-lg">
                    {lot.price.type === 'indicative' ? (
                      <>
                        {formatMoney(lot.price.perKg)}
                        <span className="text-ink-3">/kg · {lot.price.basis}</span>
                      </>
                    ) : (
                      'On request'
                    )}
                  </p>
                </div>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink/10">
                <div className="h-full rounded-full bg-leaf" style={{ width: `${pct * 100}%` }} />
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                {logistics.map(([k, v]) => (
                  <div key={k}>
                    <dt className="eyebrow text-ink-3">{k}</dt>
                    <dd className="mt-1 text-sm">{v}</dd>
                  </div>
                ))}
              </dl>
              {lot.price.type === 'indicative' && (
                <p className="mt-4 text-xs text-ink-3">Indicative price for planning; final price is confirmed in the contract.</p>
              )}
            </div>

            {/* Traceability / EUDR */}
            <div className="grid gap-8 md:grid-cols-2">
              <div>
                <p className="eyebrow text-ink-3">Origin &amp; farm data</p>
                <h2 className="mt-2 text-[1.8rem]">{farm?.name ?? region?.name}</h2>
                <p className="mt-3 text-ink-2">{farm?.summary ?? region?.summary}</p>
                <ul className="mt-5 space-y-2.5 text-[0.9375rem]">
                  <li className="flex items-center gap-2.5">
                    <IconCheck size={16} className="text-leaf" />
                    {lot.eudr.plotsMapped} of {lot.eudr.plotsTotal} plots mapped with GPS polygons
                  </li>
                  <li className="flex items-center gap-2.5">
                    <IconCheck size={16} className={cn(lot.eudr.deforestationCheck === 'passed' ? 'text-leaf' : 'text-ink-3')} />
                    Deforestation check: {lot.eudr.deforestationCheck === 'passed' ? 'passed (cut-off 31 Dec 2020)' : 'in progress'}
                  </li>
                  <li className="flex items-center gap-2.5">
                    <IconCheck size={16} className="text-leaf" />
                    {farm
                      ? [FARM_TYPE_LABEL[farm.type], farm.producers ? (farm.producers > 1 ? `${farm.producers} producers` : 'single estate') : null]
                          .filter(Boolean)
                          .join(' · ')
                      : 'Partner growers'}
                  </li>
                  {lot.certifications.length === 0 && (
                    <li className="flex items-center gap-2.5 text-ink-3">
                      <span className="inline-block w-4 text-center">–</span>
                      No third-party certification yet — full farm data available on request
                    </li>
                  )}
                </ul>
                {farm && (
                  <div className="no-print mt-5">
                    <TextLink href={`/origins#${farm.id}`}>About the growers</TextLink>
                  </div>
                )}
              </div>
              <div className="relative overflow-hidden rounded-[3px] border border-line bg-paper-2/60">
                <OriginMap highlight={lot.farmId ?? lot.regionId} className="w-full" />
                <p className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-[2px] bg-paper/90 px-2 py-1 font-mono text-[0.625rem] uppercase tracking-[0.1em]">
                  <IconPin size={12} /> {regionLabel(region)}
                </p>
              </div>
            </div>

            {roastedAs && (
              <Link
                href={`/shop/${roastedAs.slug}`}
                className="no-print flex items-center justify-between gap-4 rounded-[3px] border border-line-2 px-5 py-4 hover:border-ink"
              >
                <span>
                  <span className="eyebrow block text-ink-3">We roast this lot too</span>
                  <span className="mt-1 block font-display text-xl">Taste it as {roastedAs.name}</span>
                </span>
                <span className="text-sm font-medium">Shop →</span>
              </Link>
            )}
          </div>

          {/* Inquiry */}
          <aside className="no-print lg:col-span-4">
            <div className="rounded-[3px] border border-line bg-paper p-6 lg:sticky lg:top-24">
              <p className="font-display text-2xl">{canSample ? 'Sample this lot' : 'Interested in this coffee?'}</p>
              <p className="mt-2 text-sm text-ink-2">
                {canSample
                  ? 'Get 200 g of green coffee from these bags, or ask for a quote.'
                  : lot.status === 'sold-out'
                    ? 'This lot is sold. Ask us to hold volume from next harvest.'
                    : 'This lot is committed to a buyer. Ask us about similar coffees.'}
              </p>
              <div className="mt-5">
                <InquiryForm lotCodes={[lot.code]} allowSample={canSample} defaultType={canSample ? 'sample' : 'quote'} compact />
              </div>
            </div>
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="no-print border-t border-line py-16">
          <div className="container-x">
            <h2 className="text-[1.8rem]">More {SPECIES_LABEL[lot.species]} this season</h2>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {related.map((l) => (
                <li key={l.code}>
                  <Link href={`/green-coffee/${l.code}`} className="grid grid-cols-[1fr_auto] items-center gap-4 py-4 hover:bg-paper-2/50 sm:grid-cols-[10rem_1fr_6rem_auto]">
                    <span className="hidden font-mono text-xs text-ink-3 sm:block">{l.code}</span>
                    <span>
                      <span className="block font-medium">{l.name}</span>
                      <span className="text-sm text-ink-3">
                        {PROCESS_LABEL[l.process]} · {l.grade}
                      </span>
                    </span>
                    <span className="tabular hidden text-right font-mono sm:block">{l.cupScore > 0 ? l.cupScore.toFixed(2) : '—'}</span>
                    <StatusChip status={l.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}

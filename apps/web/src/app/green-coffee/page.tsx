import type { Metadata } from 'next';
import type { LotStatus } from '@boldstone/shared';
import { company } from '@boldstone/shared';
import { IconMail, IconPin } from '@/components/icons';
import { LotExplorer } from '@/components/lot-explorer';
import { Photo } from '@/components/photo';
import { getLots } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Green coffee for roasters',
  description:
    'Ugandan Robusta and Arabica green coffee lots from Kyenjojo, Kabarole, Kamwenge and the Rwenzori foothills. Full specs, cupping scores, farm GPS data and online sample requests.',
};

const STEPS = [
  { t: 'Request samples', d: '200 g per lot, couriered from Fort Portal. Choose several lots at once from the list.' },
  { t: 'Cup and approve', d: 'Pre-shipment samples come from the exact bags you’ll receive. We share our cupping notes too.' },
  { t: 'Contract', d: 'Agree price, volume and terms — EXW Fort Portal, FCA Kampala or FOB Mombasa. Lots are reserved for you.' },
  { t: 'Ship with full data', d: 'Every lot ships with plot-level GPS data and a deforestation check for EU (EUDR) due diligence.' },
];

export default async function GreenCoffeePage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status }, lots] = await Promise.all([searchParams, getLots()]);
  const open = lots.filter((l) => l.status === 'available' || l.status === 'pre-shipment');
  const bags = open.reduce((n, l) => n + l.bagsAvailable, 0);
  const mapped = lots.reduce((n, l) => n + l.eudr.plotsMapped, 0);
  const plots = lots.reduce((n, l) => n + l.eudr.plotsTotal, 0);

  return (
    <>
      <section className="grain bg-forest text-paper">
        <div className="container-x grid gap-10 pb-14 pt-12 lg:grid-cols-12 lg:pb-20 lg:pt-20">
          <div className="lg:col-span-7">
            <p className="eyebrow text-paper/55">For roasters &amp; importers · Harvest {lots[0]?.harvestSeason}</p>
            <h1 className="mt-4 text-[2.7rem] leading-[0.98] sm:text-[4rem] lg:text-[4.6rem]">
              Green coffee from Western Uganda, <span className="text-paper/55">lot by lot.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-paper/75">
              Fine and commercial Robusta, natural and washed Arabica from our estate and partner growers around Fort Portal.
              Every lot comes with full specs, cupping scores and plot-level farm data.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-px self-end overflow-hidden rounded-[3px] bg-paper/10 lg:col-span-5">
            {[
              { k: String(open.length), v: 'lots open for samples' },
              { k: bags.toLocaleString('en-US'), v: 'bags available (60 kg)' },
              { k: `${Math.round((mapped / plots) * 100)}%`, v: 'plots GPS-mapped' },
              { k: 'EXW · FOB', v: 'Fort Portal or Mombasa' },
            ].map((s) => (
              <div key={s.v} className="bg-forest p-5">
                <dt className="font-display text-[2rem] leading-none">{s.k}</dt>
                <dd className="mt-2 text-sm text-paper/60">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container-x py-12 lg:py-16">
        <LotExplorer lots={lots} initialStatus={status as LotStatus | undefined} />
      </section>

      <section id="how-it-works" className="scroll-mt-24 border-t border-line bg-paper-2/50 py-20">
        <div className="container-x grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow text-ink-3">How buying works</p>
            <h2 className="mt-3 text-[2.2rem] leading-[1.05] sm:text-[2.8rem]">From sample to shipment</h2>
            <p className="mt-4 text-ink-2">
              No minimum to request samples. Minimum orders depend on the lot — from one box for microlots to 20 bags for commercial
              Robusta.
            </p>
          </div>
          <ol className="grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-2 lg:col-span-8">
            {STEPS.map((s, i) => (
              <li key={s.t} className="bg-paper p-6">
                <p className="font-mono text-xs text-ink-3">0{i + 1}</p>
                <p className="mt-3 font-display text-xl">{s.t}</p>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-20">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Photo subject="green-beans" className="aspect-[4/3] rounded-[3px]" />
          <div>
            <p className="eyebrow text-ink-3">Talk to the coffee team</p>
            <h2 className="mt-3 text-[2.2rem] leading-[1.05]">Buying for a roastery or an import house?</h2>
            <p className="mt-4 max-w-lg text-ink-2">
              Tell us what you roast and we’ll put together a sample set. We can also hold volume from next season’s harvest for
              you.
            </p>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {company.team
                .filter((m) => /Coffee Business|International/.test(m.role))
                .map((m) => (
                  <li key={m.name} className="flex items-center justify-between py-4">
                    <span>
                      <span className="block font-medium">{m.name}</span>
                      <span className="text-sm text-ink-3">{m.role}</span>
                    </span>
                  </li>
                ))}
            </ul>
            <div className="mt-6 flex flex-col gap-2 text-sm text-ink-2">
              <a href={`mailto:${company.email}?subject=Green%20coffee%20enquiry`} className="flex items-center gap-2 hover:text-ink">
                <IconMail size={17} /> {company.email}
              </a>
              <p className="flex items-center gap-2">
                <IconPin size={17} /> Dry mill and warehouse: {company.office}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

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
  { t: 'Request samples', d: '200 g per lot, couriered from Fort Portal. Pick several lots at once from the list above.' },
  { t: 'Agree the contract', d: 'Price, volume and terms — EXW Fort Portal, FCA Kampala or FOB Mombasa. We reserve the lot for you.' },
  { t: 'Ship with full data', d: 'Every lot ships with plot-level GPS data and a deforestation check for EU (EUDR) due diligence.' },
];

export default async function GreenCoffeePage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status }, lots] = await Promise.all([searchParams, getLots()]);
  const open = lots.filter((l) => l.status === 'available' || l.status === 'pre-shipment');

  return (
    <>
      <section className="grain bg-forest text-paper">
        <div className="container-x pb-10 pt-10 lg:pb-14 lg:pt-14">
          <p className="eyebrow text-paper/55">For roasters &amp; importers · Harvest {lots[0]?.harvestSeason}</p>
          <h1 className="mt-3 max-w-4xl text-[2.4rem] leading-[1] sm:text-[3.4rem]">Green coffee from Western Uganda, lot by lot.</h1>
          <p className="mt-4 max-w-2xl text-paper/75">
            {open.length} lots open for samples now. Every lot has full specs, cupping scores and farm GPS data.
          </p>
        </div>
      </section>

      <section className="container-x py-10 lg:py-14">
        <LotExplorer lots={lots} initialStatus={status as LotStatus | undefined} />
      </section>

      <section id="how-it-works" className="scroll-mt-24 border-t border-line bg-paper-2/50 py-14 lg:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-[2rem] leading-[1.05] sm:text-[2.4rem]">How buying works</h2>
            <p className="mt-3 text-ink-2">No minimum to request samples. Minimum orders depend on the lot.</p>
          </div>
          <ol className="grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-3 lg:col-span-8">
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

      <section className="py-14 lg:py-20">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Photo subject="green-beans" className="hidden aspect-[4/3] rounded-[3px] lg:block" />
          <div>
            <h2 className="text-[2rem] leading-[1.05] sm:text-[2.4rem]">Talk to the coffee team</h2>
            <p className="mt-3 max-w-lg text-ink-2">Tell us what you roast and we’ll put together a sample set.</p>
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

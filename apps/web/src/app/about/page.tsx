import type { Metadata } from 'next';
import Image from 'next/image';
import { company } from '@boldstone/shared';
import { Photo } from '@/components/photo';
import { TextLink } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Our Story',
  description: 'Coffee farmers from Fort Portal, Uganda. Our coffee is grown on our partner farms and roasted in Melbourne.',
};

export default function AboutPage() {
  return (
    <>
      <section className="container-x pb-16 pt-10 lg:pb-24 lg:pt-16">
        <p className="eyebrow text-ink-3">Our Story</p>
        <h1 className="mt-4 max-w-5xl text-[2.8rem] leading-[0.98] sm:text-[4.2rem] lg:text-[5.2rem]">
          We started as coffee farmers. <span className="text-ink-3">We still are.</span>
        </h1>
        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          <Photo subject="landscape-2" className="aspect-[16/10] rounded-[3px] lg:col-span-8" priority sizes="(min-width:1024px) 60vw, 100vw" />
          <div className="space-y-5 text-[1.0625rem] leading-relaxed text-ink-2 lg:col-span-4">
            <p>
              After developing a passion for coffee, we set out to farm it commercially — and kept running into the same problem.
              Land was small, expensive and scattered, often with unresolved ownership.
            </p>
            <p>
              So we leased institutional land instead, and found people who owned land and loved coffee but didn’t have the time or
              resources to farm it. That became Boldstone.
            </p>
            <p className="font-display text-2xl leading-snug text-ink">“{company.mission}”</p>
            <TextLink href="/origins">Meet the farms</TextLink>
          </div>
        </div>
      </section>

      <section className="border-t border-line py-20 lg:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-3">
          {[
            {
              t: 'The data and market gap',
              d: 'Hundreds of smallholder farmers told us the same thing: they miss information on prices, government programmes, pests and diseases and sustainable methods. Boldstone’s digital platform brings them closer to markets, support and knowledge.',
            },
            {
              t: 'Value at source',
              d: 'With more than seven years as coffee farmers, co-founders Patrick and Jonathan knew farmers need more than hulling machines. We set up processing at the source, with the right people and systems, so farmers get the most from their beans.',
            },
            {
              t: 'Our name and colours',
              d: 'BOLD for our commitment to the mission, STONE for the strength of the team. Green for the land and what grows on it; black for our African origins and the land where we live and serve.',
            },
          ].map((b, i) => (
            <div key={b.t}>
              <p className="font-mono text-xs text-ink-3">0{i + 1}</p>
              <h2 className="mt-3 text-[1.8rem]">{b.t}</h2>
              <p className="mt-3 leading-relaxed text-ink-2">{b.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grain bg-forest py-20 text-paper lg:py-24">
        <div className="container-x">
          <p className="eyebrow text-paper/55">What we stand for</p>
          <div className="mt-10 grid gap-px overflow-hidden rounded-[3px] bg-paper/10 sm:grid-cols-2 lg:grid-cols-4">
            {company.values.map((v) => (
              <div key={v.title} className="bg-forest p-6 lg:p-8">
                <p className="font-display text-2xl">{v.title}</p>
                <p className="mt-3 leading-relaxed text-paper/70">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow text-ink-3">The team</p>
            <h2 className="mt-3 text-[2.2rem] leading-[1.05]">Hard work and relentless innovation, from Fort Portal to Melbourne.</h2>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-2 lg:col-span-8">
            {company.team.map((m) => (
              <li key={m.name} className="flex items-center gap-4 bg-paper p-5">
                {m.photo ? (
                  <Image src={m.photo} alt="" width={64} height={64} className="size-16 shrink-0 rounded-full object-cover" />
                ) : (
                  // Initials until the team photo arrives
                  <span className="grid size-16 shrink-0 place-items-center rounded-full bg-paper-3 font-display text-xl text-ink-2">
                    {m.name
                      .split(' ')
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')}
                  </span>
                )}
                <span>
                  <span className="block font-medium">{m.name}</span>
                  {m.role && <span className="text-sm text-ink-3">{m.role}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

    </>
  );
}

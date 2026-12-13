'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BREW_LABEL, GRIND_LABEL, type BrewMethod, type Product } from '@boldstone/shared';
import { BREW_GUIDES } from '@/lib/brew';
import { cn } from '@/lib/format';
import { IconArrowRight } from './icons';
import { ProductBag } from './product-bag';

type Taste = 'fruity' | 'chocolatey' | 'bold';
type Milk = 'black' | 'milk';

const QUESTIONS = {
  brew: {
    q: 'How do you make coffee at home?',
    options: [
      { v: 'espresso', l: 'Espresso machine' },
      { v: 'moka-pot', l: 'Moka pot' },
      { v: 'filter', l: 'Filter or pour-over' },
      { v: 'french-press', l: 'French press' },
    ] as { v: BrewMethod; l: string }[],
  },
  milk: {
    q: 'How do you take it?',
    options: [
      { v: 'black', l: 'Black' },
      { v: 'milk', l: 'With milk' },
    ] as { v: Milk; l: string }[],
  },
  taste: {
    q: 'Which sounds best?',
    options: [
      { v: 'fruity', l: 'Bright & fruity' },
      { v: 'chocolatey', l: 'Sweet & chocolatey' },
      { v: 'bold', l: 'Strong & bold' },
    ] as { v: Taste; l: string }[],
  },
};

function score(p: Product, brew: BrewMethod, milk: Milk, taste: Taste) {
  let s = 0;
  if (p.bestFor.includes(brew)) s += 3;
  if (milk === 'milk' && p.bestFor.includes('milk-drinks')) s += 2;
  if (milk === 'black' && p.profile.acidity >= 3) s += 1;
  if (taste === 'fruity') s += p.profile.acidity >= 4 ? 4 : 0;
  if (taste === 'chocolatey') s += p.profile.sweetness >= 4 && p.profile.acidity <= 3 ? 4 : 0;
  if (taste === 'bold') s += p.profile.intensity >= 4 ? 4 : 0;
  return s;
}

export function CoffeeFinder({ products }: { products: Product[] }) {
  const [brew, setBrew] = useState<BrewMethod | null>(null);
  const [milk, setMilk] = useState<Milk | null>(null);
  const [taste, setTaste] = useState<Taste | null>(null);

  const match = useMemo(() => {
    if (!brew || !milk || !taste) return null;
    return [...products].sort((a, b) => score(b, brew, milk, taste) - score(a, brew, milk, taste))[0];
  }, [products, brew, milk, taste]);

  const steps = [
    { key: 'brew', value: brew, set: setBrew },
    { key: 'milk', value: milk, set: setMilk },
    { key: 'taste', value: taste, set: setTaste },
  ] as const;

  return (
    <div className="grain overflow-hidden rounded-[3px] bg-forest text-paper">
      <div className="grid lg:grid-cols-[1fr_22rem]">
        <div className="p-6 sm:p-8 lg:p-10">
          <p className="eyebrow text-paper/55">Not sure where to start?</p>
          <h2 className="mt-3 text-[1.9rem] sm:text-[2.3rem]">Find your coffee in three taps</h2>
          <div className="mt-8 space-y-7">
            {steps.map((step, i) => {
              const q = QUESTIONS[step.key];
              const enabled = i === 0 || steps[i - 1].value !== null;
              return (
                <fieldset key={step.key} disabled={!enabled} className={cn('transition-opacity', !enabled && 'opacity-35')}>
                  <legend className="mb-3 flex items-center gap-3 text-paper/85">
                    <span className="font-mono text-xs text-paper/45">0{i + 1}</span>
                    {q.q}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((o) => (
                      <button
                        key={o.v}
                        type="button"
                        aria-pressed={step.value === o.v}
                        onClick={() => (step.set as (v: string) => void)(o.v)}
                        className={cn(
                          'h-10 rounded-full border px-4 text-sm transition-colors',
                          step.value === o.v ? 'border-sun bg-sun text-forest' : 'border-paper/25 text-paper/85 hover:border-paper/70',
                        )}
                      >
                        {o.l}
                      </button>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </div>

        <div className="relative flex min-h-[20rem] flex-col items-center justify-center border-t border-paper/10 bg-forest-2/70 p-8 lg:border-l lg:border-t-0">
          {match && brew ? (
            <div className="flex w-full flex-col items-center text-center" key={match.slug}>
              <ProductBag product={match} className="w-36 animate-[fadeUp_.6s_ease-out]" idSuffix="-finder" />
              <p className="eyebrow mt-4 text-sun">Your match</p>
              <p className="mt-1 font-display text-2xl">{match.name}</p>
              {match.tastingNotes.length > 0 && <p className="mt-1 text-sm text-paper/70">{match.tastingNotes.join(', ')}</p>}
              <p className="mt-3 text-sm text-paper/60">
                For {BREW_LABEL[brew].toLowerCase()}, choose {GRIND_LABEL[BREW_GUIDES[brew].grind]}.
              </p>
              <Link
                href={`/shop/${match.slug}?grind=${BREW_GUIDES[brew].grind}`}
                className="mt-5 inline-flex h-11 items-center gap-2 rounded-[3px] bg-paper px-5 text-sm font-medium text-ink hover:bg-white"
              >
                View coffee <IconArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="text-center text-paper/55">
              <div className="mx-auto mb-4 flex w-28 items-end justify-center gap-1 opacity-60">
                {[0.5, 0.8, 0.65].map((h, i) => (
                  <span key={i} className="w-6 rounded-t-[3px] border border-b-0 border-paper/30" style={{ height: `${h * 5}rem` }} />
                ))}
              </div>
              <p className="text-sm">Answer three questions and we’ll suggest a coffee and a grind.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

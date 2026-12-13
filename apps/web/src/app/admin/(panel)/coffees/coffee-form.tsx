'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import {
  type AdminLotListItem,
  BAG_LABEL_PRESETS,
  BREW_LABEL,
  type BagLabel,
  type BrewMethod,
  type Farm,
  PROCESS_LABEL,
  type Process,
  type Product,
  type ProductInput,
  ROAST_LABEL,
  type Region,
  type RoastLevel,
  type Scale,
  SPECIES_LABEL,
  type Species,
  type TasteProfile,
  money,
} from '@boldstone/shared';
import { FormMessage } from '@/components/admin/action-form';
import { useStaff } from '@/components/admin/staff-context';
import { Collapsible, Field, INPUT, Panel, SELECT, TEXTAREA } from '@/components/admin/ui';
import { ProductCard } from '@/components/product-card';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { dollarsToCents, sizeLabel } from '@/lib/admin-format';
import { cn } from '@/lib/format';
import { saveCoffee } from './actions';

const SIZES = [250, 500, 1000] as const;
type Size = (typeof SIZES)[number];
const PROCESSES = Object.keys(PROCESS_LABEL) as Process[];
const ROASTS = Object.keys(ROAST_LABEL) as RoastLevel[];
const BREWS = Object.keys(BREW_LABEL) as BrewMethod[];
const SPECIES = Object.keys(SPECIES_LABEL) as Species[];
const TASTE: { key: keyof TasteProfile; label: string; low: string; high: string }[] = [
  { key: 'acidity', label: 'Acidity', low: 'Soft', high: 'Bright' },
  { key: 'body', label: 'Body', low: 'Light', high: 'Heavy' },
  { key: 'sweetness', label: 'Sweetness', low: 'Dry', high: 'Sweet' },
  { key: 'intensity', label: 'Intensity', low: 'Gentle', high: 'Bold' },
];

interface SizeState {
  weightGrams: Size;
  /** Already on the coffee (can be switched off, not removed). */
  existing: boolean;
  id?: string;
  on: boolean;
  price: string;
  initialStock: string;
  lowStockAt: string;
}

const list = (s: string, max = 20) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, max);

const centsToDollars = (cents: number) => (cents / 100).toFixed(2).replace(/\.00$/, '');

const EMPTY: ProductInput = {
  name: '',
  tagline: '',
  description: '',
  species: [],
  process: 'natural',
  roastLevel: 'medium',
  regionId: '',
  varieties: [],
  tastingNotes: [],
  profile: { acidity: 3, body: 3, sweetness: 3, intensity: 3 },
  bestFor: [],
  label: BAG_LABEL_PRESETS[0].label,
  isActive: false,
  variants: [],
};

/** Add a coffee or edit one. Used by /admin/coffees/new and /admin/coffees/[id]. */
export function CoffeeForm({
  id,
  initial,
  regions,
  farms,
  lots,
}: {
  id: string | null;
  initial?: ProductInput;
  regions: Region[];
  farms: Farm[];
  lots: AdminLotListItem[];
}) {
  const router = useRouter();
  const { can } = useStaff();
  const canSave = can('content');
  const start = initial ?? EMPTY;
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  const [name, setName] = useState(start.name);
  const [tagline, setTagline] = useState(start.tagline);
  const [description, setDescription] = useState(start.description);
  const [regionId, setRegionId] = useState(start.regionId || regions[0]?.id || '');
  const [farmId, setFarmId] = useState(start.farmId ?? '');
  const [lotCode, setLotCode] = useState(start.lotCode ?? '');
  const [species, setSpecies] = useState<Species[]>(start.species);
  const [process, setProcess] = useState<Process>(start.process);
  const [roastLevel, setRoastLevel] = useState<RoastLevel>(start.roastLevel);
  const [varieties, setVarieties] = useState(start.varieties.join(', '));
  const [notes, setNotes] = useState(start.tastingNotes.join(', '));
  const [profile, setProfile] = useState<TasteProfile>(start.profile);
  const [bestFor, setBestFor] = useState<BrewMethod[]>(start.bestFor);
  const [label, setLabel] = useState<BagLabel>(start.label);
  const [isActive, setIsActive] = useState(start.isActive);
  const [sizes, setSizes] = useState<SizeState[]>(() =>
    SIZES.map((w) => {
      const v = start.variants.find((x) => x.weightGrams === w);
      return v
        ? { weightGrams: w, existing: true, id: v.id, on: v.isActive, price: centsToDollars(v.price), initialStock: '', lowStockAt: String(v.lowStockAt ?? 10) }
        : { weightGrams: w, existing: false, on: !initial && w !== 500, price: '', initialStock: '', lowStockAt: '10' };
    }),
  );

  const farmsHere = farms.filter((f) => f.regionId === regionId);
  const setSize = (w: Size, patch: Partial<SizeState>) => setSizes((all) => all.map((s) => (s.weightGrams === w ? { ...s, ...patch } : s)));
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const input: ProductInput = {
    name: name.trim(),
    tagline: tagline.trim(),
    description: description.trim(),
    species,
    process,
    roastLevel,
    regionId,
    ...(farmId ? { farmId } : {}),
    ...(lotCode ? { lotCode } : {}),
    varieties: list(varieties),
    tastingNotes: list(notes, 6),
    profile,
    bestFor,
    label,
    isActive,
    variants: sizes
      .filter((s) => s.existing || s.on)
      .map((s) => ({
        ...(s.id ? { id: s.id } : {}),
        weightGrams: s.weightGrams,
        price: dollarsToCents(s.price),
        isActive: s.on,
        ...(!s.existing && s.initialStock ? { initialStock: Math.round(Number(s.initialStock)) } : {}),
        ...(s.lowStockAt !== '' ? { lowStockAt: Math.max(0, Math.round(Number(s.lowStockAt))) } : {}),
      })),
  };

  const preview: Product = useMemo(() => {
    const onSale = sizes.filter((s) => s.on);
    return {
      id: 'preview',
      slug: 'preview',
      name: input.name || 'Coffee name',
      tagline: input.tagline || 'Short tagline',
      description: input.description,
      species: input.species.length ? input.species : ['arabica'],
      process,
      roastLevel,
      regionId,
      varieties: input.varieties,
      tastingNotes: input.tastingNotes,
      profile,
      bestFor,
      grinds: ['whole-bean', 'ground'],
      variants: (onSale.length ? onSale : sizes.slice(0, 1)).map((s) => ({
        sku: `preview-${s.weightGrams}`,
        weightGrams: s.weightGrams,
        price: money(Number.isFinite(dollarsToCents(s.price)) ? dollarsToCents(s.price) : 0, 'AUD'),
        stock: 1,
      })),
      subscriptionDiscountPct: 10,
      label,
      badges: [],
      isSample: false,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, tagline, description, species, process, roastLevel, regionId, varieties, notes, profile, bestFor, label, sizes]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const badPrice = input.variants.find((v) => v.isActive && !Number.isFinite(v.price));
    if (badPrice) return setResult({ ok: false, message: `Enter a price for ${sizeLabel(badPrice.weightGrams)}.` });
    setResult(null);
    startTransition(async () => {
      const res = await saveCoffee(id, input);
      setResult(res);
      if (res.ok && !id && res.data?.id) router.replace(`/admin/coffees/${encodeURIComponent(res.data.id)}`);
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_17rem]">
      <fieldset disabled={!canSave || pending} className="min-w-0 space-y-5">
        {!canSave && (
          <p className="rounded-[3px] border border-line-2 bg-paper-2 px-3 py-2.5 text-sm text-ink-2">
            You can view this. Changes to coffees need the Content role. Ask the owner if you need it.
          </p>
        )}

        <Panel title="Basics">
          <div className="grid gap-4">
            <Field label="Name">
              <input className={INPUT} value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="e.g. Legacy Coffee Estate" />
            </Field>
            <Field label="Short tagline" hint="One line under the name on the shop card.">
              <input className={INPUT} value={tagline} onChange={(e) => setTagline(e.target.value)} required maxLength={140} />
            </Field>
            <Field label="Description">
              <textarea className={TEXTAREA} value={description} onChange={(e) => setDescription(e.target.value)} required maxLength={2000} rows={4} />
            </Field>
          </div>
        </Panel>

        <Panel title="Sizes and prices">
          <div className="space-y-3">
            {sizes.map((s) => (
              <div key={s.weightGrams} className={cn('rounded-[3px] border p-3', s.on ? 'border-line-2 bg-white' : 'border-dashed border-line-2')}>
                <label className="inline-flex items-center gap-2 font-medium">
                  <input type="checkbox" checked={s.on} onChange={(e) => setSize(s.weightGrams, { on: e.target.checked })} className="size-4 accent-leaf" />
                  {sizeLabel(s.weightGrams)}
                  {s.existing && !s.on && <span className="text-sm font-normal text-ink-3">(not on sale)</span>}
                </label>
                {(s.on || s.existing) && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <Field label="Price (A$)">
                      <input
                        className={INPUT}
                        inputMode="decimal"
                        value={s.price}
                        onChange={(e) => setSize(s.weightGrams, { price: e.target.value })}
                        placeholder="e.g. 18.50"
                        required={s.on}
                      />
                    </Field>
                    {!s.existing && (
                      <Field label="Starting bags" hint="Bags packed and ready now.">
                        <input
                          className={INPUT}
                          type="number"
                          min={0}
                          step={1}
                          value={s.initialStock}
                          onChange={(e) => setSize(s.weightGrams, { initialStock: e.target.value })}
                          placeholder="0"
                        />
                      </Field>
                    )}
                    <Field label="Warn me at" hint="Low-stock alert when bags left reach this.">
                      <input
                        className={INPUT}
                        type="number"
                        min={0}
                        step={1}
                        value={s.lowStockAt}
                        onChange={(e) => setSize(s.weightGrams, { lowStockAt: e.target.value })}
                      />
                    </Field>
                  </div>
                )}
              </div>
            ))}
          </div>
          {id && <p className="mt-3 text-sm text-ink-3">To add bags or fix a count, use Stock at the top of this page.</p>}
        </Panel>

        <Panel>
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="mt-1 size-4 accent-leaf" />
            <span>
              <span className="font-medium">Show on shop</span>
              <span className="block text-sm text-ink-3">
                {isActive ? 'Customers can see and buy this coffee.' : 'Hidden: only staff can see it. Switch on when it’s ready to sell.'}
              </span>
            </span>
          </label>
        </Panel>

        <p className="pt-1 text-sm text-ink-3">More about this coffee (optional, shown on its shop page):</p>
        <Collapsible summary="Origin: region, farm and green lot">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Region">
              <select
                className={SELECT}
                value={regionId}
                onChange={(e) => {
                  setRegionId(e.target.value);
                  setFarmId('');
                }}
              >
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Farm" hint="Needed for the bag codes when you record a roast (customers see the farm).">
              <select className={SELECT} value={farmId} onChange={(e) => setFarmId(e.target.value)}>
                <option value="">Not linked</option>
                {farmsHere.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Green lot" hint="Optional: the lot it’s usually roasted from.">
              <select className={SELECT} value={lotCode} onChange={(e) => setLotCode(e.target.value)}>
                <option value="">Not linked</option>
                {lots.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.code} · {l.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Collapsible>

        <Collapsible summary="Taste and details: species, process, roast, tasting notes">
          <div className="grid gap-4 sm:grid-cols-3">
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-ink-2">Species</legend>
              <div className="flex flex-wrap gap-4 pt-2">
                {SPECIES.map((s) => (
                  <label key={s} className="inline-flex items-center gap-2 text-[0.9375rem]">
                    <input type="checkbox" checked={species.includes(s)} onChange={() => setSpecies(toggle(species, s))} className="size-4 accent-leaf" />
                    {SPECIES_LABEL[s]}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Process">
              <select className={SELECT} value={process} onChange={(e) => setProcess(e.target.value as Process)}>
                {PROCESSES.map((p) => (
                  <option key={p} value={p}>
                    {PROCESS_LABEL[p]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Roast level">
              <select className={SELECT} value={roastLevel} onChange={(e) => setRoastLevel(e.target.value as RoastLevel)}>
                {ROASTS.map((r) => (
                  <option key={r} value={r}>
                    {ROAST_LABEL[r]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Varieties" hint="Separate with commas." className="sm:col-span-3 lg:col-span-1">
              <input className={INPUT} value={varieties} onChange={(e) => setVarieties(e.target.value)} placeholder="e.g. Nganda, Erecta" />
            </Field>
            <Field label="Tasting notes" hint="Up to 6, separated with commas." className="sm:col-span-3 lg:col-span-2">
              <input className={INPUT} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Cocoa, Molasses, Dried fig" />
            </Field>
          </div>

          <div className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {TASTE.map((t) => (
              <label key={t.key} className="block">
                <span className="mb-1 flex justify-between text-sm">
                  <span className="font-medium text-ink-2">{t.label}</span>
                  <span className="tabular font-mono text-ink-3">{profile[t.key]} / 5</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={profile[t.key]}
                  onChange={(e) => setProfile({ ...profile, [t.key]: Number(e.target.value) as Scale })}
                  className="w-full accent-leaf"
                />
                <span className="flex justify-between text-xs text-ink-3">
                  <span>{t.low}</span>
                  <span>{t.high}</span>
                </span>
              </label>
            ))}
          </div>

          <fieldset className="mt-5">
            <legend className="mb-1.5 text-sm font-medium text-ink-2">Best for</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {BREWS.map((b) => (
                <label key={b} className="inline-flex items-center gap-2 text-[0.9375rem]">
                  <input type="checkbox" checked={bestFor.includes(b)} onChange={() => setBestFor(toggle(bestFor, b))} className="size-4 accent-leaf" />
                  {BREW_LABEL[b]}
                </label>
              ))}
            </div>
          </fieldset>
        </Collapsible>

        <Collapsible summary="Bag colours">
          <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Bag colours">
            {BAG_LABEL_PRESETS.map((p) => {
              const selected = p.label.base === label.base && p.label.ink === label.ink && p.label.accent === label.accent;
              return (
                <button
                  key={p.name}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setLabel(p.label)}
                  className={cn(
                    'flex items-center gap-2 rounded-[3px] border px-2.5 py-2 text-sm',
                    selected ? 'border-ink ring-1 ring-ink' : 'border-line-2 hover:border-ink/50',
                  )}
                >
                  <span className="relative size-7 overflow-hidden rounded-[2px]" style={{ background: p.label.base }}>
                    <span className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: p.label.accent }} />
                    <span className="absolute left-1.5 top-1.5 size-2 rounded-full" style={{ background: p.label.ink }} />
                  </span>
                  {p.name}
                </button>
              );
            })}
          </div>
        </Collapsible>


        {canSave && (
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={buttonClass('primary', 'md')} disabled={pending}>
              {pending ? 'Saving…' : id ? 'Save changes' : 'Add coffee'}
            </button>
          </div>
        )}
        {result?.message && <FormMessage ok={result.ok}>{result.message}</FormMessage>}
      </fieldset>

      <aside className="xl:sticky xl:top-8 xl:self-start">
        <p className="eyebrow mb-2 text-ink-3">Shop card preview</p>
        <div className="pointer-events-none max-w-[16rem]" aria-hidden>
          <ProductCard product={preview} />
        </div>
      </aside>
    </form>
  );
}

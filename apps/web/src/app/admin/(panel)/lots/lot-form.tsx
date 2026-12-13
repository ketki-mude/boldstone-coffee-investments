'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  FARM_TYPE_LABEL,
  type Farm,
  type FarmType,
  LOT_STATUS_LABEL,
  type LotInput,
  PROCESS_LABEL,
  type Process,
  type Region,
  SPECIES_LABEL,
  type Species,
} from '@boldstone/shared';
import { FormMessage } from '@/components/admin/action-form';
import { useStaff } from '@/components/admin/staff-context';
import { Collapsible, Field, INPUT, Panel, SELECT, TEXTAREA } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { saveLot } from './actions';

type EditableStatus = LotInput['status'];
const STATUSES: EditableStatus[] = ['available', 'pre-shipment', 'reserved', 'contracted'];
const SPECIES = Object.keys(SPECIES_LABEL) as Species[];
const PROCESSES = Object.keys(PROCESS_LABEL) as Process[];
const FARM_TYPES = Object.keys(FARM_TYPE_LABEL) as FarmType[];

const list = (s: string, max = 20) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, max);
const optNum = (s: string) => (s.trim() === '' || !Number.isFinite(Number(s)) ? undefined : Number(s));
const str = (n?: number) => (n === undefined ? '' : String(n));

/** Add a green lot or edit one. Used by /admin/lots/new and /admin/lots/[code]. */
export function LotForm({
  code,
  initial,
  regions,
  farms,
}: {
  code: string | null;
  initial?: LotInput;
  regions: Region[];
  farms: Farm[];
}) {
  const router = useRouter();
  const { can } = useStaff();
  const canSave = can('content');
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const i = initial;

  const [f, setF] = useState({
    code: i?.code ?? '',
    name: i?.name ?? '',
    species: (i?.species ?? 'robusta') as Species,
    process: (i?.process ?? 'natural') as Process,
    producerType: (i?.producerType ?? 'estate') as FarmType,
    varieties: i?.varieties.join(', ') ?? '',
    grade: i?.grade ?? '',
    regionId: i?.regionId ?? regions[0]?.id ?? '',
    farmId: i?.farmId ?? '',
    harvestSeason: i?.harvestSeason ?? '',
    harvestMonths: i?.harvestMonths ?? '',
    bagKg: str(i?.bagKg ?? 60),
    bagType: i?.bagType ?? '',
    bagsTotal: str(i?.bagsTotal),
    minBags: str(i?.minBags ?? 1),
    warehouse: i?.warehouse ?? '',
    incoterms: i?.incoterms.join(', ') ?? '',
    shipmentWindow: i?.shipmentWindow ?? '',
    priceType: (i?.priceType ?? 'on-request') as LotInput['priceType'],
    pricePerKg: i?.pricePerKg !== undefined ? (i.pricePerKg / 100).toFixed(2) : '',
    priceBasis: i?.priceBasis ?? '',
    cupScore: str(i?.cupScore),
    cupNotes: i?.cupNotes.join(', ') ?? '',
    moisturePct: str(i?.moisturePct),
    screen: i?.screen ?? '',
    altitudeMin: str(i?.altitudeMin),
    altitudeMax: str(i?.altitudeMax),
    summary: i?.summary ?? '',
    status: (i?.status ?? 'available') as EditableStatus,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((prev) => ({ ...prev, [k]: v }));
  const text = (k: keyof typeof f) => ({
    value: f[k] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(k, e.target.value as never),
  });
  const farmsHere = farms.filter((x) => x.regionId === f.regionId);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const price = optNum(f.pricePerKg);
    const input: LotInput = {
      code: f.code.trim().toUpperCase(),
      name: f.name.trim(),
      species: f.species,
      process: f.process,
      producerType: f.producerType,
      varieties: list(f.varieties),
      grade: f.grade.trim(),
      regionId: f.regionId,
      ...(f.farmId ? { farmId: f.farmId } : {}),
      harvestSeason: f.harvestSeason.trim(),
      harvestMonths: f.harvestMonths.trim(),
      bagKg: Math.round(Number(f.bagKg)),
      bagType: f.bagType.trim(),
      bagsTotal: Math.round(Number(f.bagsTotal)),
      minBags: Math.round(Number(f.minBags)),
      warehouse: f.warehouse.trim(),
      incoterms: list(f.incoterms, 6),
      shipmentWindow: f.shipmentWindow.trim(),
      priceType: f.priceType,
      ...(f.priceType === 'indicative' && price !== undefined ? { pricePerKg: Math.round(price * 100) } : {}),
      ...(f.priceType === 'indicative' && f.priceBasis.trim() ? { priceBasis: f.priceBasis.trim() } : {}),
      ...(optNum(f.cupScore) !== undefined ? { cupScore: optNum(f.cupScore) } : {}),
      cupNotes: list(f.cupNotes, 8),
      ...(optNum(f.moisturePct) !== undefined ? { moisturePct: optNum(f.moisturePct) } : {}),
      ...(f.screen.trim() ? { screen: f.screen.trim() } : {}),
      ...(optNum(f.altitudeMin) !== undefined ? { altitudeMin: Math.round(optNum(f.altitudeMin)!) } : {}),
      ...(optNum(f.altitudeMax) !== undefined ? { altitudeMax: Math.round(optNum(f.altitudeMax)!) } : {}),
      summary: f.summary.trim(),
      status: f.status,
    };
    setResult(null);
    startTransition(async () => {
      const res = await saveLot(code, input);
      setResult(res);
      if (res.ok && !code && res.data?.code) router.replace(`/admin/lots/${encodeURIComponent(res.data.code)}`);
    });
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={!canSave || pending} className="min-w-0 space-y-5">
        {!canSave && (
          <p className="rounded-[3px] border border-line-2 bg-paper-2 px-3 py-2.5 text-sm text-ink-2">
            You can view this. Changes to lots need the Content role. Ask the owner if you need it.
          </p>
        )}

        <Panel title="Code and origin">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Lot code" hint={code ? 'Codes can’t change once a lot exists.' : 'Letters, numbers and dashes, e.g. BSL-27-KYE-02.'}>
              <input {...text('code')} required readOnly={Boolean(code)} className={INPUT} autoCapitalize="characters" spellCheck={false} />
            </Field>
            <Field label="Name" className="lg:col-span-2">
              <input {...text('name')} required maxLength={80} className={INPUT} placeholder="e.g. Legacy Estate Natural" />
            </Field>
            <Field label="Species">
              <select {...text('species')} className={SELECT}>
                {SPECIES.map((s) => (
                  <option key={s} value={s}>
                    {SPECIES_LABEL[s]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Process">
              <select {...text('process')} className={SELECT}>
                {PROCESSES.map((p) => (
                  <option key={p} value={p}>
                    {PROCESS_LABEL[p]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Producer type">
              <select {...text('producerType')} className={SELECT}>
                {FARM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {FARM_TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Region">
              <select
                className={SELECT}
                value={f.regionId}
                onChange={(e) => setF((prev) => ({ ...prev, regionId: e.target.value, farmId: '' }))}
              >
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Farm" hint="Customers see the farm when they scan a bag.">
              <select {...text('farmId')} className={SELECT}>
                <option value="">Not linked</option>
                {farmsHere.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Grade">
              <input {...text('grade')} required maxLength={60} className={INPUT} placeholder="e.g. Screen 15+" />
            </Field>
            <Field label="Varieties" hint="Separate with commas.">
              <input {...text('varieties')} className={INPUT} placeholder="e.g. Nganda, Erecta" />
            </Field>
            <Field label="Harvest season">
              <input {...text('harvestSeason')} required maxLength={60} className={INPUT} placeholder="e.g. 2026/27 main crop" />
            </Field>
            <Field label="Harvest months">
              <input {...text('harvestMonths')} maxLength={60} className={INPUT} placeholder="e.g. Oct–Jan" />
            </Field>
          </div>
        </Panel>

        <Panel title="Bags">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Bag size (kg)">
              <input {...text('bagKg')} type="number" min={1} max={100} step={1} required className={INPUT} />
            </Field>
            <Field label="Bag type">
              <input {...text('bagType')} maxLength={80} className={INPUT} placeholder="e.g. GrainPro-lined jute" />
            </Field>
            <Field label="Total bags" hint={code ? 'Can’t go below what’s already sold.' : undefined}>
              <input {...text('bagsTotal')} type="number" min={1} step={1} required className={INPUT} />
            </Field>
            <Field label="Minimum order (bags)">
              <input {...text('minBags')} type="number" min={1} step={1} required className={INPUT} />
            </Field>
          </div>
        </Panel>

        <Panel title="Where and when">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Warehouse">
              <input {...text('warehouse')} required maxLength={120} className={INPUT} placeholder="e.g. Kampala" />
            </Field>
            <Field label="Trade terms (Incoterms)" hint="e.g. FOB Mombasa, FCA Kampala. Separate with commas.">
              <input {...text('incoterms')} className={INPUT} placeholder="e.g. FOB Mombasa, FCA Kampala" />
            </Field>
            <Field label="Shipment window">
              <input {...text('shipmentWindow')} maxLength={80} className={INPUT} placeholder="e.g. Mar–Apr 2027" />
            </Field>
          </div>
        </Panel>

        <Panel title="Price">
          <div className="flex flex-wrap gap-5" role="radiogroup" aria-label="Price">
            {(['on-request', 'indicative'] as const).map((t) => (
              <label key={t} className="inline-flex items-center gap-2 text-[0.9375rem]">
                <input type="radio" name="priceType" checked={f.priceType === t} onChange={() => set('priceType', t)} className="size-4 accent-leaf" />
                {t === 'on-request' ? 'On request' : 'Indicative price'}
              </label>
            ))}
          </div>
          {f.priceType === 'indicative' && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="US$ per kg">
                <input {...text('pricePerKg')} inputMode="decimal" required className={INPUT} placeholder="e.g. 6.40" />
              </Field>
              <Field label="Basis">
                <input {...text('priceBasis')} maxLength={80} className={INPUT} placeholder="e.g. FOB Mombasa" />
              </Field>
            </div>
          )}
        </Panel>

        <Collapsible summary="Quality report (optional): cup score, moisture, screen size, altitude">
          <p className="-mt-1 mb-3 text-sm text-ink-3">Leave blank until the cupping report is in. The website says “coming soon” instead.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Cup score">
              <input {...text('cupScore')} type="number" min={0} max={100} step={0.25} className={INPUT} placeholder="e.g. 84.5" />
            </Field>
            <Field label="Cup notes" hint="Separate with commas." className="lg:col-span-2">
              <input {...text('cupNotes')} className={INPUT} placeholder="e.g. Cocoa, Dried fruit" />
            </Field>
            <Field label="Moisture %">
              <input {...text('moisturePct')} type="number" min={0} max={30} step={0.1} className={INPUT} />
            </Field>
            <Field label="Screen">
              <input {...text('screen')} maxLength={40} className={INPUT} placeholder="e.g. 15+" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Altitude from (m)">
                <input {...text('altitudeMin')} type="number" min={0} step={10} className={INPUT} />
              </Field>
              <Field label="to (m)">
                <input {...text('altitudeMax')} type="number" min={0} step={10} className={INPUT} />
              </Field>
            </div>
          </div>
        </Collapsible>

        <Panel title="For buyers">
          <div className="grid gap-4">
            <Field label="Summary" hint="A few sentences shown on the lot’s page.">
              <textarea {...text('summary')} required maxLength={1200} rows={4} className={TEXTAREA} />
            </Field>
            <Field label="Status" hint="Sold out is set automatically when every bag is sold." className="max-w-xs">
              <select {...text('status')} className={SELECT}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {LOT_STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Panel>

        {canSave && (
          <button type="submit" className={buttonClass('primary', 'md')} disabled={pending}>
            {pending ? 'Saving…' : code ? 'Save changes' : 'Add lot'}
          </button>
        )}
        {result?.message && <FormMessage ok={result.ok}>{result.message}</FormMessage>}
      </fieldset>
    </form>
  );
}

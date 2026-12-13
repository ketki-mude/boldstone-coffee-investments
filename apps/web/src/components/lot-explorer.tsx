'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  PROCESS_LABEL,
  SPECIES_LABEL,
  formatMoney,
  regions,
  type GreenLot,
  type LotStatus,
  type Process,
  type Species,
} from '@boldstone/shared';
import { altitude, cn } from '@/lib/format';
import { IconArrowRight, IconClose, IconGrid, IconRows } from './icons';
import { InquiryForm } from './inquiry-form';
import { SampleBadge, StatusChip } from './ui';

type Sort = 'score' | 'bags' | 'code';
const SAMPLEABLE: LotStatus[] = ['available', 'pre-shipment'];

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: { v: T; l: string }[];
  onChange: (v: T | null) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="eyebrow shrink-0 text-ink-3">{label}</span>
      <div className="flex rounded-[3px] border border-line-2 p-0.5">
        <button
          type="button"
          onClick={() => onChange(null)}
          className={cn('h-8 rounded-[2px] px-3 text-sm', value === null ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink')}
        >
          All
        </button>
        {options.map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => onChange(value === o.v ? null : o.v)}
            className={cn('h-8 whitespace-nowrap rounded-[2px] px-3 text-sm', value === o.v ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink')}
          >
            {o.l}
          </button>
        ))}
      </div>
    </div>
  );
}

function Availability({ lot }: { lot: GreenLot }) {
  const pct = lot.bagsTotal ? lot.bagsAvailable / lot.bagsTotal : 0;
  return (
    <div className="w-full min-w-[6rem]">
      <div className="tabular flex justify-between font-mono text-xs">
        <span>{lot.bagsAvailable}</span>
        <span className="text-ink-3">/ {lot.bagsTotal} × {lot.bagKg} kg</span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/10">
        <div className={cn('h-full rounded-full', pct > 0 ? 'bg-leaf' : 'bg-ink/20')} style={{ width: `${Math.max(pct * 100, pct > 0 ? 4 : 0)}%` }} />
      </div>
    </div>
  );
}

export function LotExplorer({ lots, initialStatus }: { lots: GreenLot[]; initialStatus?: LotStatus }) {
  const [species, setSpecies] = useState<Species | null>(null);
  const [process, setProcess] = useState<Process | null>(null);
  const [onlyOpen, setOnlyOpen] = useState(initialStatus === 'available');
  const [sort, setSort] = useState<Sort>('score');
  const [view, setView] = useState<'table' | 'cards'>('table');
  const [tray, setTray] = useState<string[]>([]);
  const [trayOpen, setTrayOpen] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(max-width: 767px)').matches) setView('cards');
  }, []);

  useEffect(() => {
    document.body.style.overflow = trayOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [trayOpen]);

  const shown = useMemo(() => {
    const list = lots.filter(
      (l) =>
        (!species || l.species === species) &&
        (!process || l.process === process) &&
        (!onlyOpen || SAMPLEABLE.includes(l.status)),
    );
    return list.sort((a, b) => {
      const openA = SAMPLEABLE.includes(a.status) ? 0 : 1;
      const openB = SAMPLEABLE.includes(b.status) ? 0 : 1;
      if (openA !== openB) return openA - openB;
      if (sort === 'score') return b.cupScore - a.cupScore;
      if (sort === 'bags') return b.bagsAvailable - a.bagsAvailable;
      return a.code.localeCompare(b.code);
    });
  }, [lots, species, process, onlyOpen, sort]);

  const toggle = (code: string) => setTray((t) => (t.includes(code) ? t.filter((c) => c !== code) : [...t, code]));
  const regionName = (id: string) => regions.find((r) => r.id === id)?.name ?? id;

  const priceText = (l: GreenLot) => (l.price.type === 'indicative' ? `${formatMoney(l.price.perKg)}/kg` : 'On request');

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-col gap-4 border-y border-line py-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="scrollbar-none flex flex-wrap items-center gap-x-6 gap-y-3 overflow-x-auto">
          <Segmented
            label="Species"
            value={species}
            onChange={setSpecies}
            options={[
              { v: 'robusta', l: 'Robusta' },
              { v: 'arabica', l: 'Arabica' },
            ]}
          />
          <Segmented
            label="Process"
            value={process}
            onChange={setProcess}
            options={[
              { v: 'natural', l: 'Natural' },
              { v: 'washed', l: 'Washed' },
              { v: 'honey', l: 'Honey' },
            ]}
          />
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-2">
            <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} className="size-4 accent-[var(--color-leaf)]" />
            Only lots I can sample
          </label>
        </div>
        <div className="flex items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-sm text-ink-2">
            <span className="eyebrow text-ink-3">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-9 rounded-[3px] border border-line-2 bg-transparent px-2 text-sm">
              <option value="score">Cup score</option>
              <option value="bags">Bags available</option>
              <option value="code">Lot code</option>
            </select>
          </label>
          <div className="hidden rounded-[3px] border border-line-2 p-0.5 md:flex" role="group" aria-label="View">
            <button
              type="button"
              onClick={() => setView('table')}
              aria-pressed={view === 'table'}
              className={cn('grid size-8 place-items-center rounded-[2px]', view === 'table' ? 'bg-ink text-paper' : 'text-ink-2')}
              aria-label="Table view"
            >
              <IconRows size={17} />
            </button>
            <button
              type="button"
              onClick={() => setView('cards')}
              aria-pressed={view === 'cards'}
              className={cn('grid size-8 place-items-center rounded-[2px]', view === 'cards' ? 'bg-ink text-paper' : 'text-ink-2')}
              aria-label="Card view"
            >
              <IconGrid size={17} />
            </button>
          </div>
        </div>
      </div>

      <p className="mt-5 font-mono text-xs uppercase tracking-[0.1em] text-ink-3" aria-live="polite">
        {shown.length} lots · {shown.reduce((n, l) => n + l.bagsAvailable, 0)} bags open
      </p>

      {view === 'table' ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[60rem] text-left">
            <thead>
              <tr className="eyebrow border-b border-ink text-ink-3">
                <th className="w-10 py-3 font-medium">
                  <span className="sr-only">Select</span>
                </th>
                <th className="py-3 pr-4 font-medium">Lot</th>
                <th className="py-3 pr-4 font-medium">Origin</th>
                <th className="py-3 pr-4 font-medium">Process · grade</th>
                <th className="py-3 pr-4 text-right font-medium">Score</th>
                <th className="py-3 pr-6 font-medium">Bags open</th>
                <th className="py-3 pr-4 font-medium">Price</th>
                <th className="py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((l) => {
                const can = SAMPLEABLE.includes(l.status);
                const selected = tray.includes(l.code);
                return (
                  <tr key={l.code} className={cn('group transition-colors', selected ? 'bg-leaf-3/45' : 'hover:bg-paper-2/60', !can && 'text-ink-3')}>
                    <td className="py-4 pl-1 align-top">
                      <input
                        type="checkbox"
                        disabled={!can}
                        checked={selected}
                        onChange={() => toggle(l.code)}
                        aria-label={`Add ${l.code} to sample tray`}
                        className="mt-1 size-4 accent-[var(--color-leaf)] disabled:opacity-30"
                      />
                    </td>
                    <td className="py-4 pr-4 align-top">
                      <Link href={`/green-coffee/${l.code}`} className="block">
                        <span className="font-mono text-xs text-ink-3">{l.code}</span>
                        <span className={cn('mt-0.5 block font-medium group-hover:underline', can ? 'text-ink' : 'text-ink-2')}>{l.name}</span>
                      </Link>
                      <SampleBadge show={l.isSample} className="mt-1.5" />
                    </td>
                    <td className="py-4 pr-4 align-top text-sm">
                      <span className="block">{regionName(l.regionId)}</span>
                      <span className="text-ink-3">{l.altitudeM[0] > 0 ? altitude(l.altitudeM) : ''}</span>
                    </td>
                    <td className="py-4 pr-4 align-top text-sm">
                      <span className="block">
                        {SPECIES_LABEL[l.species]} · {PROCESS_LABEL[l.process]}
                      </span>
                      <span className="text-ink-3">{l.grade}</span>
                    </td>
                    <td className="tabular py-4 pr-4 text-right align-top font-mono text-[0.9375rem]">{l.cupScore > 0 ? l.cupScore.toFixed(2) : '—'}</td>
                    <td className="py-4 pr-6 align-top">
                      <Availability lot={l} />
                    </td>
                    <td className="py-4 pr-4 align-top text-sm">
                      <span className="block">{priceText(l)}</span>
                      {l.price.type === 'indicative' && <span className="text-ink-3">{l.price.basis}</span>}
                    </td>
                    <td className="py-4 align-top">
                      <StatusChip status={l.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((l) => {
            const can = SAMPLEABLE.includes(l.status);
            const selected = tray.includes(l.code);
            return (
              <article
                key={l.code}
                className={cn(
                  'flex flex-col rounded-[3px] border p-5 transition-colors',
                  selected ? 'border-leaf bg-leaf-3/40' : 'border-line-2 bg-paper',
                  !can && 'opacity-75',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-ink-3">{l.code}</p>
                    <Link href={`/green-coffee/${l.code}`} className="mt-1 block font-display text-[1.35rem] leading-tight hover:underline">
                      {l.name}
                    </Link>
                  </div>
                  <p className="tabular font-display text-[1.6rem] leading-none">{l.cupScore > 0 ? l.cupScore.toFixed(2) : '—'}</p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusChip status={l.status} />
                  <SampleBadge show={l.isSample} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
                  <div>
                    <dt className="eyebrow text-ink-3">Origin</dt>
                    <dd className="mt-0.5">{regionName(l.regionId)}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow text-ink-3">Process</dt>
                    <dd className="mt-0.5">
                      {SPECIES_LABEL[l.species]} · {PROCESS_LABEL[l.process]}
                    </dd>
                  </div>
                  <div>
                    <dt className="eyebrow text-ink-3">Grade</dt>
                    <dd className="mt-0.5">{l.grade}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow text-ink-3">Price</dt>
                    <dd className="mt-0.5">{priceText(l)}</dd>
                  </div>
                </dl>
                <p className="mt-4 text-sm text-ink-2">{l.cupNotes.slice(0, 3).join(' · ')}</p>
                <div className="mt-4">
                  <Availability lot={l} />
                </div>
                <div className="mt-5 flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={!can}
                    onClick={() => toggle(l.code)}
                    className={cn(
                      'h-10 flex-1 rounded-[3px] border text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                      selected ? 'border-leaf bg-leaf text-paper' : 'border-ink/70 hover:bg-ink hover:text-paper',
                    )}
                  >
                    {selected ? 'In sample tray ✓' : can ? 'Add to sample tray' : 'Not available'}
                  </button>
                  <Link href={`/green-coffee/${l.code}`} className="grid size-10 place-items-center rounded-[3px] border border-line-2 hover:border-ink" aria-label={`Open ${l.code}`}>
                    <IconArrowRight size={17} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Sample tray bar */}
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 transition-transform duration-300',
          tray.length > 0 && !trayOpen ? 'translate-y-0' : 'translate-y-full',
        )}
      >
        <div className="container-x pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-4 rounded-[3px] bg-ink px-5 py-3.5 text-paper shadow-2xl">
            <div className="min-w-0">
              <p className="font-medium">Sample tray · {tray.length}</p>
              <p className="truncate font-mono text-xs text-paper/60">{tray.join('  ·  ')}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" onClick={() => setTray([])} className="hidden h-10 px-3 text-sm text-paper/70 hover:text-paper sm:block">
                Clear
              </button>
              <button type="button" onClick={() => setTrayOpen(true)} className="h-10 rounded-[3px] bg-paper px-4 text-sm font-medium text-ink hover:bg-white">
                Request samples
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tray panel */}
      <div className={cn('fixed inset-0 z-[60]', trayOpen ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!trayOpen}>
        <div className={cn('absolute inset-0 bg-ink/40 transition-opacity', trayOpen ? 'opacity-100' : 'opacity-0')} onClick={() => setTrayOpen(false)} />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Request samples"
          className={cn(
            'absolute inset-y-0 right-0 w-full max-w-md overflow-y-auto bg-paper p-6 shadow-2xl transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]',
            trayOpen ? 'translate-x-0' : 'translate-x-full',
          )}
        >
          <div className="mb-6 flex items-center justify-between">
            <p className="font-display text-2xl">Request samples</p>
            <button type="button" onClick={() => setTrayOpen(false)} className="grid size-10 place-items-center rounded-[3px] hover:bg-ink/5" aria-label="Close">
              <IconClose size={20} />
            </button>
          </div>
          {trayOpen && <InquiryForm lotCodes={tray} compact onDone={() => setTray([])} />}
        </div>
      </div>
    </div>
  );
}

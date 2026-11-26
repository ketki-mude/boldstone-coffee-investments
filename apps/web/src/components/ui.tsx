import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { LOT_STATUS_LABEL, ROAST_LABEL, ROAST_POSITION, type LotStatus, type RoastLevel, type Scale } from '@boldstone/shared';
import { cn, showSampleBadges } from '@/lib/format';
import { IconArrowRight } from './icons';

/* ───────────── Buttons ───────────── */

type Variant = 'primary' | 'secondary' | 'ghost' | 'paper';

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-[3px] text-[0.9375rem] font-medium tracking-[-0.005em] transition-[background-color,color,border-color,transform] duration-200 disabled:cursor-not-allowed disabled:opacity-45 active:translate-y-px';

const BUTTON_VARIANT: Record<Variant, string> = {
  primary: 'bg-ink text-paper hover:bg-forest-2',
  secondary: 'border border-ink/80 text-ink hover:bg-ink hover:text-paper',
  ghost: 'text-ink hover:bg-ink/5',
  paper: 'bg-paper text-ink hover:bg-white',
};

const BUTTON_SIZE = {
  md: 'h-11 px-5',
  lg: 'h-[3.25rem] px-6 text-base',
  sm: 'h-9 px-3.5 text-sm',
};

export function buttonClass(variant: Variant = 'primary', size: keyof typeof BUTTON_SIZE = 'md', extra = '') {
  return cn(BUTTON_BASE, BUTTON_VARIANT[variant], BUTTON_SIZE[size], extra);
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...rest
}: ComponentProps<'button'> & { variant?: Variant; size?: keyof typeof BUTTON_SIZE }) {
  return <button className={buttonClass(variant, size, className)} {...rest} />;
}

export function LinkButton({
  variant = 'primary',
  size = 'md',
  className,
  arrow,
  children,
  ...rest
}: ComponentProps<typeof Link> & { variant?: Variant; size?: keyof typeof BUTTON_SIZE; arrow?: boolean }) {
  return (
    <Link className={buttonClass(variant, size, cn('group', className))} {...rest}>
      {children}
      {arrow && <IconArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-0.5" />}
    </Link>
  );
}

export function TextLink({ className, children, ...rest }: ComponentProps<typeof Link>) {
  return (
    <Link className={cn('group inline-flex items-center gap-1.5 font-medium', className)} {...rest}>
      <span className="link-underline">{children}</span>
      <IconArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5" />
    </Link>
  );
}

/* ───────────── Labels & chips ───────────── */

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('eyebrow text-ink-3', className)}>{children}</p>;
}

const STATUS_STYLE: Record<LotStatus, string> = {
  available: 'border-leaf/40 bg-leaf-3 text-leaf',
  'pre-shipment': 'border-sun/50 bg-[#f6e7c8] text-[#7a5410]',
  reserved: 'border-line-2 bg-paper-2 text-ink-2',
  contracted: 'border-ink/25 bg-ink text-paper',
  'sold-out': 'border-line-2 bg-transparent text-ink-3 line-through decoration-ink-3/50',
};

const STATUS_DOT: Record<LotStatus, string> = {
  available: 'bg-leaf',
  'pre-shipment': 'bg-sun',
  reserved: 'bg-ink-3',
  contracted: 'bg-sun',
  'sold-out': 'bg-ink-3/50',
};

export function StatusChip({ status, className }: { status: LotStatus; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-[3px] font-mono text-[0.6875rem] font-medium uppercase tracking-[0.08em]',
        STATUS_STYLE[status],
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', STATUS_DOT[status], status === 'available' && 'animate-pulse')} />
      {LOT_STATUS_LABEL[status]}
    </span>
  );
}

export function SampleBadge({ show = true, className }: { show?: boolean; className?: string }) {
  if (!show || !showSampleBadges) return null;
  return (
    <span
      title="Placeholder content — will be replaced with real data"
      className={cn(
        'inline-flex items-center rounded-[2px] border border-dashed border-ink-3/60 px-1.5 py-px font-mono text-[0.625rem] uppercase tracking-[0.1em] text-ink-3',
        className,
      )}
    >
      Sample
    </span>
  );
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[2px] bg-ink/[0.06] px-2 py-0.5 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-ink-2',
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ───────────── Coffee measures ───────────── */

export function RoastMeter({ level, className, showLabel = true }: { level: RoastLevel; className?: string; showLabel?: boolean }) {
  const pos = ROAST_POSITION[level];
  return (
    <div className={cn('w-full', className)}>
      {showLabel && (
        <div className="mb-1.5 flex justify-between font-mono text-[0.625rem] uppercase tracking-[0.12em] text-ink-3">
          <span>Light</span>
          <span className="text-ink">{ROAST_LABEL[level]}</span>
          <span>Dark</span>
        </div>
      )}
      <div
        className="relative h-1.5 rounded-full"
        style={{ background: 'linear-gradient(90deg,#d9b98a 0%,#a8703f 35%,#6b4024 65%,#2b1a10 100%)' }}
      >
        <span
          className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper bg-ink shadow-[0_0_0_1px_rgba(20,26,23,.25)]"
          style={{ left: `${pos * 100}%` }}
        />
      </div>
    </div>
  );
}

export function ScaleBar({ label, value, className }: { label: string; value: Scale; className?: string }) {
  return (
    <div className={cn('grid grid-cols-[6.5rem_1fr] items-center gap-3', className)}>
      <span className="text-sm text-ink-2">{label}</span>
      <div className="flex gap-1" role="meter" aria-valuemin={1} aria-valuemax={5} aria-valuenow={value} aria-label={label}>
        {Array.from({ length: 5 }).map((_, i) => (
          <span key={i} className={cn('h-2 flex-1 rounded-[1px]', i < value ? 'bg-ink' : 'bg-ink/10')} />
        ))}
      </div>
    </div>
  );
}

/* ───────────── Layout ───────────── */

export function SectionHeader({
  eyebrow,
  title,
  intro,
  action,
  className,
  index,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  action?: ReactNode;
  className?: string;
  index?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-6 md:flex-row md:items-end md:justify-between', className)}>
      <div className="max-w-2xl">
        {(eyebrow || index) && (
          <p className="eyebrow mb-4 flex items-center gap-3 text-ink-3">
            {index && <span className="text-ink">{index}</span>}
            {index && eyebrow && <span className="h-px w-8 bg-line-2" />}
            {eyebrow}
          </p>
        )}
        <h2 className="text-[2rem] leading-[1.05] sm:text-[2.6rem] lg:text-[3.1rem]">{title}</h2>
        {intro && <div className="mt-4 max-w-xl text-[1.0625rem] leading-relaxed text-ink-2">{intro}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Spec({ label, value, className }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <dt className="eyebrow text-ink-3">{label}</dt>
      <dd className="text-[0.9375rem] text-ink">{value}</dd>
    </div>
  );
}

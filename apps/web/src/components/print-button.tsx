'use client';

import { IconPrint } from './icons';

export function PrintButton({ label = 'Print spec sheet' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-2 text-sm font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline"
    >
      <IconPrint size={17} /> {label}
    </button>
  );
}

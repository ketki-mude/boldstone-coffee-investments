import { cn } from '@/lib/format';

/**
 * The cards we accept, as small acceptance marks (Visa, Mastercard, American Express).
 * Plain shapes and wordmarks only, sized to sit next to body text.
 */
export function CardMarks({ className, label = true }: { className?: string; label?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span role="img" aria-label="Visa" className="inline-grid h-[18px] w-[30px] place-items-center rounded-[3px] border border-line-2 bg-white">
        <svg viewBox="0 0 30 10" className="h-[8px]" aria-hidden="true">
          <text x="15" y="9" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="10.5" fontWeight="700" fontStyle="italic" fill="#1A1F71" letterSpacing="0.2">
            VISA
          </text>
        </svg>
      </span>
      <span role="img" aria-label="Mastercard" className="inline-grid h-[18px] w-[30px] place-items-center rounded-[3px] border border-line-2 bg-white">
        <svg viewBox="0 0 24 15" className="h-[11px]" aria-hidden="true">
          <circle cx="8.5" cy="7.5" r="6.5" fill="#EB001B" />
          <circle cx="15.5" cy="7.5" r="6.5" fill="#F79E1B" />
          <path d="M12 2.06a6.5 6.5 0 0 1 0 10.88a6.5 6.5 0 0 1 0-10.88z" fill="#FF5F00" />
        </svg>
      </span>
      <span role="img" aria-label="American Express" className="inline-grid h-[18px] w-[30px] place-items-center rounded-[3px] bg-[#006FCF]">
        <svg viewBox="0 0 30 10" className="h-[7px]" aria-hidden="true">
          <text x="15" y="8.6" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="9" fontWeight="700" fill="#fff" letterSpacing="0.4">
            AMEX
          </text>
        </svg>
      </span>
      {label && <span className="sr-only">We accept Visa, Mastercard and American Express</span>}
    </span>
  );
}

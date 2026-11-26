import { StarMark } from './icons';

const TEXT = { ink: 'text-ink', paper: 'text-paper', inherit: '' };
const STAR = { ink: 'text-leaf', paper: 'text-sun', inherit: '' };

export function Wordmark({ className = '', tone = 'ink' }: { className?: string; tone?: 'ink' | 'paper' | 'inherit' }) {
  return (
    <span
      className={`inline-flex items-start gap-[0.12em] font-display font-semibold leading-none tracking-[-0.02em] ${TEXT[tone]} ${className}`}
      style={{ fontVariationSettings: "'SOFT' 30, 'WONK' 1" }}
    >
      Boldstone
      <StarMark size={9} className={`mt-[0.05em] h-[0.3em] w-[0.3em] min-h-[9px] min-w-[9px] ${STAR[tone]}`} />
    </span>
  );
}

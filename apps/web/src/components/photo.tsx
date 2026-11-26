import Image from 'next/image';
import { photo } from '@/content/photo-credits';
import { cn } from '@/lib/format';

/**
 * A documentary photo from /public/images/photos (credited on /credits).
 * Falls back to a quiet paper block if a subject hasn't been sourced yet.
 */
export function Photo({
  subject,
  className,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  priority,
  tint,
  position = 'center',
}: {
  subject: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** Darken for text on top. */
  tint?: 'none' | 'bottom' | 'full';
  position?: string;
}) {
  const p = photo(subject);
  if (!p) {
    return <div className={cn('grain bg-paper-3', className)} aria-hidden="true" />;
  }
  return (
    <div className={cn('relative overflow-hidden bg-paper-3', className)}>
      <Image
        src={p.file}
        alt={p.alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
        style={{ objectPosition: position }}
      />
      {tint === 'bottom' && <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />}
      {tint === 'full' && <div className="absolute inset-0 bg-ink/45" />}
    </div>
  );
}

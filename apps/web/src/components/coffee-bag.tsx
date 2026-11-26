import { PROCESS_LABEL, ROAST_LABEL, type BagLabel, type Process, type RoastLevel } from '@boldstone/shared';

const ROAST_DOTS: Record<RoastLevel, number> = { light: 2, medium: 3, 'medium-dark': 4, dark: 5 };

export interface CoffeeBagProps {
  idKey: string;
  name: string;
  label: BagLabel;
  origin: string;
  process: Process;
  altitude: string;
  roastLevel: RoastLevel;
  notes: string[];
  weightGrams?: number;
  className?: string;
  /** Adds a soft floor shadow. */
  shadow?: boolean;
  title?: string;
}

/** Split a coffee name onto two balanced lines, preferring a longer first line. */
function splitName(name: string): string[] {
  const words = name.split(' ');
  if (words.length === 1) return words;
  let best = 1;
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ').length;
    const b = words.slice(i).join(' ').length;
    const score = Math.max(a, b) - i * 0.01; // tie → later split
    if (score <= bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

/**
 * A stand-up kraft coffee pouch with a printed label, drawn in SVG.
 * Used instead of stock photos so every coffee has consistent, "real" packaging.
 */
export function CoffeeBag({
  idKey,
  name,
  label,
  origin,
  process,
  altitude,
  roastLevel,
  notes,
  weightGrams = 250,
  className = '',
  shadow = true,
  title,
}: CoffeeBagProps) {
  const id = idKey.replace(/[^a-z0-9-]/gi, '');
  const lines = splitName(name);
  const dots = ROAST_DOTS[roastLevel];
  const weightText = weightGrams >= 1000 ? `${weightGrams / 1000} KG` : `${weightGrams} G`;
  const nameSize = lines.some((l) => l.length > 11) ? 23 : 26;
  // The label fits ~21 mono characters per value: add notes while they fit.
  const MAX = 21;
  const noteText = notes.reduce((acc, n) => {
    const next = acc ? `${acc} · ${n}` : n;
    return next.length <= MAX ? next : acc;
  }, '') || notes[0]?.slice(0, MAX) || '';

  return (
    <svg
      viewBox="0 0 240 330"
      className={className}
      role="img"
      aria-label={title ?? `${name} coffee bag, ${ROAST_LABEL[roastLevel].toLowerCase()}`}
    >
      <defs>
        <linearGradient id={`${id}-shade`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.26" />
          <stop offset="0.09" stopColor="#000" stopOpacity="0.08" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.86" stopColor="#000" stopOpacity="0.04" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={`${id}-fold`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.16" />
        </linearGradient>
        <radialGradient id={`${id}-floor`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#3a2c1c" stopOpacity="0.32" />
          <stop offset="1" stopColor="#3a2c1c" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-paper`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n" />
          <feColorMatrix
            in="n"
            values="0 0 0 0 0.25  0 0 0 0 0.18  0 0 0 0 0.1  0 0 0 0.16 0"
            result="g"
          />
          <feComposite in="g" in2="SourceGraphic" operator="in" />
        </filter>
        <clipPath id={`${id}-body`}>
          <path d="M26 30 Q24 30 24 34 L18 304 Q18 318 32 318 L208 318 Q222 318 222 304 L216 34 Q216 30 214 30 Z" />
        </clipPath>
      </defs>

      {shadow && <ellipse cx="120" cy="320" rx="112" ry="10" fill={`url(#${id}-floor)`} />}

      {/* Bag body */}
      <g clipPath={`url(#${id}-body)`}>
        <rect x="0" y="0" width="240" height="330" fill="#c8a679" />
        <rect x="0" y="0" width="240" height="330" filter={`url(#${id}-paper)`} fill="#c8a679" />
        {/* bottom gusset fold */}
        <path d="M18 286 Q120 300 222 286 L222 330 L18 330 Z" fill={`url(#${id}-fold)`} />
        <path d="M22 287 Q120 300.5 218 287" stroke="#000" strokeOpacity="0.12" strokeWidth="1" fill="none" />

        {/* Label */}
        <rect x="36" y="82" width="168" height="190" fill={label.base} />
        <rect x="36" y="82" width="168" height="5" fill={label.accent} />

        <g fill={label.ink}>
          {/* star + maker line */}
          <path
            transform="translate(50 101) scale(0.42)"
            d="M12 1.8l2.6 6.9 7.3.3-5.7 4.6 2 7.1L12 16.6l-6.2 4.1 2-7.1-5.7-4.6 7.3-.3L12 1.8Z"
          />
          <text x="64" y="109.5" className="font-mono" fontSize="7.2" letterSpacing="1.6" fontWeight="500">
            BOLDSTONE · UGANDA
          </text>

          {lines.map((line, i) => (
            <text
              key={line}
              x="50"
              y={142 + i * (nameSize + 2)}
              className="font-display"
              fontSize={nameSize}
              fontWeight="500"
              letterSpacing="-0.4"
              style={{ fontVariationSettings: "'SOFT' 60, 'WONK' 1, 'opsz' 72" }}
            >
              {line}
            </text>
          ))}

          <rect x="50" y={lines.length > 1 ? 178 : 156} width="140" height="0.8" opacity="0.5" />

          <g className="font-mono" fontSize="6.6" letterSpacing="0.9" fontWeight="500">
            {[
              ['ORIGIN', origin.toUpperCase()],
              ['PROCESS', PROCESS_LABEL[process].toUpperCase()],
              ['ALTITUDE', altitude.toUpperCase()],
              ['NOTES', noteText.toUpperCase()],
            ].map(([k, v], i) => (
              <g key={k} transform={`translate(50 ${(lines.length > 1 ? 192 : 170) + i * 12})`}>
                <text opacity="0.62">{k}</text>
                <text x="46">{v.length > MAX ? `${v.slice(0, MAX - 1)}…` : v}</text>
              </g>
            ))}
          </g>

          {/* roast meter */}
          <g transform={`translate(50 ${lines.length > 1 ? 248 : 230})`}>
            <text className="font-mono" fontSize="6.6" letterSpacing="0.9" opacity="0.62" fontWeight="500">
              ROAST
            </text>
            {Array.from({ length: 5 }).map((_, i) => (
              <circle
                key={i}
                cx={52 + i * 10}
                cy={-2.3}
                r={3}
                fill={i < dots ? label.ink : 'none'}
                stroke={label.ink}
                strokeWidth="0.8"
              />
            ))}
          </g>

          <text
            x="190"
            y="262"
            textAnchor="end"
            className="font-display"
            fontSize="13"
            fontWeight="600"
          >
            {weightText}
          </text>
        </g>

        {/* top seal with crimp */}
        <rect x="0" y="30" width="240" height="22" fill="#000" opacity="0.07" />
        {Array.from({ length: 48 }).map((_, i) => (
          <rect key={i} x={20 + i * 4.2} y="33" width="1" height="16" fill="#000" opacity="0.09" />
        ))}
        <rect x="0" y="52" width="240" height="1" fill="#000" opacity="0.1" />

        {/* one-way valve */}
        <circle cx="184" cy="66" r="7.5" fill="#000" opacity="0.08" />
        <circle cx="184" cy="66" r="5.2" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="1" />
        <circle cx="184" cy="66" r="1.8" fill="#000" opacity="0.16" />

        {/* tear notches */}
        <path d="M18 60 l5 3 -5 3 Z" fill="#000" opacity="0.2" />
        <path d="M222 60 l-5 3 5 3 Z" fill="#000" opacity="0.2" />

        {/* shading for volume */}
        <rect x="0" y="0" width="240" height="330" fill={`url(#${id}-shade)`} />
      </g>
    </svg>
  );
}

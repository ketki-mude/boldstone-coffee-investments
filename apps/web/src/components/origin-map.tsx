import { project, westernUganda } from '@/content/uganda-map';
import { cn } from '@/lib/format';

type Kind = 'estate' | 'growers' | 'town' | 'peak';

interface Place {
  id: string;
  label: string;
  lat: number;
  lon: number;
  kind: Kind;
  anchor?: 'start' | 'end' | 'middle';
  dx?: number;
  dy?: number;
}

const PLACES: Place[] = [
  { id: 'rwenzori-peak', label: 'Rwenzori · 5,109 m', lat: 0.386, lon: 29.872, kind: 'peak', anchor: 'middle', dy: 26 },
  { id: 'rwenzori-growers', label: 'Rwenzori growers', lat: 0.6, lon: 30.12, kind: 'growers', anchor: 'end', dx: -12, dy: -8 },
  { id: 'fort-portal', label: 'Fort Portal', lat: 0.671, lon: 30.275, kind: 'town', dx: 12, dy: -8 },
  { id: 'legacy-coffee-estate', label: 'Legacy Coffee Estate', lat: 0.618, lon: 30.64, kind: 'estate', dx: 14, dy: 4 },
  { id: 'kyegegwa', label: 'Kyegegwa', lat: 0.502, lon: 31.041, kind: 'growers', dx: 12, dy: 4 },
  { id: 'kamwenge-growers', label: 'Kamwenge growers', lat: 0.2, lon: 30.48, kind: 'growers', dx: 12, dy: 4 },
];

/** Farm / region ids → the place to highlight. */
const HIGHLIGHT: Record<string, string> = {
  kyenjojo: 'legacy-coffee-estate',
  'legacy-coffee-estate': 'legacy-coffee-estate',
  'butiiti-cooperative': 'network',
  'kyarusoozi-cooperative': 'network',
  'butunduzi-cooperative': 'network',
  'kyegegwa-farmers-group': 'kyegegwa',
  'kasenda-coffee-estate': 'fort-portal',
  'mugamba-coffee-farm': 'fort-portal',
  rwenzori: 'rwenzori-growers',
  kabarole: 'fort-portal',
  kamwenge: 'kamwenge-growers',
  kyegegwa: 'kyegegwa',
};

const LAKE_LABELS = [
  { name: 'Lake George', lat: -0.03, lon: 30.2 },
  { name: 'Lake Edward', lat: -0.2, lon: 29.72 },
  { name: 'Lake Albert', lat: 1.2, lon: 30.62 },
];

export function OriginMap({
  tone = 'light',
  highlight,
  className,
}: {
  tone?: 'light' | 'dark';
  highlight?: string;
  className?: string;
}) {
  const map = westernUganda;
  const dark = tone === 'dark';
  const active = highlight ? HIGHLIGHT[highlight] : undefined;
  const P = (lat: number, lon: number) => project(map, lat, lon);
  const { minLat, maxLat, minLon, maxLon } = map.bounds;
  const inBounds = (lat: number, lon: number) => lat >= minLat && lat <= maxLat && lon >= minLon && lon <= maxLon;

  const c = dark
    ? {
        land: 'rgba(244,239,230,0.06)',
        border: 'rgba(244,239,230,0.38)',
        lake: '#0a1c17',
        lakeStroke: 'rgba(244,239,230,0.16)',
        grid: 'rgba(244,239,230,0.08)',
        gridText: 'rgba(244,239,230,0.35)',
        text: 'rgba(244,239,230,0.85)',
        mute: 'rgba(244,239,230,0.5)',
        pin: '#e0a43a',
        ring: 'rgba(244,239,230,0.85)',
      }
    : {
        land: '#e8dfcd',
        border: '#b3a58b',
        lake: '#cbd8d2',
        lakeStroke: '#a9bcb4',
        grid: 'rgba(20,26,23,0.07)',
        gridText: 'rgba(20,26,23,0.4)',
        text: '#141a17',
        mute: 'rgba(20,26,23,0.55)',
        pin: '#0f6e5a',
        ring: '#141a17',
      };

  const lats = [0, 0.5, 1].filter((l) => l > minLat && l < maxLat);
  const lons = [30, 30.5, 31].filter((l) => l > minLon && l < maxLon);
  const network = P(0.64, 30.47);
  const networkR = (P(0.64, 30.8).x - network.x) * 1;

  return (
    <svg viewBox={map.viewBox} className={cn('block', className)} role="img" aria-label="Map of Boldstone farms and growers in Western Uganda">
      {/* graticule */}
      <g fontFamily="var(--font-mono)" fontSize="11" letterSpacing="1">
        {lats.map((lat) => {
          const y = P(lat, minLon).y;
          return (
            <g key={`lat-${lat}`}>
              <line x1="0" x2={map.width} y1={y} y2={y} stroke={c.grid} strokeDasharray={lat === 0 ? '0' : '3 5'} strokeWidth={lat === 0 ? 1.2 : 1} />
              <text x="10" y={y - 6} fill={c.gridText}>
                {lat === 0 ? 'EQUATOR 0°' : `${lat}°N`}
              </text>
            </g>
          );
        })}
        {lons.map((lon) => {
          const x = P(minLat, lon).x;
          return (
            <g key={`lon-${lon}`}>
              <line x1={x} x2={x} y1="0" y2={map.height} stroke={c.grid} strokeDasharray="3 5" />
              <text x={x + 6} y={18} fill={c.gridText}>
                {lon}°E
              </text>
            </g>
          );
        })}
      </g>

      {/* land + lakes */}
      <path d={map.country} fill={c.land} stroke={c.border} strokeWidth="1.2" strokeLinejoin="round" />
      {map.lakes.map((l) => (
        <path key={l.name} d={l.d} fill={c.lake} stroke={c.lakeStroke} strokeWidth="1" />
      ))}
      {LAKE_LABELS.filter((l) => inBounds(l.lat, l.lon)).map((l) => {
        const p = P(l.lat, l.lon);
        return (
          <text key={l.name} x={p.x} y={p.y} textAnchor="middle" fontFamily="var(--font-display)" fontStyle="italic" fontSize="14" fill={c.mute}>
            {l.name}
          </text>
        );
      })}

      {/* partner network area */}
      <circle
        cx={network.x}
        cy={network.y}
        r={networkR}
        fill={active === 'network' ? (dark ? 'rgba(224,164,58,0.12)' : 'rgba(15,110,90,0.1)') : 'none'}
        stroke={c.mute}
        strokeDasharray="2 5"
        strokeWidth="1.2"
      />
      <text
        x={network.x}
        y={network.y - networkR - 8}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="10.5"
        letterSpacing="1.4"
        fill={c.mute}
      >
        300+ PARTNER FARMERS
      </text>

      {/* places */}
      {PLACES.map((pl) => {
        const p = P(pl.lat, pl.lon);
        const on = active === pl.id;
        return (
          <g key={pl.id}>
            {on && (
              <circle cx={p.x} cy={p.y} r="18" fill="none" stroke={c.pin} strokeWidth="1.5" opacity="0.8">
                <animate attributeName="r" values="10;22;10" dur="2.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.9;0;0.9" dur="2.4s" repeatCount="indefinite" />
              </circle>
            )}
            {pl.kind === 'estate' && (
              <>
                <circle cx={p.x} cy={p.y} r="9" fill="none" stroke={c.pin} strokeWidth="1.5" />
                <circle cx={p.x} cy={p.y} r="5" fill={c.pin} />
              </>
            )}
            {pl.kind === 'growers' && <circle cx={p.x} cy={p.y} r="5.5" fill={on ? c.pin : 'none'} stroke={on ? c.pin : c.ring} strokeWidth="1.6" />}
            {pl.kind === 'town' && <rect x={p.x - 4.5} y={p.y - 4.5} width="9" height="9" fill={c.ring} />}
            {pl.kind === 'peak' && <path d={`M${p.x - 9} ${p.y + 7} L${p.x} ${p.y - 9} L${p.x + 9} ${p.y + 7} Z`} fill="none" stroke={c.ring} strokeWidth="1.5" strokeLinejoin="round" />}
            <text
              x={p.x + (pl.dx ?? 12)}
              y={p.y + (pl.dy ?? 4)}
              textAnchor={pl.anchor ?? 'start'}
              fontFamily="var(--font-mono)"
              fontSize="12"
              letterSpacing="1.2"
              fontWeight={on ? 600 : 500}
              fill={on ? (dark ? '#e0a43a' : c.text) : c.text}
            >
              {pl.label.toUpperCase()}
            </text>
          </g>
        );
      })}

      {/* data credit (Natural Earth public domain; Lake George & Kazinga Channel © OpenStreetMap, ODbL) */}
      <text x={map.width - 10} y={map.height - 10} textAnchor="end" fontFamily="var(--font-mono)" fontSize="9" fill={c.gridText}>
        © OpenStreetMap contributors · Natural Earth
      </text>

      {/* north arrow */}
      <g transform={`translate(${map.width - 44} 40)`} fill={c.mute} fontFamily="var(--font-mono)" fontSize="10">
        <path d="M0 -18 L6 4 L0 0 L-6 4 Z" fill={c.mute} />
        <text x="0" y="20" textAnchor="middle">
          N
        </text>
      </g>
    </svg>
  );
}

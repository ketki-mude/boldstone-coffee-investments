import type { CuppingScores } from '@boldstone/shared';

const AXES: { key: keyof CuppingScores; label: string }[] = [
  { key: 'fragrance', label: 'Fragrance' },
  { key: 'flavor', label: 'Flavour' },
  { key: 'aftertaste', label: 'Aftertaste' },
  { key: 'acidity', label: 'Acidity' },
  { key: 'body', label: 'Body' },
  { key: 'balance', label: 'Balance' },
  { key: 'overall', label: 'Overall' },
];

/** Classic cupping-form radar, scaled 6–9 (the useful range for specialty scores). */
export function CuppingRadar({ scores, className }: { scores: CuppingScores; className?: string }) {
  const size = 300;
  const c = size / 2;
  const r = 104;
  const min = 6;
  const max = 9;
  const point = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / AXES.length - Math.PI / 2;
    const t = (Math.min(max, Math.max(min, v)) - min) / (max - min);
    return [c + Math.cos(a) * r * t, c + Math.sin(a) * r * t] as const;
  };
  const ring = (v: number) => AXES.map((_, i) => point(i, v).join(',')).join(' ');
  const shape = AXES.map((a, i) => point(i, scores[a.key]).join(',')).join(' ');

  return (
    <svg viewBox={`-44 -6 ${size + 88} ${size + 12}`} className={className} role="img" aria-label="Cupping scores">
      {[7, 8, 9].map((v) => (
        <polygon key={v} points={ring(v)} fill="none" stroke="currentColor" strokeOpacity={v === 9 ? 0.25 : 0.12} />
      ))}
      {AXES.map((_, i) => {
        const [x, y] = point(i, max);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="currentColor" strokeOpacity="0.12" />;
      })}
      <polygon points={shape} fill="var(--color-leaf)" fillOpacity="0.16" stroke="var(--color-leaf)" strokeWidth="1.6" strokeLinejoin="round" />
      {AXES.map((a, i) => {
        const [x, y] = point(i, scores[a.key]);
        return <circle key={a.key} cx={x} cy={y} r="3" fill="var(--color-leaf)" />;
      })}
      {AXES.map((a, i) => {
        const ang = (Math.PI * 2 * i) / AXES.length - Math.PI / 2;
        const lx = c + Math.cos(ang) * (r + 26);
        const ly = c + Math.sin(ang) * (r + 22);
        return (
          <g key={a.key} className="font-mono" fontSize="9.5" letterSpacing="0.6">
            <text x={lx} y={ly - 2} textAnchor="middle" fill="currentColor" fillOpacity="0.55">
              {a.label.toUpperCase()}
            </text>
            <text x={lx} y={ly + 10} textAnchor="middle" fill="currentColor" fontWeight="500">
              {scores[a.key].toFixed(2)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

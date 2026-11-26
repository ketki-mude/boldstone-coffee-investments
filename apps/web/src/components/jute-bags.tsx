'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/format';
import { IconArrowRight, StarMark } from './icons';
import type { TraceTagInfo } from './trace-tag';

/*
 * Two jute sacks standing at the foot of the hero photo: one tied shut, one rolled open with a pile of roasted beans.
 * The art is SVG in a 260 × 348 box; the stencilled text is real HTML on top (multiply-blended so the weave shows
 * through, with a worn-ink mask). Each sack carries a short export-style stencil — brand, farm, bag code — and a
 * link to that bag's journey. Hovering or tapping a sack jostles it and spills a few beans onto the floor.
 */

const W = 260;
const H = 348;
const FLOOR = 340; // where the sacks touch the ground, in art units

type Kind = 'closed' | 'open';

/* ───────────────────────── deterministic randomness (same on server and client) ───────────────────────── */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROAST_TONES = ['#3b2216', '#4a2b1b', '#2f1a10', '#553220', '#3f2414', '#28160c'];
const f1 = (n: number) => n.toFixed(1);

/* ───────────────────────── open sack geometry ───────────────────────── */

const RIM = { cx: 130, cy: 88, rx: 108, ry: 21 };
const rimFront = (x: number) => RIM.cy + RIM.ry * Math.sqrt(Math.max(0, 1 - ((x - RIM.cx) / RIM.rx) ** 2));
const pileTop = (x: number) => {
  const u = (x - 130) / 100;
  if (Math.abs(u) >= 1) return RIM.cy + 2;
  return RIM.cy - 54 * (1 - u * u) ** 0.85 + 2.2 * Math.sin(x * 0.23) + 1.4 * Math.sin(x * 0.61 + 1);
};

type PileBean = { x: number; y: number; rot: number; tone: string; crease: boolean; s: number };

function buildPile(): PileBean[] {
  const r = mulberry32(20261125);
  const beans: PileBean[] = [];
  for (let tries = 0; tries < 14000 && beans.length < 300; tries++) {
    const x = 28 + r() * 204;
    if (Math.abs(x - RIM.cx) > 103) continue;
    const top = pileTop(x);
    const bottom = rimFront(x) + 2;
    if (top >= bottom) continue;
    const y = top + 1.2 + r() * (bottom - top);
    if (beans.some((b) => (b.x - x) ** 2 + ((b.y - y) * 1.3) ** 2 < 5.4 ** 2)) continue;
    beans.push({
      x,
      y,
      rot: r() * 180 - 90,
      tone: ROAST_TONES[Math.floor(r() * ROAST_TONES.length)],
      crease: r() < 0.6,
      s: 0.88 + r() * 0.24,
    });
  }
  return beans.sort((a, b) => a.y - b.y);
}

const PILE = buildPile();

const PILE_BASE = (() => {
  const pts: string[] = [];
  for (let x = 22; x <= 238; x += 6) pts.push(`${x} ${f1(Math.min(pileTop(x) + 3, RIM.cy))}`);
  return `M ${pts.join(' L ')} L 238 ${RIM.cy} A ${RIM.rx} ${RIM.ry} 0 0 1 22 ${RIM.cy} Z`;
})();

const OPEN_BODY =
  'M 30 112 C 16 150, 8 214, 14 268 C 17 296, 22 312, 27 322 L 17 337 C 70 346, 190 346, 243 337 L 233 322 C 238 312, 243 296, 246 268 C 252 214, 244 150, 230 112 Z';
/* the rolled-down cuff hangs unevenly, so its hem wanders */
const CUFF_HEM = 'C 26 128, 46 135, 66 137 C 82 138, 96 143, 114 141 C 132 139, 148 143, 166 140 C 182 136, 196 138, 210 133 C 226 130, 240 124, 242 114';
const OPEN_CUFF = `M 22 ${RIM.cy} A ${RIM.rx} ${RIM.ry} 0 0 0 238 ${RIM.cy} L 242 114 C 240 124, 226 130, 210 133 C 196 138, 182 136, 166 140 C 148 143, 132 139, 114 141 C 96 143, 82 138, 66 137 C 46 135, 26 128, 18 116 Z`;
const OPEN_ROLL = `M 18 116 ${CUFF_HEM}`;
const CUFF_FOLDS = ['M 58 110 C 60 120, 59 128, 62 136', 'M 148 112 C 149 124, 148 132, 150 140', 'M 204 108 C 203 118, 205 126, 204 133', 'M 100 112 C 101 122, 100 132, 102 141'];
const INNER = `M 22 ${RIM.cy} A ${RIM.rx} ${RIM.ry} 0 0 1 238 ${RIM.cy} A ${RIM.rx} ${RIM.ry} 0 0 1 22 ${RIM.cy} Z`;

/* ───────────────────────── closed sack geometry ───────────────────────── */

const CLOSED_BODY =
  'M 116 64 C 104 74, 84 84, 62 98 C 34 116, 20 154, 18 200 C 16 244, 20 290, 27 322 L 17 337 C 70 346, 190 346, 243 337 L 233 322 C 240 290, 244 244, 242 200 C 240 154, 226 116, 198 98 C 176 84, 156 74, 144 64 Z';
const CLOSED_TOP =
  'M 118 66 C 112 56, 100 46, 89 35 L 97 33 L 92 22 L 102 26 L 103 13 L 112 21 L 116 8 L 124 18 L 130 5 L 136 17 L 143 7 L 148 20 L 156 12 L 158 26 L 167 22 L 163 33 L 171 35 C 160 46, 148 56, 142 66 Z';
const CLOSED_FOLDS = [
  'M 120 70 C 108 86, 90 100, 64 112',
  'M 124 72 C 116 94, 100 114, 72 134',
  'M 127 74 C 124 100, 114 122, 96 142',
  'M 140 70 C 152 86, 170 100, 196 112',
  'M 136 72 C 144 94, 160 114, 188 134',
  'M 133 74 C 136 100, 146 122, 164 142',
  'M 130 76 C 130 94, 131 108, 129 122',
];
const TOP_FOLDS = ['M 126 62 L 104 24', 'M 128 62 L 117 14', 'M 130 62 L 130 10', 'M 132 62 L 143 12', 'M 134 62 L 156 20'];
const SLUMP = ['M 34 302 C 56 296, 78 300, 98 308', 'M 166 308 C 186 299, 206 297, 226 302', 'M 70 322 C 100 316, 150 318, 186 324'];
const OPEN_FOLDS = [
  'M 58 146 C 52 186, 50 226, 48 266',
  'M 204 146 C 208 186, 210 226, 212 268',
  'M 96 148 C 94 168, 96 186, 92 204',
  'M 40 300 C 62 294, 84 298, 104 306',
  'M 160 306 C 182 297, 204 296, 224 301',
];

/* Beans lying around the sacks before anyone touches anything. Floor-layer coordinates, per sack. */
const FLOOR_BEANS: Record<Kind, { x: number; y: number; rot: number }[]> = {
  closed: [
    { x: 8, y: 341, rot: 20 },
    { x: 20, y: 345, rot: -35 },
  ],
  open: [
    { x: 236, y: 344, rot: -20 },
    { x: 250, y: 340, rot: 50 },
    { x: 247, y: 347, rot: 10 },
    { x: 262, y: 345, rot: -60 },
  ],
};

/* ───────────────────────── worn-ink mask for the stencilled text ───────────────────────── */

const INK_WEAR = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='w'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='8'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.85'/></filter><rect width='100%' height='100%' filter='url(%23w)'/></svg>")`;

const PRINT_STYLE: CSSProperties = {
  left: '16.2%',
  right: '16.2%',
  top: `${(148 / H) * 100}%`,
  bottom: `${((H - 318) / H) * 100}%`,
  maskImage: INK_WEAR,
  WebkitMaskImage: INK_WEAR,
  maskSize: '200px 200px',
  WebkitMaskSize: '200px 200px',
  textShadow: '0 0 0.7px rgba(31,34,27,.6)',
};

/* ───────────────────────── shared SVG defs (one copy per page) ───────────────────────── */

function JuteDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="jb-hthread" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9c7646" />
          <stop offset=".45" stopColor="#cfa970" />
          <stop offset="1" stopColor="#9a7343" />
        </linearGradient>
        <linearGradient id="jb-vthread" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#94703f" />
          <stop offset=".5" stopColor="#c59f66" />
          <stop offset="1" stopColor="#906c3c" />
        </linearGradient>
        {/* plain weave: verticals, then horizontals over them, then verticals back on top at alternate crossings */}
        <pattern id="jb-weave" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-1.5)">
          <rect width="8" height="8" fill="#5e4021" />
          <rect x=".6" width="2.8" height="8" fill="url(#jb-vthread)" />
          <rect x="4.6" width="2.8" height="8" fill="url(#jb-vthread)" />
          <rect y=".6" width="8" height="2.8" fill="url(#jb-hthread)" />
          <rect y="4.6" width="8" height="2.8" fill="url(#jb-hthread)" />
          <rect x=".6" y="4.1" width="2.8" height="3.8" rx="1" fill="url(#jb-vthread)" />
          <rect x="4.6" y=".1" width="2.8" height="3.8" rx="1" fill="url(#jb-vthread)" />
        </pattern>
        <filter id="jb-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".9 .55" numOctaves="3" seed="11" />
          <feColorMatrix values="0 0 0 0 .2  0 0 0 0 .12  0 0 0 0 .04  1.7 0 0 0 -.6" />
        </filter>
        <filter id="jb-mottle" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 .18  0 0 0 0 .1  0 0 0 0 .03  2.4 0 0 0 -1.05" />
        </filter>
        <filter id="jb-rough" x="-4%" y="-4%" width="108%" height="108%">
          <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="5" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="jb-soft" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation=".9" />
        </filter>
        <filter id="jb-blur" x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <linearGradient id="jb-shade-x" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2a1606" stopOpacity=".62" />
          <stop offset=".16" stopColor="#2a1606" stopOpacity=".16" />
          <stop offset=".42" stopColor="#fff1d6" stopOpacity=".12" />
          <stop offset=".62" stopColor="#2a1606" stopOpacity="0" />
          <stop offset=".86" stopColor="#2a1606" stopOpacity=".26" />
          <stop offset="1" stopColor="#2a1606" stopOpacity=".66" />
        </linearGradient>
        <linearGradient id="jb-shade-y" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1606" stopOpacity=".3" />
          <stop offset=".22" stopColor="#2a1606" stopOpacity="0" />
          <stop offset=".82" stopColor="#2a1606" stopOpacity="0" />
          <stop offset="1" stopColor="#2a1606" stopOpacity=".5" />
        </linearGradient>
        <radialGradient id="jb-neck" cx=".5" cy="1" r=".9">
          <stop offset="0" stopColor="#2a1606" stopOpacity=".55" />
          <stop offset="1" stopColor="#2a1606" stopOpacity=".05" />
        </radialGradient>
        <linearGradient id="jb-inner" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c0f05" stopOpacity=".55" />
          <stop offset="1" stopColor="#1c0f05" stopOpacity=".85" />
        </linearGradient>
        <linearGradient id="jb-roll" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d3b07a" />
          <stop offset=".5" stopColor="#a87f48" />
          <stop offset="1" stopColor="#6a4824" />
        </linearGradient>
        <radialGradient id="jb-floor" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#1f1a12" stopOpacity=".42" />
          <stop offset=".6" stopColor="#1f1a12" stopOpacity=".16" />
          <stop offset="1" stopColor="#1f1a12" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/** Jute surface: weave + mottling + fibre grain + volume shading, clipped to `d`. */
function JuteSurface({ id, d, shade = true }: { id: string; d: string; shade?: boolean }) {
  return (
    <>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill="url(#jb-weave)" />
      <g clipPath={`url(#${id})`}>
        <rect width={W} height={H} filter="url(#jb-mottle)" opacity=".7" />
        <rect width={W} height={H} filter="url(#jb-grain)" opacity=".55" />
      </g>
      {shade && (
        <>
          <path d={d} fill="url(#jb-shade-x)" />
          <path d={d} fill="url(#jb-shade-y)" />
        </>
      )}
    </>
  );
}

function Folds({ paths, strength = 1 }: { paths: string[]; strength?: number }) {
  return (
    <g filter="url(#jb-soft)" fill="none" strokeLinecap="round">
      {paths.map((p) => (
        <g key={p}>
          <path d={p} stroke="#2a1606" strokeOpacity={0.4 * strength} strokeWidth="2.6" />
          <path d={p} stroke="#fff0d2" strokeOpacity={0.22 * strength} strokeWidth="1.4" transform="translate(2.2 1)" />
        </g>
      ))}
    </g>
  );
}

function Bean({ x, y, rot, tone, crease, s = 1 }: { x: number; y: number; rot: number; tone: string; crease: boolean; s?: number }) {
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${s.toFixed(2)})`}>
      <ellipse rx="5.3" ry="3.7" fill={tone} />
      {crease ? (
        <path d="M -4.1 .5 C -1.5 -1.2, 1.5 1.3, 4.1 -.5" stroke="#140904" strokeWidth=".95" fill="none" />
      ) : (
        <ellipse rx="3.4" ry="1.6" cy=".4" fill="#000" opacity=".16" />
      )}
      <ellipse cx="-1.3" cy="-1.5" rx="2.4" ry=".9" fill="#ffe9cf" opacity=".2" />
    </g>
  );
}

function ClosedSackArt() {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" aria-hidden="true" focusable="false">
      <g filter="url(#jb-rough)">
        {/* gathered top above the tie */}
        <JuteSurface id="jb-c-top" d={CLOSED_TOP} shade={false} />
        <path d={CLOSED_TOP} fill="url(#jb-neck)" />
        <g clipPath="url(#jb-c-top)">
          <Folds paths={TOP_FOLDS} strength={1.2} />
        </g>
        <path d={CLOSED_TOP} fill="none" stroke="#4a3018" strokeOpacity=".5" strokeWidth="1" />

        {/* body */}
        <JuteSurface id="jb-c-body" d={CLOSED_BODY} />
        <g clipPath="url(#jb-c-body)">
          <Folds paths={CLOSED_FOLDS} />
          <Folds paths={SLUMP} strength={0.7} />
          <ellipse cx="130" cy="70" rx="34" ry="14" fill="#2a1606" opacity=".35" filter="url(#jb-soft)" />
        </g>
        <path d="M 28 328 C 78 337, 182 337, 232 328" fill="none" stroke="#4d3217" strokeOpacity=".7" strokeWidth="1.3" strokeDasharray="4.5 3.5" />
        <path d={CLOSED_BODY} fill="none" stroke="#3e2812" strokeOpacity=".55" strokeWidth="1.1" />
      </g>

      {/* twine: three wraps, a knot, two loose ends */}
      <g strokeLinecap="round" fill="none">
        <path d="M 112 69 C 104 82, 97 94, 100 110" stroke="#6e4f27" strokeWidth="3.2" />
        <path d="M 112 69 C 104 82, 97 94, 100 110" stroke="#cfae74" strokeWidth="1.1" strokeDasharray="2 2.4" />
        <path d="M 115 70 C 111 86, 110 98, 114 112" stroke="#6e4f27" strokeWidth="3.2" />
        <path d="M 115 70 C 111 86, 110 98, 114 112" stroke="#cfae74" strokeWidth="1.1" strokeDasharray="2 2.4" />
        <path d="M 99 109 l -2.5 5 M 100 110 l .5 5.5 M 114 111 l -1.5 5.5 M 114 111 l 2 5" stroke="#8a6a3c" strokeWidth=".9" />
        {[57, 62, 67].map((y) => (
          <g key={y}>
            <path d={`M 110 ${y + 1} C 118 ${y + 5}, 142 ${y + 5}, 150 ${y + 1}`} stroke="#6a4b24" strokeWidth="4.6" />
            <path d={`M 110 ${y + 1} C 118 ${y + 5}, 142 ${y + 5}, 150 ${y + 1}`} stroke="#d4b47c" strokeWidth="1.3" strokeDasharray="2.2 2.2" />
          </g>
        ))}
        <circle cx="113" cy="66" r="4.2" fill="#7a5a2e" stroke="#4e3418" strokeWidth=".8" />
        <path d="M 110.5 64.5 q 2.5 2.5 5 0" stroke="#d4b47c" strokeWidth="1" />
      </g>
    </svg>
  );
}

function OpenSackArt() {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" aria-hidden="true" focusable="false">
      <g filter="url(#jb-rough)">
        {/* body below the rolled cuff */}
        <JuteSurface id="jb-o-body" d={OPEN_BODY} />
        <g clipPath="url(#jb-o-body)">
          <Folds paths={OPEN_FOLDS} strength={0.8} />
          {/* shadow cast by the cuff */}
          <path d={`M 18 122 ${CUFF_HEM}`} fill="none" stroke="#2a1606" strokeOpacity=".45" strokeWidth="10" filter="url(#jb-soft)" transform="translate(0 8)" />
        </g>
        <path d="M 28 328 C 78 337, 182 337, 232 328" fill="none" stroke="#4d3217" strokeOpacity=".7" strokeWidth="1.3" strokeDasharray="4.5 3.5" />
        <path d={OPEN_BODY} fill="none" stroke="#3e2812" strokeOpacity=".55" strokeWidth="1.1" />

        {/* inside of the sack */}
        <JuteSurface id="jb-o-inner" d={INNER} shade={false} />
        <path d={INNER} fill="url(#jb-inner)" />
        <path d={`M 22 ${RIM.cy} A ${RIM.rx} ${RIM.ry} 0 0 1 238 ${RIM.cy}`} fill="none" stroke="#d9ba84" strokeWidth="2.6" strokeOpacity=".9" />
      </g>

      {/* the pile */}
      <path d={PILE_BASE} fill="#22120a" />
      <g>
        {PILE.map((b, i) => (
          <Bean key={i} {...b} />
        ))}
      </g>
      <path d={PILE_BASE} fill="url(#jb-shade-x)" opacity=".7" />

      {/* rolled-down cuff in front */}
      <g filter="url(#jb-rough)">
        <JuteSurface id="jb-o-cuff" d={OPEN_CUFF} />
        <g clipPath="url(#jb-o-cuff)">
          <Folds paths={CUFF_FOLDS} strength={0.9} />
        </g>
        <path d={OPEN_ROLL} fill="none" stroke="url(#jb-roll)" strokeWidth="6.5" strokeLinecap="round" strokeOpacity=".9" />
        <path d={OPEN_ROLL} fill="none" stroke="#3e2812" strokeOpacity=".3" strokeWidth="1" transform="translate(0 3.4)" />
        <path d={`M 22 ${RIM.cy} A ${RIM.rx} ${RIM.ry} 0 0 0 238 ${RIM.cy}`} fill="none" stroke="#e6cb98" strokeWidth="2.4" strokeOpacity=".85" />
        <path d={OPEN_CUFF} fill="none" stroke="#3e2812" strokeOpacity=".45" strokeWidth="1" />
      </g>
    </svg>
  );
}

/** Floor shadow (below the sack) and loose beans (in front of it). These don't move when the sack does. */
function FloorLayer({ kind, part }: { kind: Kind; part: 'shadow' | 'beans' }) {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={cn(
        'pointer-events-none absolute inset-0 h-full w-full overflow-visible',
        part === 'shadow' && 'origin-bottom transition-transform duration-500 ease-out-soft group-hover/bag:scale-x-[.94]',
      )}
      aria-hidden="true"
      focusable="false"
    >
      {part === 'shadow' ? (
        <ellipse cx="130" cy={FLOOR} rx="128" ry="10" fill="url(#jb-floor)" />
      ) : (
        FLOOR_BEANS[kind].map((b, i) => <Bean key={i} {...b} tone={ROAST_TONES[(i * 2) % ROAST_TONES.length]} crease={i % 2 === 0} />)
      )}
    </svg>
  );
}

/** Export-sack stencil: brand, origin band, farm and bag code, plus a link to the bag's journey. */
function Stencil({ tag, tilt }: { tag: TraceTagInfo; tilt: number }) {
  return (
    <div className="absolute flex flex-col items-center text-center text-[#1d211a] mix-blend-multiply" style={{ ...PRINT_STYLE, transform: `rotate(${tilt}deg)` }}>
      <StarMark className="size-[5.5cqw] opacity-85" />
      <p className="mt-[1.6cqw] font-display text-[10cqw] font-semibold uppercase leading-none tracking-[0.06em]">Boldstone</p>
      <p className="mt-[2.4cqw] w-full border-y-[0.5cqw] border-double border-current/60 py-[1cqw] font-mono text-[3.5cqw] uppercase tracking-[0.22em] opacity-85">
        Produce of Uganda
      </p>
      <p className="mt-[3cqw] font-display text-[6.4cqw] leading-[1.05]">{tag.farm}</p>
      <p className="mt-[1.6cqw] font-mono text-[4.4cqw] font-medium tracking-[0.06em]">{tag.code}</p>
      <Link
        href={tag.href}
        aria-label={`Trace bag ${tag.code} from ${tag.farm}`}
        className="group/link mt-auto inline-flex items-center gap-[1.5cqw] px-[3cqw] py-[2.4cqw] text-[4.8cqw] font-medium leading-tight text-[#0a5444] underline decoration-current/40 underline-offset-[0.25em] hover:decoration-current"
      >
        Trace this bag
        <IconArrowRight className="size-[4.8cqw] transition-transform group-hover/link:translate-x-0.5" />
      </Link>
    </div>
  );
}

/* ───────────────────────── spilled beans ───────────────────────── */

type SpilledBean = {
  id: number;
  frames: Keyframe[];
  duration: number;
  delay: number;
  w: number;
  tone: string;
  crease: boolean;
  fading: boolean;
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function flightFrames(x0: number, y0: number, vx: number, vy: number, yLand: number, g: number, spin: number, rot0: number) {
  const tLand = (-vy + Math.sqrt(vy * vy + 2 * g * (yLand - y0))) / g;
  const hop = Math.min(0.17, 0.06 + Math.abs(vy) / 2400);
  const roll = 0.22;
  const total = tLand + hop + roll;
  const frames: Keyframe[] = [];
  const at = (t: number, x: number, y: number, r: number, opacity = 1) =>
    frames.push({ offset: Math.min(1, t / total), transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(0)}deg)`, opacity });

  const N = 18;
  for (let i = 0; i <= N; i++) {
    const t = (tLand * i) / N;
    at(t, x0 + vx * t, y0 + vy * t + 0.5 * g * t * t, rot0 + spin * t, i === 0 ? 0 : 1);
  }
  const xL = x0 + vx * tLand;
  const rL = rot0 + spin * tLand;
  const hopH = Math.min(10, 2 + Math.abs(vy) * 0.03 + (yLand - y0) * 0.02);
  for (let i = 1; i <= 5; i++) {
    const s = i / 5;
    at(tLand + hop * s, xL + vx * 0.1 * s, yLand - 4 * hopH * s * (1 - s), rL + spin * 0.2 * s);
  }
  for (let i = 1; i <= 4; i++) {
    const s = i / 4;
    const ease = 1 - (1 - s) ** 3;
    at(tLand + hop + roll * s, xL + vx * 0.1 + vx * 0.05 * ease, yLand, rL + spin * 0.2 + spin * 0.12 * ease);
  }
  return { frames, duration: total * 1000 };
}

function FallingBean({ bean }: { bean: SpilledBean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const a = el.animate(bean.frames, { duration: bean.duration, delay: bean.delay, fill: 'both', easing: 'linear' });
    return () => a.cancel();
  }, [bean.frames, bean.duration, bean.delay]);

  const h = bean.w * 0.7;
  return (
    <span data-bean className={cn('absolute left-0 top-0 transition-opacity duration-500', bean.fading && 'opacity-0')}>
      <span
        ref={ref}
        className="absolute block opacity-0 will-change-transform"
        style={{ width: bean.w, height: h, marginLeft: -bean.w / 2, marginTop: -h / 2, filter: 'drop-shadow(0 1px .6px rgba(20,12,4,.45))' }}
      >
        <svg viewBox="-5.6 -4 11.2 8" className="block h-full w-full">
          <Bean x={0} y={0} rot={0} tone={bean.tone} crease={bean.crease} />
        </svg>
      </span>
    </span>
  );
}

const SWAY: Record<Kind, Keyframe[]> = {
  closed: [
    { transform: 'rotate(0deg)' },
    { transform: 'rotate(-3.2deg) translateY(-1.5%)', offset: 0.22 },
    { transform: 'rotate(2.2deg)', offset: 0.5 },
    { transform: 'rotate(-0.9deg)', offset: 0.76 },
    { transform: 'rotate(0deg)' },
  ],
  open: [
    { transform: 'rotate(0deg)' },
    { transform: 'rotate(4deg) translateX(1%)', offset: 0.24 },
    { transform: 'rotate(-1.8deg)', offset: 0.52 },
    { transform: 'rotate(0.7deg)', offset: 0.78 },
    { transform: 'rotate(0deg)' },
  ],
};

const MAX_BEANS = 48;

/* ───────────────────────── the scene ───────────────────────── */

export function JuteBags({ tags, className }: { tags: [TraceTagInfo, TraceTagInfo]; className?: string }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const slotRefs = { closed: useRef<HTMLDivElement>(null), open: useRef<HTMLDivElement>(null) };
  const swayRefs = { closed: useRef<HTMLDivElement>(null), open: useRef<HTMLDivElement>(null) };
  const lastSpill = useRef<Record<Kind, number>>({ closed: 0, open: 0 });
  const nextId = useRef(0);
  const [beans, setBeans] = useState<SpilledBean[]>([]);

  // Spilled beans are placed in pixels — clear them if the layout changes size.
  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    let width = el.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (el.offsetWidth !== width) {
        width = el.offsetWidth;
        setBeans([]);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fade out and drop the oldest beans once there are too many on the floor.
  useEffect(() => {
    const live = beans.filter((b) => !b.fading);
    if (live.length <= MAX_BEANS) return;
    const drop = new Set(live.slice(0, live.length - MAX_BEANS).map((b) => b.id));
    setBeans((all) => all.map((b) => (drop.has(b.id) ? { ...b, fading: true } : b)));
    const t = setTimeout(() => setBeans((all) => all.filter((b) => !drop.has(b.id))), 600);
    return () => clearTimeout(t);
  }, [beans]);

  const spill = useCallback(
    (kind: Kind) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const now = performance.now();
      if (now - lastSpill.current[kind] < 700) return;
      lastSpill.current[kind] = now;

      const scene = sceneRef.current;
      const slot = slotRefs[kind].current;
      const sway = swayRefs[kind].current;
      if (!scene || !slot || !sway) return;

      sway.animate(SWAY[kind], { duration: 950, easing: 'cubic-bezier(.3,.8,.4,1)' });

      const sr = scene.getBoundingClientRect();
      const br = slot.getBoundingClientRect();
      const k = br.width / W; // px per art unit
      const px = (ux: number, uy: number) => ({ x: br.left - sr.left + ux * k, y: br.top - sr.top + uy * k });
      const floorY = br.top - sr.top + FLOOR * k;
      const g = 1250 * k;
      // beans may roll past the sacks, across the photo column, but never off-screen
      const col = (scene.parentElement ?? scene).getBoundingClientRect();
      const minX = Math.max(8, col.left - 48) - sr.left;
      const maxX = Math.min(window.innerWidth - 8, col.right) - sr.left;

      const made: SpilledBean[] = [];
      const count = kind === 'open' ? Math.round(rand(9, 14)) : Math.round(rand(3, 5));
      for (let i = 0; i < count; i++) {
        let start: { x: number; y: number };
        let vx: number;
        let vy: number;
        if (kind === 'open') {
          const right = Math.random() < 0.7;
          const ux = right ? rand(165, 226) : rand(36, 92);
          start = px(ux, pileTop(ux) - 1);
          vx = (right ? rand(70, 250) : -rand(40, 150)) * k;
          vy = -rand(110, 250) * k;
        } else {
          start = px(rand(114, 146), rand(18, 40));
          vx = (Math.random() < 0.5 ? -1 : 1) * rand(40, 150) * k;
          vy = -rand(180, 300) * k;
        }
        const yLand = floorY + rand(-2, 9) * k;
        // keep the landing spot inside the scene so nothing pushes the page wider
        const tLand = (-vy + Math.sqrt(vy * vy + 2 * g * (yLand - start.y))) / g;
        const xLand = start.x + vx * tLand * 1.18;
        if (xLand > maxX) vx = (maxX - start.x) / (tLand * 1.18);
        if (xLand < minX) vx = (minX - start.x) / (tLand * 1.18);

        const spin = (Math.random() < 0.5 ? -1 : 1) * rand(360, 1000);
        const { frames, duration } = flightFrames(start.x, start.y, vx, vy, yLand, g, spin, rand(0, 360));
        made.push({
          id: nextId.current++,
          frames,
          duration,
          delay: 90 + i * rand(25, 55),
          w: 12.4 * k * rand(0.9, 1.12),
          tone: ROAST_TONES[Math.floor(Math.random() * ROAST_TONES.length)],
          crease: Math.random() < 0.6,
          fading: false,
        });
      }
      setBeans((all) => [...all, ...made]);
    },
    // refs are stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const sack = (kind: Kind) => (
    <div
      ref={slotRefs[kind]}
      data-sack={kind}
      className={cn('group/bag relative w-[54%] shrink-0', kind === 'open' && '-ml-[8%]')}
      onPointerEnter={() => spill(kind)}
      onFocus={() => spill(kind)}
    >
      <FloorLayer kind={kind} part="shadow" />
      <div className="relative transition-transform duration-500 ease-out-soft group-hover/bag:-translate-y-[1.5%]">
        <div ref={swayRefs[kind]} className="@container relative" style={{ transformOrigin: '50% 97%' }}>
          {kind === 'closed' ? <ClosedSackArt /> : <OpenSackArt />}
          <Stencil tag={kind === 'closed' ? tags[0] : tags[1]} tilt={kind === 'closed' ? -1.2 : 0.9} />
        </div>
      </div>
      <FloorLayer kind={kind} part="beans" />
    </div>
  );

  return (
    <div ref={sceneRef} data-jute-scene className={cn('relative', className)}>
      <JuteDefs />
      <div className="relative flex items-end">
        {sack('closed')}
        {sack('open')}
      </div>
      <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
        {beans.map((b) => (
          <FallingBean key={b.id} bean={b} />
        ))}
      </div>
    </div>
  );
}

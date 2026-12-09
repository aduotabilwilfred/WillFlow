import React, { useState } from 'react';

type Marker = 'circle' | 'square' | 'triangle';

/**
 * A single-series line chart with recessive grid, thin 2px line, ≥8px markers
 * and a hover/focus tooltip on each point. Each series has its own chart
 * (no dual axes); identity is carried by colour, dash and marker shape.
 */
export const LineChart: React.FC<{
  values: number[];
  labels: string[];
  color: string;
  dash?: string;
  marker: Marker;
  max?: number;
  ticks?: number[];
  legend: string;
  format?: (v: number) => string;
}> = ({ values, labels, color, dash, marker, max, ticks, legend, format = (v) => String(Math.round(v * 10) / 10) }) => {
  const [hover, setHover] = useState<number | null>(null);
  const W = 300;
  const H = 180;
  const pad = { l: 30, r: 10, t: 12, b: 26 };
  const top = max ?? Math.max(1, Math.ceil(Math.max(...values, 0) * 1.15));
  const yTicks = ticks ?? [0, top / 4, top / 2, (top * 3) / 4, top].map((v) => Math.round(v * 10) / 10);
  const x = (i: number) => pad.l + (values.length <= 1 ? (W - pad.l - pad.r) / 2 : (i / (values.length - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - Math.min(v, top) / top) * (H - pad.t - pad.b);
  const path = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');

  const mark = (cx: number, cy: number, i: number) => {
    const common = { fill: 'var(--surface)', stroke: color, strokeWidth: 2 };
    if (marker === 'square') return <rect key={i} x={cx - 4.5} y={cy - 4.5} width={9} height={9} {...common} />;
    if (marker === 'triangle') return <path key={i} d={`M${cx},${cy - 6} L${cx + 5.5},${cy + 4} L${cx - 5.5},${cy + 4} Z`} {...common} strokeLinejoin="round" />;
    return <circle key={i} cx={cx} cy={cy} r={4.5} {...common} />;
  };

  return (
    <figure className="relative m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${legend}: ${values.map((v, i) => `${labels[i]} ${format(v)}`).join(', ')}`}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} />
            <text x={pad.l - 8} y={y(t) + 3} textAnchor="end" fontSize={9} fill="var(--muted)">
              {t}
            </text>
          </g>
        ))}
        {labels.map((l, i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize={9} fill="var(--muted)">
            {l}
          </text>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="var(--muted)" strokeWidth={1} strokeDasharray="2 3" />}
        <path d={path} fill="none" stroke={color} strokeWidth={2} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round" />
        {values.map((v, i) => mark(x(i), y(v), i))}
        {values.map((v, i) => (
          <rect
            key={`hit-${i}`}
            x={x(i) - 12}
            y={pad.t}
            width={24}
            height={H - pad.t - pad.b}
            fill="transparent"
            tabIndex={0}
            aria-label={`${labels[i]}: ${format(v)}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            style={{ outline: 'none' }}
          />
        ))}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute z-10 rounded-xl border-2 border-outline bg-surface px-2.5 py-1 t-cap shadow-[var(--float)]"
          style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(values[hover]) / H) * 100}%`, transform: 'translate(-50%, -130%)', whiteSpace: 'nowrap' }}
          role="status"
        >
          Session {labels[hover]} · <b>{format(values[hover])}</b>
        </div>
      )}
      <figcaption className="mt-2 flex items-center gap-2 t-cap muted">
        <svg width="28" height="6" aria-hidden="true">
          <line x1="1" x2="27" y1="3" y2="3" stroke={color} strokeWidth={3} strokeDasharray={dash} strokeLinecap="round" />
        </svg>
        {legend}
      </figcaption>
    </figure>
  );
};

"use client";

import { formatEUR } from "@/lib/money";

export const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Linha suave do saldo por mês; o último ponto é o mês selecionado. */
export function BalanceChart({ points }: { points: { month: string; cents: number }[] }) {
  const W = 784;
  const H = 280;
  const L = 56;
  const B = 40;
  const T = 24;
  const vals = points.map((p) => p.cents / 100);
  const max = Math.max(100, ...vals);
  const min = Math.min(0, ...vals);
  const step = niceStep((max - min) / 4);
  const top = Math.ceil(max / step) * step;
  const bottom = Math.floor(min / step) * step;
  const x = (i: number) => L + 44 + (i * (W - L - 88)) / Math.max(1, points.length - 1);
  const y = (v: number) => T + ((top - v) * (H - T - B)) / (top - bottom || 1);
  const pts = vals.map((v, i) => [x(i), y(v)] as const);
  const path = pts.reduce((d, [px, py], i) => {
    if (i === 0) return `M${px},${py}`;
    const [qx, qy] = pts[i - 1];
    const cx = (qx + px) / 2;
    return `${d} C${cx},${qy} ${cx},${py} ${px},${py}`;
  }, "");
  const ticks = [];
  for (let v = bottom; v <= top; v += step) ticks.push(v);
  const last = pts[pts.length - 1];

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Saldo por mês">
      <defs>
        <linearGradient id="bal-line" x1="0" x2="1">
          <stop offset="0" stopColor="#FF8A5C" />
          <stop offset="1" stopColor="#FFD84D" />
        </linearGradient>
        <linearGradient id="bal-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FFE171" stopOpacity=".35" />
          <stop offset="1" stopColor="#FFE171" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((v) => (
        <g key={v}>
          <line className="grid-l" x1={L} x2={W - 8} y1={y(v)} y2={y(v)} />
          <text className="ax" x={0} y={y(v) + 4}>
            {v.toLocaleString("pt-PT", { useGrouping: "always" })}
          </text>
        </g>
      ))}
      {pts.length > 1 && <path d={`${path} L${last[0]},${y(bottom)} L${pts[0][0]},${y(bottom)} Z`} fill="url(#bal-fill)" />}
      <path d={path} fill="none" stroke="url(#bal-line)" strokeWidth={2.5} strokeLinecap="round" />
      {pts.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r={i === pts.length - 1 ? 5 : 4} fill={i === pts.length - 1 ? "var(--ink)" : "var(--surface)"} stroke={i === pts.length - 1 ? "var(--surface)" : "#FFB066"} strokeWidth={2} />
      ))}
      {points.map((p, i) => (
        <text key={p.month} className="ax" x={x(i)} y={H - 12} textAnchor="middle" style={i === points.length - 1 ? { fill: "var(--ink)", fontWeight: 500 } : undefined}>
          {MONTHS[Number(p.month.slice(5)) - 1]}
        </text>
      ))}
      {last && (
        <g transform={`translate(${Math.min(last[0], W - 64)},${last[1] < T + 40 ? last[1] + 32 : last[1] - 32})`}>
          <rect x={-56} y={-14} width={112} height={28} rx={14} fill="var(--ink)" />
          <text className="now-label" x={0} y={4} textAnchor="middle">
            {formatEUR(points[points.length - 1].cents)}
          </text>
        </g>
      )}
    </svg>
  );
}

function niceStep(raw: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

import { useState, useRef } from 'react';

interface TooltipState {
  x: number;
  y: number;
  content: string;
}

export function useTooltip() {
  const [tip, setTip] = useState<TooltipState | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const show = (e: React.MouseEvent, content: string) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    setTip({ x: e.clientX - rect.left, y: e.clientY - rect.top, content });
  };
  const hide = () => setTip(null);
  return { tip, ref, show, hide };
}

interface BarChartProps {
  data: { label: string; value: number; secondary?: number }[];
  height?: number;
  color?: string;
  secondaryColor?: string;
  formatValue?: (v: number) => string;
  showSecondary?: boolean;
}

export function BarChart({
  data,
  height = 220,
  color = '#1c66f2',
  secondaryColor = '#10b981',
  formatValue = (v) => v.toLocaleString(),
  showSecondary = false,
}: BarChartProps) {
  const { tip, ref, show, hide } = useTooltip();
  const max = Math.max(...data.map((d) => (showSecondary ? Math.max(d.value, d.secondary ?? 0) : d.value)), 1);
  const barW = 100 / data.length;
  return (
    <div className="relative" ref={ref}>
      <svg viewBox={`0 0 100 ${height / 2.2}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
        {data.map((d, i) => {
          const h = (d.value / max) * (height / 2.2 - 6);
          const h2 = ((d.secondary ?? 0) / max) * (height / 2.2 - 6);
          const x = i * barW + barW * 0.15;
          const w = barW * 0.7;
          return (
            <g key={i}>
              {showSecondary && (
                <rect
                  x={x}
                  y={height / 2.2 - h2}
                  width={w}
                  height={h2}
                  fill={secondaryColor}
                  opacity={0.55}
                  className="origin-bottom animate-grow-y"
                  style={{ transformOrigin: `${x + w / 2}px ${height / 2.2}px` }}
                />
              )}
              <rect
                x={x}
                y={height / 2.2 - h}
                width={w}
                height={h}
                fill={color}
                rx={0.5}
                className="origin-bottom animate-grow-y cursor-pointer transition-opacity hover:opacity-80"
                style={{ transformOrigin: `${x + w / 2}px ${height / 2.2}px`, animationDelay: `${i * 30}ms` }}
                onMouseEnter={(e) => show(e, `${d.label}: ${formatValue(d.value)}`)}
                onMouseMove={(e) => show(e, `${d.label}: ${formatValue(d.value)}`)}
                onMouseLeave={hide}
              />
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-1">
        {data.map((d, i) => (
          <div key={i} className="flex-1 min-w-0 text-center">
            <span className="text-[10px] text-ink-400 truncate block">{d.label}</span>
          </div>
        ))}
      </div>
      {tip && (
        <div className="chart-tooltip" style={{ left: tip.x, top: tip.y }}>
          {tip.content}
        </div>
      )}
    </div>
  );
}

interface LineChartProps {
  data: { label: string; value: number }[];
  height?: number;
  color?: string;
  formatValue?: (v: number) => string;
}

export function LineChart({ data, height = 220, color = '#1c66f2', formatValue = (v) => v.toFixed(2) }: LineChartProps) {
  const { tip, ref, show, hide } = useTooltip();
  if (data.length < 2) return null;
  const w = 100;
  const h = height / 2.2;
  const pad = 4;
  const max = Math.max(...data.map((d) => d.value));
  const min = Math.min(...data.map((d) => d.value));
  const span = max - min || 1;
  const pts = data.map((d, i) => {
    const x = pad + (i / (data.length - 1)) * (w - 2 * pad);
    const y = h - pad - ((d.value - min) / span) * (h - 2 * pad);
    return { x, y, d };
  });
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${path} L ${pts[pts.length - 1].x} ${h - pad} L ${pts[0].x} ${h - pad} Z`;
  return (
    <div className="relative" ref={ref}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
        <defs>
          <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.25} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#grad-${color.replace('#', '')})`} />
        <path d={path} fill="none" stroke={color} strokeWidth={0.6} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={1}
            fill={color}
            stroke="white"
            strokeWidth={0.3}
            className="cursor-pointer transition-all hover:r-1.5"
            onMouseEnter={(e) => show(e, `${p.d.label}: ${formatValue(p.d.value)}`)}
            onMouseMove={(e) => show(e, `${p.d.label}: ${formatValue(p.d.value)}`)}
            onMouseLeave={hide}
          />
        ))}
      </svg>
      <div className="mt-2 flex justify-between">
        {data.map((d, i) => (
          <span key={i} className="text-[10px] text-ink-400">
            {d.label}
          </span>
        ))}
      </div>
      {tip && (
        <div className="chart-tooltip" style={{ left: tip.x, top: tip.y }}>
          {tip.content}
        </div>
      )}
    </div>
  );
}

interface DonutProps {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}

export function Donut({ segments, size = 160, thickness = 22, centerLabel, centerValue }: DonutProps) {
  const total = segments.reduce((a, b) => a + b.value, 0) || 1;
  const radius = (size - thickness) / 2;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#eceef2" strokeWidth={thickness} />
          {segments.map((s, i) => {
            const len = (s.value / total) * circ;
            const el = (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={s.color}
                strokeWidth={thickness}
                strokeDasharray={`${len} ${circ - len}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                className="animate-grow-x"
                style={{ transformOrigin: 'center', animationDelay: `${i * 80}ms` }}
              />
            );
            offset += len;
            return el;
          })}
        </svg>
        {(centerLabel || centerValue) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {centerValue && <span className="text-2xl font-semibold text-ink-900">{centerValue}</span>}
            {centerLabel && <span className="text-xs text-ink-400">{centerLabel}</span>}
          </div>
        )}
      </div>
      <div className="space-y-2">
        {segments.map((s, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 rounded-sm" style={{ background: s.color }} />
            <span className="text-ink-600">{s.label}</span>
            <span className="ml-auto font-mono text-xs text-ink-400">
              {((s.value / total) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ROCChartProps {
  fpr: number[];
  tpr: number[];
  auc: number;
}

export function ROCChart({ fpr, tpr, auc }: ROCChartProps) {
  const { tip, ref, show, hide } = useTooltip();
  const w = 100, h = 100, pad = 5;
  const toX = (v: number) => pad + v * (w - 2 * pad);
  const toY = (v: number) => h - pad - v * (h - 2 * pad);
  const path = fpr.map((f, i) => `${i === 0 ? 'M' : 'L'} ${toX(f)} ${toY(tpr[i])}`).join(' ');
  return (
    <div className="relative" ref={ref}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full" style={{ height: 280 }}>
        <line x1={toX(0)} y1={toY(0)} x2={toX(1)} y2={toY(1)} stroke="rgb(var(--text-muted))" strokeWidth={0.3} strokeDasharray="1 1" />
        <path d={`${path} L ${toX(1)} ${toY(0)} L ${toX(0)} ${toY(0)} Z`} fill="rgba(28,102,242,0.1)" />
        <path d={path} fill="none" stroke="#1c66f2" strokeWidth={0.8} strokeLinejoin="round" />
        {fpr.map((f, i) => (
          <circle key={i} cx={toX(f)} cy={toY(tpr[i])} r={0.8} fill="#1c66f2" className="cursor-pointer"
            onMouseEnter={(e) => show(e, `FPR: ${f.toFixed(2)} · TPR: ${tpr[i].toFixed(2)}`)}
            onMouseMove={(e) => show(e, `FPR: ${f.toFixed(2)} · TPR: ${tpr[i].toFixed(2)}`)}
            onMouseLeave={hide}
          />
        ))}
      </svg>
      <div className="absolute top-2 right-3 rounded-md bg-brand-50 dark:bg-brand-900/30 px-2.5 py-1 text-xs font-mono font-semibold text-brand-700 dark:text-brand-400">
        AUC = {auc.toFixed(3)}
      </div>
      {tip && <div className="chart-tooltip" style={{ left: tip.x, top: tip.y }}>{tip.content}</div>}
    </div>
  );
}

interface PRChartProps {
  precision: number[];
  recall: number[];
  ap: number;
}

export function PRChart({ precision, recall, ap }: PRChartProps) {
  const { tip, ref, show, hide } = useTooltip();
  const w = 100, h = 100, pad = 5;
  const toX = (v: number) => pad + v * (w - 2 * pad);
  const toY = (v: number) => h - pad - v * (h - 2 * pad);
  const path = recall.map((r, i) => `${i === 0 ? 'M' : 'L'} ${toX(r)} ${toY(precision[i])}`).join(' ');
  return (
    <div className="relative" ref={ref}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full" style={{ height: 280 }}>
        <path d={`${path} L ${toX(1)} ${toY(0)} L ${toX(0)} ${toY(0)} Z`} fill="rgba(16,185,129,0.1)" />
        <path d={path} fill="none" stroke="#10b981" strokeWidth={0.8} strokeLinejoin="round" />
        {recall.map((r, i) => (
          <circle key={i} cx={toX(r)} cy={toY(precision[i])} r={0.8} fill="#10b981" className="cursor-pointer"
            onMouseEnter={(e) => show(e, `Recall: ${r.toFixed(2)} · Precision: ${precision[i].toFixed(2)}`)}
            onMouseMove={(e) => show(e, `Recall: ${r.toFixed(2)} · Precision: ${precision[i].toFixed(2)}`)}
            onMouseLeave={hide}
          />
        ))}
      </svg>
      <div className="absolute top-2 right-3 rounded-md bg-success-50 dark:bg-success-900/30 px-2.5 py-1 text-xs font-mono font-semibold text-success-700 dark:text-success-400">
        AP = {ap.toFixed(3)}
      </div>
      {tip && <div className="chart-tooltip" style={{ left: tip.x, top: tip.y }}>{tip.content}</div>}
    </div>
  );
}

interface ScatterProps {
  points: { x: number; y: number; label?: string; color?: string }[];
  xLabel?: string;
  yLabel?: string;
  height?: number;
}

export function ScatterChart({ points, xLabel, yLabel, height = 280 }: ScatterProps) {
  const { tip, ref, show, hide } = useTooltip();
  const w = 100, h = height / 2.8, pad = 5;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const xMin = Math.min(...xs), xMax = Math.max(...xs), yMin = Math.min(...ys), yMax = Math.max(...ys);
  const xSpan = xMax - xMin || 1, ySpan = yMax - yMin || 1;
  const toX = (v: number) => pad + ((v - xMin) / xSpan) * (w - 2 * pad);
  const toY = (v: number) => h - pad - ((v - yMin) / ySpan) * (h - 2 * pad);
  return (
    <div className="relative" ref={ref}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
        {points.map((p, i) => (
          <circle key={i} cx={toX(p.x)} cy={toY(p.y)} r={0.8} fill={p.color ?? '#1c66f2'} opacity={0.6} className="cursor-pointer"
            onMouseEnter={(e) => show(e, p.label ?? `${p.x.toFixed(2)}, ${p.y.toFixed(2)}`)}
            onMouseMove={(e) => show(e, p.label ?? `${p.x.toFixed(2)}, ${p.y.toFixed(2)}`)}
            onMouseLeave={hide}
          />
        ))}
      </svg>
      {xLabel && <div className="text-center text-[10px] text-[rgb(var(--text-muted))] mt-1">{xLabel}</div>}
      {yLabel && <div className="absolute left-0 top-1/2 -rotate-90 text-[10px] text-[rgb(var(--text-muted))] origin-center">{yLabel}</div>}
      {tip && <div className="chart-tooltip" style={{ left: tip.x, top: tip.y }}>{tip.content}</div>}
    </div>
  );
}

interface GaugeProps {
  value: number; // 0..1
  label: string;
  color?: string;
  size?: number;
}

export function Gauge({ value, label, color = '#1c66f2', size = 140 }: GaugeProps) {
  const radius = (size - 16) / 2;
  const circ = Math.PI * radius; // half circle
  const offset = circ * (1 - Math.max(0, Math.min(1, value)));
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size / 2 + 20 }}>
        <svg width={size} height={size / 2 + 20} viewBox={`0 0 ${size} ${size / 2 + 20}`}>
          <path d={`M ${size / 2 - radius} ${size / 2} A ${radius} ${radius} 0 0 1 ${size / 2 + radius} ${size / 2}`}
            fill="none" stroke="rgb(var(--border-base))" strokeWidth={8} strokeLinecap="round" />
          <path d={`M ${size / 2 - radius} ${size / 2} A ${radius} ${radius} 0 0 1 ${size / 2 + radius} ${size / 2}`}
            fill="none" stroke={color} strokeWidth={8} strokeLinecap="round"
            strokeDasharray={`${circ} ${circ}`} strokeDashoffset={offset}
            className="transition-all duration-700" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
          <span className="text-2xl font-semibold font-mono text-[rgb(var(--text-primary))]">{(value * 100).toFixed(1)}%</span>
        </div>
      </div>
      <span className="text-xs text-[rgb(var(--text-muted))] mt-1">{label}</span>
    </div>
  );
}

interface StackedBarProps {
  data: { label: string; segments: { value: number; color: string }[] }[];
  height?: number;
}

export function StackedBarChart({ data, height = 220 }: StackedBarProps) {
  const { tip, ref, show, hide } = useTooltip();
  const max = Math.max(...data.map((d) => d.segments.reduce((a, s) => a + s.value, 0)), 1);
  const barW = 100 / data.length;
  return (
    <div className="relative" ref={ref}>
      <svg viewBox={`0 0 100 ${height / 2.2}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
        {data.map((d, i) => {
          let y = height / 2.2;
          return d.segments.map((s, si) => {
            const h = (s.value / max) * (height / 2.2 - 4);
            y -= h;
            const x = i * barW + barW * 0.15;
            const w = barW * 0.7;
            return (
              <rect key={`${i}-${si}`} x={x} y={y} width={w} height={h} fill={s.color} rx={si === d.segments.length - 1 ? 0.5 : 0}
                className="cursor-pointer transition-opacity hover:opacity-80"
                onMouseEnter={(e) => show(e, `${d.label}: ${s.value.toLocaleString()}`)}
                onMouseMove={(e) => show(e, `${d.label}: ${s.value.toLocaleString()}`)}
                onMouseLeave={hide}
              />
            );
          });
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-1">
        {data.map((d, i) => (
          <div key={i} className="flex-1 min-w-0 text-center">
            <span className="text-[10px] text-[rgb(var(--text-muted))] truncate block">{d.label}</span>
          </div>
        ))}
      </div>
      {tip && <div className="chart-tooltip" style={{ left: tip.x, top: tip.y }}>{tip.content}</div>}
    </div>
  );
}

interface HeatmapProps {
  rows: string[];
  cols: string[];
  values: number[][]; // [row][col] in 0..1
  colLabel?: string;
}

export function Heatmap({ rows, cols, values, colLabel = '' }: HeatmapProps) {
  const color = (v: number) => {
    const t = Math.max(0, Math.min(1, v));
    const r = Math.round(233 + (28 - 233) * t);
    const g = Math.round(240 + (102 - 240) * t);
    const b = Math.round(255 + (242 - 255) * t);
    return `rgb(${r}, ${g}, ${b})`;
  };
  return (
    <div className="overflow-x-auto">
      <div className="inline-grid gap-1" style={{ gridTemplateColumns: `120px repeat(${cols.length}, minmax(48px, 1fr))` }}>
        <div />
        {cols.map((c) => (
          <div key={c} className="text-center text-[10px] font-medium text-ink-400 uppercase tracking-wide pb-1">
            {c}
          </div>
        ))}
        {rows.map((r, ri) => (
          <>
            <div key={`r-${r}`} className="text-right text-xs text-ink-500 pr-2 flex items-center justify-end">
              {r}
            </div>
            {cols.map((c, ci) => (
              <div
                key={`${r}-${c}`}
                className="h-9 rounded text-[10px] flex items-center justify-center font-mono text-ink-700 transition-transform hover:scale-105 cursor-default"
                style={{ background: color(values[ri][ci]) }}
                title={`${r} / ${c}: ${(values[ri][ci] * 100).toFixed(1)}%`}
              >
                {(values[ri][ci] * 100).toFixed(0)}
              </div>
            ))}
          </>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[10px] text-ink-400">
        <span>{colLabel}</span>
        <div className="h-2 flex-1 max-w-[200px] rounded-full" style={{ background: 'linear-gradient(to right, rgb(233,240,255), rgb(28,102,242))' }} />
        <span>high subscription rate</span>
      </div>
    </div>
  );
}

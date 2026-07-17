import { useState } from 'react';
import type { BankRecord } from '../lib/parse';
import { CATEGORICAL_FIELDS, FIELD_LABELS, formatInt, formatPct, valueCounts } from '../lib/stats';
import { Card } from './Card';
import { ExportMenu } from './ui/ExportMenu';

interface SegmentsProps {
  records: BankRecord[];
}

export function Segments({ records }: SegmentsProps) {
  const [rowField, setRowField] = useState<keyof BankRecord>('job');
  const [colField, setColField] = useState<keyof BankRecord>('month');
  const [metric, setMetric] = useState<'rate' | 'count'>('rate');

  const rowEntries = valueCounts(records, rowField);
  const colEntries = valueCounts(records, colField);

  const cells: { row: string; col: string; count: number; yes: number; rate: number }[] = [];
  for (const r of rowEntries) {
    for (const c of colEntries) {
      const subset = records.filter((rec) => String(rec[rowField]) === r.key && String(rec[colField]) === c.key);
      const yes = subset.filter((s) => s.y === 'yes').length;
      cells.push({ row: r.key, col: c.key, count: subset.length, yes, rate: subset.length ? yes / subset.length : 0 });
    }
  }

  const maxCount = Math.max(...cells.map((c) => c.count), 1);
  const color = (cell: (typeof cells)[number]) => {
    const v = metric === 'rate' ? cell.rate : cell.count / maxCount;
    const t = Math.max(0, Math.min(1, v));
    const r = Math.round(238 + (28 - 238) * t);
    const g = Math.round(246 + (102 - 246) * t);
    const b = Math.round(255 + (242 - 255) * t);
    return `rgb(${r}, ${g}, ${b})`;
  };

  const topSegments = [...cells].filter((c) => c.count >= 30).sort((a, b) => b.rate - a.rate).slice(0, 10);

  const exportRows = cells.map((c) => ({
    row: c.row,
    column: c.col,
    count: c.count,
    subscriptions: c.yes,
    conversion_rate: formatPct(c.rate),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))]">Segment Explorer</h2>
        <p className="text-sm text-[rgb(var(--text-muted))] mt-1">
          Cross-tabulate any two categorical features to uncover high-converting segments.
        </p>
      </div>

      <Card title="Cross-Tab Controls" subtitle="Pick dimensions and metric">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 block">Rows</label>
            <select value={rowField} onChange={(e) => setRowField(e.target.value as keyof BankRecord)}
              className="w-full rounded-lg border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-primary))] px-3 py-2 text-sm text-[rgb(var(--text-primary))] focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition">
              {CATEGORICAL_FIELDS.map((f) => <option key={f} value={f}>{FIELD_LABELS[f]}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 block">Columns</label>
            <select value={colField} onChange={(e) => setColField(e.target.value as keyof BankRecord)}
              className="w-full rounded-lg border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-primary))] px-3 py-2 text-sm text-[rgb(var(--text-primary))] focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition">
              {CATEGORICAL_FIELDS.map((f) => <option key={f} value={f}>{FIELD_LABELS[f]}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 block">Metric</label>
            <div className="flex rounded-lg border border-[rgb(var(--border-base))] overflow-hidden">
              <button onClick={() => setMetric('rate')} className={`flex-1 px-3 py-2 text-sm font-medium transition ${metric === 'rate' ? 'bg-brand-600 text-white' : 'bg-[rgb(var(--bg-primary))] text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))]'}`}>Subscription Rate</button>
              <button onClick={() => setMetric('count')} className={`flex-1 px-3 py-2 text-sm font-medium transition ${metric === 'count' ? 'bg-brand-600 text-white' : 'bg-[rgb(var(--bg-primary))] text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))]'}`}>Volume</button>
            </div>
          </div>
        </div>
      </Card>

      <Card title={`${FIELD_LABELS[rowField]} × ${FIELD_LABELS[colField]}`} subtitle={metric === 'rate' ? 'Subscription rate per cell (darker = higher conversion)' : 'Contact volume per cell'}
        action={<ExportMenu rows={exportRows} filename="crosstab" />}
      >
        <div className="overflow-x-auto">
          <div className="inline-grid gap-1" style={{ gridTemplateColumns: `140px repeat(${colEntries.length}, minmax(52px, 1fr))` }}>
            <div />
            {colEntries.map((c) => (
              <div key={c.key} className="text-center text-[10px] font-medium text-[rgb(var(--text-muted))] uppercase tracking-wide pb-1.5 capitalize">{c.key}</div>
            ))}
            {rowEntries.map((r) => (
              <div key={`row-${r.key}`} className="contents">
                <div className="text-right text-xs text-[rgb(var(--text-secondary))] pr-2 flex items-center justify-end capitalize">{r.key}</div>
                {colEntries.map((c) => {
                  const cell = cells.find((x) => x.row === r.key && x.col === c.key)!;
                  const display = metric === 'rate' ? formatPct(cell.rate) : formatInt(cell.count);
                  const dim = cell.count === 0;
                  return (
                    <div key={`${r.key}-${c.key}`} className={`h-10 rounded text-[10px] flex flex-col items-center justify-center font-mono transition-transform hover:scale-105 cursor-default ${dim ? 'text-[rgb(var(--text-muted))]' : 'text-[rgb(var(--text-primary))]'}`}
                      style={{ background: dim ? 'rgb(var(--border-base))' : color(cell) }}
                      title={`${r.key} / ${c.key}: ${formatInt(cell.count)} contacts, ${formatPct(cell.rate)} subscribed`}>
                      <span className="font-semibold">{display}</span>
                      <span className="text-[8px] text-[rgb(var(--text-muted))]">{cell.count}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card title="Top 10 High-Conversion Segments" subtitle="Ranked by subscription rate (min 30 contacts for reliability)">
        <div className="space-y-2">
          {topSegments.map((s, i) => {
            const maxRate = topSegments[0].rate;
            return (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs font-mono text-[rgb(var(--text-muted))] w-6">#{i + 1}</span>
                <span className="text-xs text-[rgb(var(--text-primary))] w-32 truncate capitalize text-right">{s.row}</span>
                <span className="text-[rgb(var(--text-muted))] text-xs">×</span>
                <span className="text-xs text-[rgb(var(--text-primary))] w-24 truncate capitalize">{s.col}</span>
                <div className="flex-1 h-6 bg-[rgb(var(--border-base))] bg-opacity-50 rounded-md overflow-hidden relative">
                  <div className="h-full rounded-md bg-gradient-to-r from-success-400 to-success-600 animate-grow-x origin-left" style={{ width: `${(s.rate / maxRate) * 100}%` }} />
                  <span className="absolute inset-0 flex items-center px-2 text-[10px] font-mono text-[rgb(var(--text-secondary))]">
                    {formatPct(s.rate)} · {formatInt(s.yes)} of {formatInt(s.count)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

import { useState } from 'react';
import type { BankRecord } from '../lib/parse';
import {
  CATEGORICAL_FIELDS,
  FIELD_LABELS,
  NUMERIC_FIELDS,
  formatInt,
  formatPct,
  histogram,
  mean,
  pearson,
  stdDev,
  valueCounts,
} from '../lib/stats';
import { Card } from './Card';
import { BarChart } from './Charts';

interface EDAProps {
  records: BankRecord[];
}

export function EDA({ records }: EDAProps) {
  const [numField, setNumField] = useState<keyof BankRecord>('age');
  const [catField, setCatField] = useState<keyof BankRecord>('job');

  const bins = histogram(records, numField, 12);
  const catCounts = valueCounts(records, catField);

  const numSummary = NUMERIC_FIELDS.map((f) => {
    const vals = records.map((r) => Number(r[f]));
    return {
      field: f,
      label: FIELD_LABELS[f],
      mean: mean(vals),
      std: stdDev(vals),
      min: Math.min(...vals),
      max: Math.max(...vals),
    };
  });

  const yNum = records.map((r) => (r.y === 'yes' ? 1 : 0));
  const correlations = NUMERIC_FIELDS.map((f) => ({
    field: f,
    label: FIELD_LABELS[f],
    r: pearson(records.map((r) => Number(r[f])), yNum),
  })).sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

  const corrMatrix = NUMERIC_FIELDS.map((fa) =>
    NUMERIC_FIELDS.map((fb) => pearson(records.map((r) => Number(r[fa])), records.map((r) => Number(r[fb]))))
  );
  const corrColors = (v: number) => {
    const t = Math.abs(v);
    if (v >= 0) {
      const r = Math.round(255 - (255 - 28) * t);
      const g = Math.round(255 - (255 - 102) * t);
      const b = Math.round(255 - (255 - 242) * t);
      return `rgb(${r}, ${g}, ${b})`;
    }
    const r = Math.round(255 - (255 - 239) * t);
    const g = Math.round(255 - (255 - 68) * t);
    const b = Math.round(255 - (255 - 68) * t);
    return `rgb(${r}, ${g}, ${b})`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))]">Exploratory Data Analysis</h2>
        <p className="text-sm text-[rgb(var(--text-muted))] mt-1">
          Distributions, descriptive statistics, and correlations across all 20 input features.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Numeric Distribution" subtitle={`Histogram of ${FIELD_LABELS[numField]}`}>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {NUMERIC_FIELDS.map((f) => (
              <button
                key={f}
                onClick={() => setNumField(f)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  numField === f ? 'bg-brand-600 text-white' : 'bg-[rgb(var(--border-base))] bg-opacity-50 text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))]'
                }`}
              >
                {FIELD_LABELS[f]}
              </button>
            ))}
          </div>
          <BarChart
            data={bins.map((b) => ({ label: b.label, value: b.count, secondary: b.yes }))}
            height={220}
            showSecondary
            formatValue={(v) => `${formatInt(v)} clients`}
          />
          <div className="mt-3 flex items-center gap-4 text-xs text-[rgb(var(--text-muted))]">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-600" /> All</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-success-500" /> Subscribed</span>
          </div>
        </Card>

        <Card title="Categorical Breakdown" subtitle={`Subscription rate by ${FIELD_LABELS[catField]}`}>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {CATEGORICAL_FIELDS.map((f) => (
              <button
                key={f}
                onClick={() => setCatField(f)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  catField === f ? 'bg-brand-600 text-white' : 'bg-[rgb(var(--border-base))] bg-opacity-50 text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))]'
                }`}
              >
                {FIELD_LABELS[f]}
              </button>
            ))}
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-2">
            {catCounts.map((c) => {
              const maxRate = Math.max(...catCounts.map((x) => x.rate));
              return (
                <div key={c.key} className="flex items-center gap-3">
                  <span className="text-xs text-[rgb(var(--text-secondary))] w-28 truncate capitalize text-right">{c.key}</span>
                  <div className="flex-1 h-6 bg-[rgb(var(--border-base))] bg-opacity-50 rounded-md overflow-hidden relative">
                    <div className="h-full rounded-md bg-gradient-to-r from-accent-400 to-success-500 animate-grow-x origin-left" style={{ width: `${(c.rate / maxRate) * 100}%` }} />
                    <span className="absolute inset-0 flex items-center px-2 text-[10px] font-mono text-[rgb(var(--text-secondary))]">
                      {formatPct(c.rate)} · {formatInt(c.count)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card title="Numeric Feature Summary" subtitle="Descriptive statistics for all 10 numeric attributes">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border-base))] text-left text-xs text-[rgb(var(--text-muted))] uppercase tracking-wide">
                <th className="py-2 pr-4 font-medium">Feature</th>
                <th className="py-2 px-4 font-medium text-right">Mean</th>
                <th className="py-2 px-4 font-medium text-right">Std Dev</th>
                <th className="py-2 px-4 font-medium text-right">Min</th>
                <th className="py-2 px-4 font-medium text-right">Max</th>
                <th className="py-2 px-4 font-medium text-right">Range</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs">
              {numSummary.map((s) => (
                <tr key={s.field} className="border-b border-[rgb(var(--border-base))] border-opacity-30 hover:bg-[rgb(var(--border-base))] hover:bg-opacity-30 transition-colors">
                  <td className="py-2 pr-4 font-sans text-[rgb(var(--text-primary))]">{s.label}</td>
                  <td className="py-2 px-4 text-right text-[rgb(var(--text-secondary))]">{s.mean.toFixed(2)}</td>
                  <td className="py-2 px-4 text-right text-[rgb(var(--text-muted))]">{s.std.toFixed(2)}</td>
                  <td className="py-2 px-4 text-right text-[rgb(var(--text-muted))]">{s.min.toFixed(2)}</td>
                  <td className="py-2 px-4 text-right text-[rgb(var(--text-muted))]">{s.max.toFixed(2)}</td>
                  <td className="py-2 px-4 text-right text-[rgb(var(--text-muted))]">{(s.max - s.min).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Feature → Target Correlation" subtitle="Pearson r vs subscription (y)" className="lg:col-span-1">
          <div className="space-y-2.5">
            {correlations.map((c) => (
              <div key={c.field} className="flex items-center gap-2">
                <span className="text-xs text-[rgb(var(--text-secondary))] w-36 truncate text-right">{c.label}</span>
                <div className="flex-1 h-3 bg-[rgb(var(--border-base))] bg-opacity-50 rounded-full relative overflow-hidden">
                  <div className="absolute top-0 bottom-0 left-1/2 w-px bg-[rgb(var(--text-muted))]" />
                  <div className="absolute top-0 bottom-0 rounded-full" style={{ background: c.r >= 0 ? '#1c66f2' : '#ef4444', left: c.r >= 0 ? '50%' : `${50 + c.r * 50}%`, width: `${Math.abs(c.r) * 50}%` }} />
                </div>
                <span className="text-xs font-mono text-[rgb(var(--text-muted))] w-12 text-right">{c.r.toFixed(3)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Correlation Matrix" subtitle="Pearson correlation across numeric features" className="lg:col-span-2">
          <div className="overflow-x-auto">
            <div className="inline-grid gap-1" style={{ gridTemplateColumns: `100px repeat(${NUMERIC_FIELDS.length}, minmax(42px, 1fr))` }}>
              <div />
              {NUMERIC_FIELDS.map((f) => (
                <div key={f} className="text-center text-[9px] font-medium text-[rgb(var(--text-muted))] uppercase tracking-wide pb-1 truncate" title={FIELD_LABELS[f]}>
                  {FIELD_LABELS[f].slice(0, 6)}
                </div>
              ))}
              {NUMERIC_FIELDS.map((fa, ri) => (
                <div key={`row-${fa}`} className="contents">
                  <div className="text-right text-[10px] text-[rgb(var(--text-muted))] pr-2 flex items-center justify-end truncate" title={FIELD_LABELS[fa]}>
                    {FIELD_LABELS[fa].slice(0, 12)}
                  </div>
                  {NUMERIC_FIELDS.map((fb, ci) => {
                    const v = corrMatrix[ri][ci];
                    return (
                      <div
                        key={`${fa}-${fb}`}
                        className="h-8 rounded text-[9px] flex items-center justify-center font-mono text-[rgb(var(--text-secondary))] transition-transform hover:scale-110 cursor-default"
                        style={{ background: corrColors(v) }}
                        title={`${FIELD_LABELS[fa]} × ${FIELD_LABELS[fb]}: ${v.toFixed(3)}`}
                      >
                        {v.toFixed(2)}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-[10px] text-[rgb(var(--text-muted))]">
            <span>neg</span>
            <div className="h-2 flex-1 max-w-[180px] rounded-full" style={{ background: 'linear-gradient(to right, rgb(239,68,68), rgb(255,255,255), rgb(28,102,242))' }} />
            <span>pos</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

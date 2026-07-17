import { useMemo, useState } from 'react';
import { Users2, RefreshCw } from 'lucide-react';
import type { BankRecord } from '../lib/parse';
import { kMeans, describeCluster } from '../lib/clustering';
import { formatInt, formatPct, FIELD_LABELS } from '../lib/stats';
import { Card, KPICard } from './Card';
import { ScatterChart, Donut } from './Charts';
import { ExportMenu } from './ui/ExportMenu';

export function Segmentation({ records }: { records: BankRecord[] }) {
  const [k, setK] = useState(4);
  const [seed, setSeed] = useState(0);

  const result = useMemo(() => kMeans(records, k, 50), [records, k, seed]);

  const scatterPoints = useMemo(() => {
    // Use first two features for 2D viz (age vs duration)
    return records.slice(0, 2000).map((r, i) => {
      const cluster = result.labels[i];
      const colors = ['#1c66f2', '#10b981', '#f59e0b', '#ef4444', '#0fb9ab', '#8b5cf6', '#ec4899', '#14b8a6'];
      return {
        x: r.age,
        y: r.duration,
        color: colors[cluster % colors.length],
        label: `Age ${r.age}, Duration ${r.duration}s → ${result.clusters[cluster]?.label}`,
      };
    });
  }, [records, result]);

  const donutSegments = result.clusters.map((c, i) => ({
    label: c.label,
    value: c.size,
    color: ['#1c66f2', '#10b981', '#f59e0b', '#ef4444', '#0fb9ab', '#8b5cf6', '#ec4899', '#14b8a6'][i % 8],
  }));

  const exportData = result.clusters.map((c) => {
    const desc = describeCluster(c, records, result.features);
    const row: Record<string, unknown> = {
      segment: c.label,
      size: c.size,
      subscription_rate: formatPct(c.subscriptionRate),
    };
    for (const [feat, val] of Object.entries(desc)) {
      row[feat] = val.label;
    }
    return row;
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))] flex items-center gap-2">
          <Users2 className="h-5 w-5 text-brand-600" />
          Customer Segmentation
        </h2>
        <p className="text-sm text-[rgb(var(--text-muted))] mt-1">
          K-means clustering on demographic and economic features to identify customer segments.
        </p>
      </div>

      <Card title="Clustering Controls" subtitle="Adjust the number of segments">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex-1 min-w-[200px]">
            <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-2 flex justify-between">
              <span>Number of Segments (k)</span>
              <span className="font-mono text-brand-600">{k}</span>
            </label>
            <input type="range" min={2} max={8} value={k} onChange={(e) => setK(Number(e.target.value))} className="w-full" />
          </div>
          <button
            onClick={() => setSeed((s) => s + 1)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[rgb(var(--border-base))] text-sm font-medium text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))] transition"
          >
            <RefreshCw className="h-4 w-4" /> Re-run
          </button>
          <ExportMenu rows={exportData} filename="customer_segments" label="Export Segments" />
          <div className="text-xs text-[rgb(var(--text-muted))]">
            Converged in <span className="font-mono text-[rgb(var(--text-secondary))]">{result.iterations}</span> iterations
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {result.clusters.map((c, i) => (
          <KPICard
            key={c.label}
            label={c.label}
            value={formatInt(c.size)}
            delta={`${formatPct(c.subscriptionRate)} subscribed`}
            trend={c.subscriptionRate > 0.15 ? 'up' : c.subscriptionRate < 0.08 ? 'down' : 'neutral'}
            icon={<span className="h-5 w-5 rounded-full" style={{ background: donutSegments[i].color }} />}
            accent={['brand', 'success', 'warning', 'danger', 'accent', 'ink', 'brand', 'success'][i % 8]}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Segment Distribution" subtitle="Proportion of clients in each cluster">
          <Donut segments={donutSegments} centerValue={String(k)} centerLabel="segments" />
        </Card>

        <Card title="Segment Scatter Plot" subtitle="Age vs call duration, colored by segment (sample of 2000)" className="lg:col-span-2">
          <ScatterChart points={scatterPoints} xLabel="Age" yLabel="Call Duration (s)" height={300} />
        </Card>
      </div>

      <Card title="Segment Profiles" subtitle="Average characteristics of each customer segment">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border-base))] text-left text-xs text-[rgb(var(--text-muted))] uppercase tracking-wide">
                <th className="py-2 pr-4 font-medium">Segment</th>
                <th className="py-2 px-4 font-medium text-right">Size</th>
                <th className="py-2 px-4 font-medium text-right">Subscription Rate</th>
                {result.features.map((f) => (
                  <th key={f} className="py-2 px-4 font-medium text-right">{FIELD_LABELS[f as keyof BankRecord] ?? f}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.clusters.map((c, i) => {
                const desc = describeCluster(c, records, result.features);
                return (
                  <tr key={c.label} className="border-b border-[rgb(var(--border-base))] border-opacity-30 hover:bg-[rgb(var(--border-base))] hover:bg-opacity-30 transition">
                    <td className="py-2.5 pr-4">
                      <span className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ background: donutSegments[i].color }} />
                        <span className="font-medium text-[rgb(var(--text-primary))]">{c.label}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-[rgb(var(--text-secondary))]">{formatInt(c.size)}</td>
                    <td className="py-2.5 px-4 text-right">
                      <span className={`font-mono text-xs px-2 py-0.5 rounded ${c.subscriptionRate > 0.15 ? 'bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-400' : c.subscriptionRate < 0.08 ? 'bg-danger-100 text-danger-700 dark:bg-danger-900/30 dark:text-danger-400' : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400'}`}>
                        {formatPct(c.subscriptionRate)}
                      </span>
                    </td>
                    {result.features.map((f) => (
                      <td key={f} className="py-2.5 px-4 text-right text-xs text-[rgb(var(--text-secondary))]">
                        {desc[f]?.label}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

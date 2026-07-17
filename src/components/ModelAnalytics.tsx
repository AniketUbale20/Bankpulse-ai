import { useMemo, useState } from 'react';
import { BarChart3, Target, TrendingUp } from 'lucide-react';
import type { BankRecord } from '../lib/parse';
import { trainModel, predict, evaluateModel } from '../lib/model';
import {
  computeROC,
  computePR,
  mutualInfoImportance,
  predictStump,
  metricsFromProbs,
  type ModelComparison,
} from '../lib/advancedModel';
import { NUMERIC_FIELDS, formatPct, formatInt } from '../lib/stats';
import { Card, KPICard } from './Card';
import { ROCChart, PRChart, Gauge } from './Charts';
import { ExportMenu } from './ui/ExportMenu';

interface ModelAnalyticsProps {
  records: BankRecord[];
}

export function ModelAnalytics({ records }: ModelAnalyticsProps) {
  const [threshold, setThreshold] = useState(0.5);

  const model = useMemo(() => trainModel(records), [records]);
  const metrics = useMemo(() => evaluateModel(records, model), [records, model]);

  const probs = useMemo(() => {
    return records.map((r) => {
      const res = predict(
        {
          age: r.age, job: r.job, education: r.education, contact: r.contact,
          month: r.month, duration: r.duration, campaign: r.campaign,
          previous: r.previous, poutcome: r.poutcome, euribor3m: r.euribor3m,
        },
        model
      );
      return { p: res.probability, y: r.y === 'yes' ? 1 : 0 };
    });
  }, [records, model]);

  const roc = useMemo(() => computeROC(probs), [probs]);
  const pr = useMemo(() => computePR(probs), [probs]);

  const stumpProbs = useMemo(() => predictStump(records), [records]);
  const stumpMetrics = useMemo(() => metricsFromProbs(stumpProbs), [stumpProbs]);

  const featureImp = useMemo(() => mutualInfoImportance(records, [...NUMERIC_FIELDS] as unknown as string[]), [records]);

  const comparison: ModelComparison[] = [
    { name: 'Logistic (rate-based)', ...metrics, color: '#1c66f2' },
    { name: 'Decision Stump', ...stumpMetrics, color: '#f59e0b' },
  ];

  const thresholdMetrics = useMemo(() => metricsFromProbs(probs, threshold), [probs, threshold]);

  const maxImp = Math.max(...featureImp.map((f) => f.importance), 0.001);

  const exportImportance = featureImp.map((f) => ({ feature: f.label, importance: f.importance.toFixed(4), direction: f.direction }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))] flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-brand-600" />
          Model Analytics
        </h2>
        <p className="text-sm text-[rgb(var(--text-muted))] mt-1">
          ROC curve, precision-recall, feature importance, and model comparison.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KPICard label="Accuracy" value={formatPct(metrics.accuracy)} icon={<Target className="h-5 w-5 text-brand-600" />} accent="brand" />
        <KPICard label="Precision" value={formatPct(metrics.precision)} icon={<Target className="h-5 w-5 text-accent-600" />} accent="accent" />
        <KPICard label="Recall" value={formatPct(metrics.recall)} icon={<Target className="h-5 w-5 text-success-600" />} accent="success" />
        <KPICard label="F1 Score" value={metrics.f1.toFixed(3)} icon={<Target className="h-5 w-5 text-warning-600" />} accent="warning" />
        <KPICard label="AUC-ROC" value={metrics.auc.toFixed(3)} icon={<TrendingUp className="h-5 w-5 text-brand-600" />} accent="brand" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="ROC Curve" subtitle="Receiver Operating Characteristic — model discrimination power">
          <ROCChart fpr={roc.fpr} tpr={roc.tpr} auc={roc.auc} />
          <div className="mt-3 flex justify-between text-[10px] text-[rgb(var(--text-muted))]">
            <span>FPR: 0.0</span><span>FPR: 0.5</span><span>FPR: 1.0</span>
          </div>
        </Card>

        <Card title="Precision-Recall Curve" subtitle="Useful for imbalanced datasets like this one (11% positive)">
          <PRChart precision={pr.precision} recall={pr.recall} ap={pr.ap} />
          <div className="mt-3 flex justify-between text-[10px] text-[rgb(var(--text-muted))]">
            <span>Recall: 0.0</span><span>Recall: 0.5</span><span>Recall: 1.0</span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Feature Importance" subtitle="Mutual information between features and subscription" className="lg:col-span-2"
          action={<ExportMenu rows={exportImportance} filename="feature_importance" label="Export" />}
        >
          <div className="space-y-2.5">
            {featureImp.map((f) => (
              <div key={f.feature} className="flex items-center gap-3">
                <span className="text-xs text-[rgb(var(--text-secondary))] w-36 truncate text-right">{f.label}</span>
                <div className="flex-1 h-5 bg-[rgb(var(--border-base))] bg-opacity-50 rounded-md relative overflow-hidden">
                  <div
                    className="h-full rounded-md animate-grow-x origin-left transition-all"
                    style={{
                      width: `${(f.importance / maxImp) * 100}%`,
                      background: f.direction === 'positive' ? 'linear-gradient(to right, #1c66f2, #3385fc)' : 'linear-gradient(to right, #ef4444, #f87171)',
                    }}
                  />
                </div>
                <span className="text-xs font-mono text-[rgb(var(--text-muted))] w-16 text-right">{f.importance.toFixed(4)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Model Performance" subtitle="Gauge summary">
          <div className="grid grid-cols-2 gap-4">
            <Gauge value={metrics.accuracy} label="Accuracy" color="#1c66f2" />
            <Gauge value={metrics.auc} label="AUC-ROC" color="#10b981" />
            <Gauge value={metrics.precision} label="Precision" color="#0fb9ab" />
            <Gauge value={metrics.recall} label="Recall" color="#f59e0b" />
          </div>
        </Card>
      </div>

      <Card title="Model Comparison" subtitle="Logistic model vs decision stump baseline">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border-base))] text-left text-xs text-[rgb(var(--text-muted))] uppercase tracking-wide">
                <th className="py-2 pr-4 font-medium">Model</th>
                <th className="py-2 px-4 font-medium text-right">Accuracy</th>
                <th className="py-2 px-4 font-medium text-right">Precision</th>
                <th className="py-2 px-4 font-medium text-right">Recall</th>
                <th className="py-2 px-4 font-medium text-right">F1</th>
                <th className="py-2 px-4 font-medium text-right">AUC</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs">
              {comparison.map((m) => (
                <tr key={m.name} className="border-b border-[rgb(var(--border-base))] border-opacity-30 hover:bg-[rgb(var(--border-base))] hover:bg-opacity-30 transition">
                  <td className="py-2.5 pr-4 font-sans text-[rgb(var(--text-primary))]">
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} />
                      {m.name}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right text-[rgb(var(--text-secondary))]">{formatPct(m.accuracy)}</td>
                  <td className="py-2.5 px-4 text-right text-[rgb(var(--text-secondary))]">{formatPct(m.precision)}</td>
                  <td className="py-2.5 px-4 text-right text-[rgb(var(--text-secondary))]">{formatPct(m.recall)}</td>
                  <td className="py-2.5 px-4 text-right text-[rgb(var(--text-secondary))]">{m.f1.toFixed(3)}</td>
                  <td className="py-2.5 px-4 text-right text-[rgb(var(--text-secondary))]">{m.auc.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Threshold Tuning" subtitle="Adjust decision threshold and see live metrics">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-2 flex justify-between">
              <span>Decision Threshold</span>
              <span className="font-mono text-brand-600">{threshold.toFixed(2)}</span>
            </label>
            <input type="range" min={0.05} max={0.95} step={0.01} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="w-full" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-brand-50 dark:bg-brand-900/20 p-3 text-center">
                <div className="text-[10px] text-brand-600 font-medium">Accuracy</div>
                <div className="text-lg font-semibold font-mono text-brand-700 dark:text-brand-400">{formatPct(thresholdMetrics.accuracy)}</div>
              </div>
              <div className="rounded-lg bg-success-50 dark:bg-success-900/20 p-3 text-center">
                <div className="text-[10px] text-success-600 font-medium">F1 Score</div>
                <div className="text-lg font-semibold font-mono text-success-700 dark:text-success-400">{thresholdMetrics.f1.toFixed(3)}</div>
              </div>
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-[rgb(var(--text-muted))] mb-3">Confusion Matrix at threshold {threshold.toFixed(2)}</div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-success-50 dark:bg-success-900/20 p-4 text-center">
                <div className="text-xs text-success-600 font-medium">True Positives</div>
                <div className="text-xl font-semibold font-mono text-success-700 dark:text-success-400 mt-1">{formatInt(thresholdMetrics.confusion.tp)}</div>
              </div>
              <div className="rounded-lg bg-warning-50 dark:bg-warning-900/20 p-4 text-center">
                <div className="text-xs text-warning-600 font-medium">False Positives</div>
                <div className="text-xl font-semibold font-mono text-warning-700 dark:text-warning-400 mt-1">{formatInt(thresholdMetrics.confusion.fp)}</div>
              </div>
              <div className="rounded-lg bg-danger-50 dark:bg-danger-900/20 p-4 text-center">
                <div className="text-xs text-danger-600 font-medium">False Negatives</div>
                <div className="text-xl font-semibold font-mono text-danger-700 dark:text-danger-400 mt-1">{formatInt(thresholdMetrics.confusion.fn)}</div>
              </div>
              <div className="rounded-lg bg-brand-50 dark:bg-brand-900/20 p-4 text-center">
                <div className="text-xs text-brand-600 font-medium">True Negatives</div>
                <div className="text-xl font-semibold font-mono text-brand-700 dark:text-brand-400 mt-1">{formatInt(thresholdMetrics.confusion.tn)}</div>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

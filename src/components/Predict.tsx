import { useMemo, useState } from 'react';
import { Sparkles, Target, Zap } from 'lucide-react';
import type { BankRecord } from '../lib/parse';
import { evaluateModel, predict, trainModel, ageBucket } from '../lib/model';
import { formatInt, formatPct, valueCounts } from '../lib/stats';
import { Card, KPICard } from './Card';

interface PredictProps {
  records: BankRecord[];
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const POUTCOMES = ['nonexistent', 'failure', 'success'];
const CONTACTS = ['cellular', 'telephone'];

export function Predict({ records }: PredictProps) {
  const model = useMemo(() => trainModel(records), [records]);
  const metrics = useMemo(() => evaluateModel(records, model), [records, model]);

  const [form, setForm] = useState({
    age: 38, job: 'admin.', education: 'university.degree', contact: 'cellular',
    month: 'may', duration: 180, campaign: 2, previous: 0, poutcome: 'nonexistent', euribor3m: 4.85,
  });

  const result = useMemo(() => predict(form, model), [form, model]);

  const jobOptions = valueCounts(records, 'job').map((c) => c.key);
  const eduOptions = valueCounts(records, 'education').map((c) => c.key);

  const update = (k: keyof typeof form, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  const selectClass = "w-full rounded-lg border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-primary))] px-3 py-2 text-sm text-[rgb(var(--text-primary))] focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))] flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-brand-600" />
          Predictive Model
        </h2>
        <p className="text-sm text-[rgb(var(--text-muted))] mt-1">
          Logistic-regression style classifier trained on observed subscription rates. Adjust the client profile to simulate conversion probability.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KPICard label="Accuracy" value={formatPct(metrics.accuracy)} icon={<Target className="h-5 w-5 text-brand-600" />} accent="brand" />
        <KPICard label="Precision" value={formatPct(metrics.precision)} icon={<Target className="h-5 w-5 text-accent-600" />} accent="accent" />
        <KPICard label="Recall" value={formatPct(metrics.recall)} icon={<Target className="h-5 w-5 text-success-600" />} accent="success" />
        <KPICard label="F1 Score" value={metrics.f1.toFixed(3)} icon={<Target className="h-5 w-5 text-warning-600" />} accent="warning" />
        <KPICard label="AUC-ROC" value={metrics.auc.toFixed(3)} icon={<Zap className="h-5 w-5 text-brand-600" />} accent="brand" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Client Profile Simulator" subtitle="Adjust features to see live prediction">
          <div className="space-y-5">
            <div>
              <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 flex justify-between">
                <span>Age</span><span className="font-mono text-[rgb(var(--text-secondary))]">{form.age} yrs ({ageBucket(form.age)})</span>
              </label>
              <input type="range" min={18} max={95} value={form.age} onChange={(e) => update('age', Number(e.target.value))} className="w-full" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 block">Job</label>
                <select value={form.job} onChange={(e) => update('job', e.target.value)} className={selectClass}>
                  {jobOptions.map((j) => <option key={j} value={j}>{j}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 block">Education</label>
                <select value={form.education} onChange={(e) => update('education', e.target.value)} className={`${selectClass} capitalize`}>
                  {eduOptions.map((j) => <option key={j} value={j}>{j}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 block">Contact Method</label>
                <select value={form.contact} onChange={(e) => update('contact', e.target.value)} className={`${selectClass} capitalize`}>
                  {CONTACTS.map((j) => <option key={j} value={j}>{j}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 block">Contact Month</label>
                <select value={form.month} onChange={(e) => update('month', e.target.value)} className={`${selectClass} capitalize`}>
                  {MONTHS.map((j) => <option key={j} value={j}>{j}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 block">Previous Outcome</label>
                <select value={form.poutcome} onChange={(e) => update('poutcome', e.target.value)} className={`${selectClass} capitalize`}>
                  {POUTCOMES.map((j) => <option key={j} value={j}>{j}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 block">Euribor 3m Rate</label>
                <input type="number" step={0.01} value={form.euribor3m} onChange={(e) => update('euribor3m', Number(e.target.value))} className={`${selectClass} font-mono`} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 flex justify-between">
                <span>Call Duration (seconds)</span><span className="font-mono text-[rgb(var(--text-secondary))]">{form.duration}s</span>
              </label>
              <input type="range" min={0} max={1200} step={5} value={form.duration} onChange={(e) => update('duration', Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 flex justify-between">
                <span>Campaign Contacts</span><span className="font-mono text-[rgb(var(--text-secondary))]">{form.campaign}</span>
              </label>
              <input type="range" min={1} max={20} value={form.campaign} onChange={(e) => update('campaign', Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="text-xs font-medium text-[rgb(var(--text-muted))] mb-1.5 flex justify-between">
                <span>Previous Contacts</span><span className="font-mono text-[rgb(var(--text-secondary))]">{form.previous}</span>
              </label>
              <input type="range" min={0} max={10} value={form.previous} onChange={(e) => update('previous', Number(e.target.value))} className="w-full" />
            </div>
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="Prediction Result" subtitle="Live conversion probability">
            <div className="flex flex-col items-center py-4">
              <div className="relative h-40 w-40">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx={50} cy={50} r={42} fill="none" stroke="rgb(var(--border-base))" strokeWidth={8} />
                  <circle cx={50} cy={50} r={42} fill="none" stroke={result.label === 'yes' ? '#10b981' : '#ef4444'} strokeWidth={8} strokeLinecap="round"
                    strokeDasharray={`${result.probability * 2 * Math.PI * 42} ${2 * Math.PI * 42}`} className="transition-all duration-500" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-semibold font-mono text-[rgb(var(--text-primary))]">{formatPct(result.probability, 1)}</span>
                  <span className="text-xs text-[rgb(var(--text-muted))] mt-1">probability</span>
                </div>
              </div>
              <div className={`mt-4 px-4 py-1.5 rounded-full text-sm font-semibold ${result.label === 'yes' ? 'bg-success-50 dark:bg-success-900/30 text-success-600 dark:text-success-400' : 'bg-danger-50 dark:bg-danger-900/30 text-danger-600 dark:text-danger-400'}`}>
                {result.label === 'yes' ? 'Likely to Subscribe' : 'Unlikely to Subscribe'}
              </div>
            </div>
          </Card>

          <Card title="Feature Contributions" subtitle="What's driving this prediction (log-odds impact)">
            <div className="space-y-2.5">
              {result.contributions.map((c, i) => {
                const maxAbs = Math.max(...result.contributions.map((x) => Math.abs(x.impact)));
                const pct = (Math.abs(c.impact) / maxAbs) * 100;
                return (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-28 shrink-0">
                      <div className="text-xs text-[rgb(var(--text-secondary))] truncate">{c.feature}</div>
                      <div className="text-[10px] text-[rgb(var(--text-muted))] truncate capitalize">{c.value}</div>
                    </div>
                    <div className="flex-1 h-5 bg-[rgb(var(--border-base))] bg-opacity-50 rounded-md relative overflow-hidden">
                      <div className="absolute top-0 bottom-0 left-1/2 w-px bg-[rgb(var(--text-muted))]" />
                      <div className="absolute top-0 bottom-0 rounded-md transition-all duration-300"
                        style={{ background: c.impact >= 0 ? '#10b981' : '#ef4444', left: c.impact >= 0 ? '50%' : `${50 - (Math.abs(c.impact) / maxAbs) * 50}%`, width: `${pct / 2}%` }} />
                    </div>
                    <span className={`text-[10px] font-mono w-12 text-right ${c.impact >= 0 ? 'text-success-600' : 'text-danger-500'}`}>
                      {c.impact >= 0 ? '+' : ''}{c.impact.toFixed(3)}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <Card title="Confusion Matrix" subtitle={`Model performance on ${formatInt(records.length)} records (0.5 threshold)`}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-lg bg-success-50 dark:bg-success-900/20 p-4 text-center">
            <div className="text-xs text-success-600 font-medium">True Positives</div>
            <div className="text-2xl font-semibold font-mono text-success-700 dark:text-success-400 mt-1">{formatInt(metrics.confusion.tp)}</div>
          </div>
          <div className="rounded-lg bg-warning-50 dark:bg-warning-900/20 p-4 text-center">
            <div className="text-xs text-warning-600 font-medium">False Positives</div>
            <div className="text-2xl font-semibold font-mono text-warning-700 dark:text-warning-400 mt-1">{formatInt(metrics.confusion.fp)}</div>
          </div>
          <div className="rounded-lg bg-danger-50 dark:bg-danger-900/20 p-4 text-center">
            <div className="text-xs text-danger-600 font-medium">False Negatives</div>
            <div className="text-2xl font-semibold font-mono text-danger-700 dark:text-danger-400 mt-1">{formatInt(metrics.confusion.fn)}</div>
          </div>
          <div className="rounded-lg bg-brand-50 dark:bg-brand-900/20 p-4 text-center">
            <div className="text-xs text-brand-600 font-medium">True Negatives</div>
            <div className="text-2xl font-semibold font-mono text-brand-700 dark:text-brand-400 mt-1">{formatInt(metrics.confusion.tn)}</div>
          </div>
        </div>
      </Card>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { UploadCloud, Play, FileCheck2, X } from 'lucide-react';
import type { BankRecord } from '../lib/parse';
import { parseCSV } from '../lib/parse';
import { trainModel, predict, type PredictionInput } from '../lib/model';
import { formatPct, formatInt } from '../lib/stats';
import { Card, KPICard } from './Card';
import { EmptyState } from './ui/GlassCard';
import { ExportMenu } from './ui/ExportMenu';
import { useToast } from './ui/ToastProvider';

interface BatchResult {
  record: BankRecord;
  probability: number;
  label: string;
}

interface BatchPredictionProps {
  records: BankRecord[];
}

export function BatchPrediction({ records }: BatchPredictionProps) {
  const model = useMemo(() => trainModel(records), [records]);
  const [results, setResults] = useState<BatchResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [filename, setFilename] = useState('batch');
  const { toast } = useToast();

  const handleFile = async (file: File) => {
    setLoading(true);
    try {
      const text = await file.text();
      const batchRecords = parseCSV(text);
      if (batchRecords.length === 0) {
        toast('No valid records found in file', 'error');
        return;
      }
      const batchResults = batchRecords.map((r) => {
        const input: PredictionInput = {
          age: r.age, job: r.job, education: r.education, contact: r.contact,
          month: r.month, duration: r.duration, campaign: r.campaign,
          previous: r.previous, poutcome: r.poutcome, euribor3m: r.euribor3m,
        };
        const res = predict(input, model);
        return { record: r, probability: res.probability, label: res.label };
      });
      setResults(batchResults);
      setFilename(file.name.replace('.csv', ''));
      toast(`Predicted ${batchResults.length} records`, 'success');
    } catch (e) {
      toast(`Failed: ${(e as Error).message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const useSampleBatch = () => {
    setLoading(true);
    setTimeout(() => {
      const sample = records.slice(0, 500);
      const batchResults = sample.map((r) => {
        const input: PredictionInput = {
          age: r.age, job: r.job, education: r.education, contact: r.contact,
          month: r.month, duration: r.duration, campaign: r.campaign,
          previous: r.previous, poutcome: r.poutcome, euribor3m: r.euribor3m,
        };
        const res = predict(input, model);
        return { record: r, probability: res.probability, label: res.label };
      });
      setResults(batchResults);
      setFilename('sample_batch');
      setLoading(false);
      toast(`Generated predictions for 500 sample records`, 'success');
    }, 300);
  };

  const exportRows = results?.map((r, i) => ({
    row: i + 1,
    age: r.record.age,
    job: r.record.job,
    education: r.record.education,
    contact: r.record.contact,
    month: r.record.month,
    duration: r.record.duration,
    campaign: r.record.campaign,
    previous: r.record.previous,
    poutcome: r.record.poutcome,
    euribor3m: r.record.euribor3m,
    actual: r.record.y,
    predicted_probability: r.probability.toFixed(4),
    predicted_label: r.label,
  })) ?? [];

  const stats = useMemo(() => {
    if (!results) return null;
    const positive = results.filter((r) => r.label === 'yes').length;
    const avgProb = results.reduce((a, b) => a + b.probability, 0) / results.length;
    const correct = results.filter((r) => r.label === r.record.y).length;
    return { total: results.length, positive, avgProb, accuracy: correct / results.length };
  }, [results]);

  const displayResults = results ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))] flex items-center gap-2">
          <UploadCloud className="h-5 w-5 text-brand-600" />
          Batch Prediction
        </h2>
        <p className="text-sm text-[rgb(var(--text-muted))] mt-1">
          Upload a CSV of client records to generate predictions at scale, then export results.
        </p>
      </div>

      <Card title="Upload Batch Data" subtitle="Drag & drop a CSV file or use a sample from the loaded dataset">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
          onClick={() => document.getElementById('batch-upload')?.click()}
          className="border-2 border-dashed border-[rgb(var(--border-base))] rounded-xl p-8 text-center cursor-pointer hover:border-brand-400 hover:bg-[rgb(var(--border-base))] hover:bg-opacity-30 transition-all"
        >
          <input id="batch-upload" type="file" accept=".csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          {loading ? (
            <div className="flex flex-col items-center">
              <div className="h-8 w-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
              <p className="mt-3 text-sm text-[rgb(var(--text-muted))]">Running predictions…</p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="h-14 w-14 rounded-2xl bg-[rgb(var(--border-base))] flex items-center justify-center mb-3">
                <UploadCloud className="h-7 w-7 text-brand-600" />
              </div>
              <p className="text-sm font-medium text-[rgb(var(--text-primary))]">Drop CSV here or <span className="text-brand-600">browse</span></p>
              <p className="text-xs text-[rgb(var(--text-muted))] mt-1">CSV must have the same schema as the bank marketing dataset</p>
            </div>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <button
            onClick={useSampleBatch}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition shadow-sm"
          >
            <Play className="h-4 w-4" /> Run on 500 sample records
          </button>
          {results && (
            <button onClick={() => setResults(null)} className="flex items-center gap-1.5 text-sm text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-900/20 px-3 py-1.5 rounded-lg transition">
              <X className="h-4 w-4" /> Clear results
            </button>
          )}
        </div>
      </Card>

      {stats && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard label="Records Predicted" value={formatInt(stats.total)} icon={<FileCheck2 className="h-5 w-5 text-brand-600" />} accent="brand" />
            <KPICard label="Predicted Subscribers" value={formatInt(stats.positive)} delta={formatPct(stats.positive / stats.total)} trend="up" accent="success" />
            <KPICard label="Avg Probability" value={formatPct(stats.avgProb)} accent="accent" />
            <KPICard label="Accuracy vs Actual" value={formatPct(stats.accuracy)} accent="warning" />
          </div>

          <Card
            title="Prediction Results"
            subtitle={`${displayResults.length} records — showing first 100`}
            action={<ExportMenu rows={exportRows} filename={`${filename}_predictions`} label="Download Results" />}
          >
            <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-[rgb(var(--bg-card))]">
                  <tr className="border-b border-[rgb(var(--border-base))]">
                    <th className="text-left py-2 px-3 font-medium text-[rgb(var(--text-muted))] uppercase text-[10px]">#</th>
                    <th className="text-left py-2 px-3 font-medium text-[rgb(var(--text-muted))] uppercase text-[10px]">Age</th>
                    <th className="text-left py-2 px-3 font-medium text-[rgb(var(--text-muted))] uppercase text-[10px]">Job</th>
                    <th className="text-left py-2 px-3 font-medium text-[rgb(var(--text-muted))] uppercase text-[10px]">Month</th>
                    <th className="text-right py-2 px-3 font-medium text-[rgb(var(--text-muted))] uppercase text-[10px]">Duration</th>
                    <th className="text-left py-2 px-3 font-medium text-[rgb(var(--text-muted))] uppercase text-[10px]">Actual</th>
                    <th className="text-right py-2 px-3 font-medium text-[rgb(var(--text-muted))] uppercase text-[10px]">Probability</th>
                    <th className="text-left py-2 px-3 font-medium text-[rgb(var(--text-muted))] uppercase text-[10px]">Prediction</th>
                  </tr>
                </thead>
                <tbody>
                  {displayResults.slice(0, 100).map((r, i) => (
                    <tr key={i} className="border-b border-[rgb(var(--border-base))] border-opacity-30 hover:bg-[rgb(var(--border-base))] hover:bg-opacity-30 transition">
                      <td className="py-1.5 px-3 text-[rgb(var(--text-muted))] font-mono">{i + 1}</td>
                      <td className="py-1.5 px-3 font-mono text-[rgb(var(--text-secondary))]">{r.record.age}</td>
                      <td className="py-1.5 px-3 text-[rgb(var(--text-secondary))] capitalize">{r.record.job}</td>
                      <td className="py-1.5 px-3 text-[rgb(var(--text-secondary))] capitalize">{r.record.month}</td>
                      <td className="py-1.5 px-3 text-right font-mono text-[rgb(var(--text-secondary))]">{r.record.duration}s</td>
                      <td className="py-1.5 px-3">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${r.record.y === 'yes' ? 'bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-400' : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400'}`}>{r.record.y}</span>
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono text-[rgb(var(--text-secondary))]">{formatPct(r.probability)}</td>
                      <td className="py-1.5 px-3">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${r.label === 'yes' ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400' : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400'}`}>{r.label}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {!results && !loading && (
        <Card>
          <EmptyState
            icon={<UploadCloud className="h-7 w-7 text-[rgb(var(--text-muted))]" />}
            title="No predictions yet"
            description="Upload a CSV file or run on sample data to generate batch predictions. Results will appear here with download options."
          />
        </Card>
      )}
    </div>
  );
}

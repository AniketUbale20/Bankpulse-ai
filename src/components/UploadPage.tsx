import { Database, CheckCircle2 } from 'lucide-react';
import type { BankRecord } from '../lib/parse';
import { CSVUploader } from './ui/CSVUploader';
import { Card } from './Card';
import { useToast } from './ui/ToastProvider';

interface UploadPageProps {
  onUpload: (records: BankRecord[], filename: string) => void;
  currentFilename: string;
  recordCount: number;
}

export function UploadPage({ onUpload, currentFilename, recordCount }: UploadPageProps) {
  const { toast } = useToast();

  const handleUpload = (records: BankRecord[], filename: string) => {
    onUpload(records, filename);
    toast(`Loaded ${records.length.toLocaleString()} records from ${filename}`, 'success');
  };

  const handleError = (msg: string) => {
    toast(msg, 'error');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))] flex items-center gap-2">
          <Database className="h-5 w-5 text-brand-600" />
          Upload Data
        </h2>
        <p className="text-sm text-[rgb(var(--text-muted))] mt-1">
          Upload a custom CSV dataset to replace the currently loaded data. The file must follow the bank marketing schema.
        </p>
      </div>

      <Card title="Current Dataset" subtitle="Currently active dataset">
        <div className="flex items-center gap-3 p-4 rounded-lg bg-[rgb(var(--border-base))] bg-opacity-30">
          <CheckCircle2 className="h-6 w-6 text-success-500" />
          <div>
            <div className="text-sm font-semibold text-[rgb(var(--text-primary))]">{currentFilename}</div>
            <div className="text-xs text-[rgb(var(--text-muted))]">{recordCount.toLocaleString()} records active</div>
          </div>
        </div>
      </Card>

      <Card title="Upload New Dataset" subtitle="Drag & drop a CSV file or click to browse">
        <CSVUploader onUpload={handleUpload} onError={handleError} />
      </Card>

      <Card title="Expected Schema" subtitle="The CSV file must contain these columns (semicolon or comma delimited)">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
          {['age', 'job', 'marital', 'education', 'default', 'housing', 'loan', 'contact', 'month', 'day_of_week', 'duration', 'campaign', 'pdays', 'previous', 'poutcome', 'emp.var.rate', 'cons.price.idx', 'cons.conf.idx', 'euribor3m', 'nr.employed', 'y'].map((col) => (
            <div key={col} className="px-2.5 py-1.5 rounded-md bg-[rgb(var(--border-base))] bg-opacity-50 font-mono text-[rgb(var(--text-secondary))]">
              {col}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

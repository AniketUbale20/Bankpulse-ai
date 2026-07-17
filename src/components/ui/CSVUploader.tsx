import { useCallback, useRef, useState } from 'react';
import { UploadCloud, FileCheck2, X, AlertCircle } from 'lucide-react';
import { parseCSV, type BankRecord } from '../../lib/parse';

interface CSVUploaderProps {
  onUpload: (records: BankRecord[], filename: string) => void;
  onError: (msg: string) => void;
}

interface ValidationIssue {
  row: number;
  field: string;
  message: string;
}

export function CSVUploader({ onUpload, onError }: CSVUploaderProps) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<{ records: BankRecord[]; filename: string; issues: ValidationIssue[] } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validate = (records: BankRecord[]): ValidationIssue[] => {
    const issues: ValidationIssue[] = [];
    if (records.length === 0) {
      issues.push({ row: 0, field: 'file', message: 'No valid records found' });
      return issues;
    }
    // Check for required fields
    const sample = records.slice(0, 100);
    sample.forEach((r, i) => {
      if (r.age < 18 || r.age > 100) issues.push({ row: i + 1, field: 'age', message: `Age ${r.age} out of range (18-100)` });
      if (r.duration < 0) issues.push({ row: i + 1, field: 'duration', message: 'Negative call duration' });
      if (r.campaign < 1) issues.push({ row: i + 1, field: 'campaign', message: 'Campaign contacts < 1' });
    });
    return issues;
  };

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.txt')) {
      onError('Please upload a .csv file');
      return;
    }
    setLoading(true);
    try {
      const text = await file.text();
      const records = parseCSV(text);
      const issues = validate(records);
      setPreview({ records, filename: file.name, issues });
    } catch (e) {
      onError(`Failed to parse: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, [onError]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const confirm = () => {
    if (preview) {
      onUpload(preview.records, preview.filename);
      setPreview(null);
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
          dragging
            ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20 scale-[1.01]'
            : 'border-[rgb(var(--border-base))] hover:border-brand-400 hover:bg-[rgb(var(--border-base))]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.txt"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />
        {loading ? (
          <div className="flex flex-col items-center">
            <div className="h-8 w-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
            <p className="mt-3 text-sm text-[rgb(var(--text-muted))]">Parsing CSV…</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className={`h-14 w-14 rounded-2xl flex items-center justify-center mb-3 transition-colors ${dragging ? 'bg-brand-100 dark:bg-brand-900/40' : 'bg-[rgb(var(--border-base))]'}`}>
              <UploadCloud className="h-7 w-7 text-brand-600" />
            </div>
            <p className="text-sm font-medium text-[rgb(var(--text-primary))]">
              Drop CSV here or <span className="text-brand-600">browse</span>
            </p>
            <p className="text-xs text-[rgb(var(--text-muted))] mt-1">Supports semicolon or comma-delimited bank marketing data</p>
          </div>
        )}
      </div>

      {preview && (
        <div className="rounded-xl border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-card))] p-5 animate-fade-in">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-success-500" />
              <div>
                <div className="text-sm font-semibold text-[rgb(var(--text-primary))]">{preview.filename}</div>
                <div className="text-xs text-[rgb(var(--text-muted))]">{preview.records.length.toLocaleString()} records parsed</div>
              </div>
            </div>
            <button onClick={() => setPreview(null)} className="text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text-primary))] transition">
              <X className="h-4 w-4" />
            </button>
          </div>

          {preview.issues.length > 0 && (
            <div className="mb-3 rounded-lg bg-warning-50 dark:bg-warning-900/20 p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-warning-600 mb-1">
                <AlertCircle className="h-3.5 w-3.5" /> {preview.issues.length} validation warning{preview.issues.length > 1 ? 's' : ''}
              </div>
              <div className="space-y-0.5 max-h-24 overflow-y-auto">
                {preview.issues.slice(0, 5).map((iss, i) => (
                  <div key={i} className="text-[11px] text-warning-600">
                    Row {iss.row}: {iss.field} — {iss.message}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="overflow-x-auto mb-4">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[rgb(var(--border-base))]">
                  {Object.keys(preview.records[0] ?? {}).slice(0, 6).map((k) => (
                    <th key={k} className="text-left py-1.5 px-2 font-medium text-[rgb(var(--text-muted))] uppercase tracking-wide text-[10px]">{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.records.slice(0, 5).map((r, i) => (
                  <tr key={i} className="border-b border-[rgb(var(--border-base))] border-opacity-50">
                    {Object.values(r).slice(0, 6).map((v, j) => (
                      <td key={j} className="py-1.5 px-2 text-[rgb(var(--text-secondary))] font-mono text-[11px]">{String(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            onClick={confirm}
            className="w-full py-2.5 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition shadow-sm"
          >
            Load {preview.records.length.toLocaleString()} Records
          </button>
        </div>
      )}
    </div>
  );
}

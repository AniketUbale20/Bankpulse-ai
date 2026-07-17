import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { parseCSV, type BankRecord } from './lib/parse';
import { Sidebar, type Section } from './components/Sidebar';
import { Overview } from './components/Overview';
import { EDA } from './components/EDA';
import { Segments } from './components/Segments';
import { Predict } from './components/Predict';
import { ModelAnalytics } from './components/ModelAnalytics';
import { AIInsights } from './components/AIInsights';
import { BusinessInsights } from './components/BusinessInsights';
import { Segmentation } from './components/Segmentation';
import { BatchPrediction } from './components/BatchPrediction';
import { DataExplorer } from './components/DataExplorer';
import { UploadPage } from './components/UploadPage';
import { ThemeProvider } from './lib/theme';
import { ToastProvider } from './components/ui/ToastProvider';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { SkeletonCard, SkeletonChart, EmptyState } from './components/ui/GlassCard';

function AppContent() {
  const [records, setRecords] = useState<BankRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<Section>('overview');
  const [filename, setFilename] = useState('bank-additional-full.csv');

  useEffect(() => {
    fetch('/data/bank-additional-full.csv')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        const parsed = parseCSV(text);
        setRecords(parsed);
      })
      .catch((e) => setError(e.message));
  }, []);

  const handleUpload = (newRecords: BankRecord[], newFilename: string) => {
    setRecords(newRecords);
    setFilename(newFilename);
    setSection('overview');
  };

  const content = useMemo(() => {
    if (error) {
      return (
        <div className="flex flex-col items-center justify-center py-20">
          <EmptyState
            title="Failed to load dataset"
            description={error}
            action={
              <button onClick={() => window.location.reload()} className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition">
                Retry
              </button>
            }
          />
        </div>
      );
    }
    if (!records) {
      return (
        <div className="space-y-6">
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 text-brand-500 animate-spin" />
            <p className="mt-3 text-sm text-[rgb(var(--text-muted))]">Parsing 41,188 records…</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonChart />
            <SkeletonChart />
          </div>
        </div>
      );
    }
    switch (section) {
      case 'overview': return <Overview records={records} />;
      case 'eda': return <EDA records={records} />;
      case 'segments': return <Segments records={records} />;
      case 'predict': return <Predict records={records} />;
      case 'model': return <ModelAnalytics records={records} />;
      case 'ai': return <AIInsights records={records} />;
      case 'business': return <BusinessInsights records={records} />;
      case 'segmentation': return <Segmentation records={records} />;
      case 'batch': return <BatchPrediction records={records} />;
      case 'data': return <DataExplorer records={records} />;
      case 'upload': return <UploadPage onUpload={handleUpload} currentFilename={filename} recordCount={records.length} />;
    }
  }, [records, error, section, filename]);

  return (
    <div className="min-h-screen bg-[rgb(var(--bg-primary))] flex pt-14 lg:pt-0">
      <Sidebar active={section} onChange={setSection} recordCount={records?.length ?? 0} />
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <ErrorBoundary key={section}>
            {content}
          </ErrorBoundary>
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;

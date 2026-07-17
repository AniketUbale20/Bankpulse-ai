import { useState } from 'react';
import {
  Activity, BarChart3, Database, Sparkles, TrendingUp,
  Brain, Briefcase, Users2, UploadCloud, Table2, Moon, Sun, Menu, X,
} from 'lucide-react';
import { useTheme } from '../lib/theme';

export type Section =
  | 'overview'
  | 'eda'
  | 'segments'
  | 'predict'
  | 'model'
  | 'ai'
  | 'business'
  | 'segmentation'
  | 'batch'
  | 'data'
  | 'upload';

interface SidebarProps {
  active: Section;
  onChange: (s: Section) => void;
  recordCount: number;
}

const NAV_GROUPS: { label: string; items: { id: Section; label: string; icon: typeof Activity; desc: string }[] }[] = [
  {
    label: 'Dashboard',
    items: [
      { id: 'overview', label: 'Overview', icon: Activity, desc: 'KPIs & funnel' },
      { id: 'business', label: 'Business Insights', icon: Briefcase, desc: 'ROI & recommendations' },
      { id: 'ai', label: 'AI Insights', icon: Brain, desc: 'Automated analysis' },
    ],
  },
  {
    label: 'Analytics',
    items: [
      { id: 'eda', label: 'Exploratory Analysis', icon: BarChart3, desc: 'Distributions & correlations' },
      { id: 'segments', label: 'Segment Explorer', icon: TrendingUp, desc: 'Cross-tab heatmap' },
      { id: 'segmentation', label: 'Customer Segmentation', icon: Users2, desc: 'K-means clustering' },
    ],
  },
  {
    label: 'Predictive',
    items: [
      { id: 'predict', label: 'Predictive Model', icon: Sparkles, desc: 'Single prediction simulator' },
      { id: 'model', label: 'Model Analytics', icon: BarChart3, desc: 'ROC, PR, feature importance' },
      { id: 'batch', label: 'Batch Prediction', icon: UploadCloud, desc: 'Upload & predict at scale' },
    ],
  },
  {
    label: 'Data',
    items: [
      { id: 'data', label: 'Data Explorer', icon: Table2, desc: 'Search, filter, sort, export' },
      { id: 'upload', label: 'Upload Data', icon: Database, desc: 'Drag & drop CSV upload' },
    ],
  },
];

export function Sidebar({ active, onChange, recordCount }: SidebarProps) {
  const { theme, toggle } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (s: Section) => {
    onChange(s);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 glass border-b border-[rgb(var(--border-base))] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
            <Database className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-semibold text-[rgb(var(--text-primary))]">Bank Marketing</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggle} className="p-2 rounded-lg hover:bg-[rgb(var(--border-base))] transition" aria-label="Toggle theme">
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button onClick={() => setMobileOpen(true)} className="p-2 rounded-lg hover:bg-[rgb(var(--border-base))] transition" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/40" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`w-64 shrink-0 border-r border-[rgb(var(--border-base))] bg-[rgb(var(--bg-card))] flex flex-col h-screen sticky top-0 z-30 transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } fixed lg:static`}
      >
        <div className="px-5 py-5 border-b border-[rgb(var(--border-base))] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-sm">
              <Database className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-[rgb(var(--text-primary))] leading-tight">Bank Marketing</h1>
              <p className="text-[11px] text-[rgb(var(--text-muted))] leading-tight">Analytics Pipeline</p>
            </div>
          </div>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden p-1 rounded hover:bg-[rgb(var(--border-base))] transition">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-4">
              <div className="text-[10px] uppercase tracking-wider text-[rgb(var(--text-muted))] font-semibold px-3 mb-1.5">{group.label}</div>
              <div className="space-y-0.5">
                {group.items.map((n) => {
                  const Icon = n.icon;
                  const isActive = active === n.id;
                  return (
                    <button
                      key={n.id}
                      onClick={() => handleNav(n.id)}
                      className={`w-full flex items-start gap-3 px-3 py-2 rounded-lg text-left transition-all ${
                        isActive
                          ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400'
                          : 'text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))] hover:bg-opacity-50'
                      }`}
                    >
                      <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${isActive ? 'text-brand-600 dark:text-brand-400' : 'text-[rgb(var(--text-muted))]'}`} style={{ width: 18, height: 18 }} />
                      <div>
                        <div className="text-sm font-medium leading-tight">{n.label}</div>
                        <div className="text-[11px] text-[rgb(var(--text-muted))] leading-tight mt-0.5">{n.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="px-3 py-3 border-t border-[rgb(var(--border-base))]">
          <button
            onClick={toggle}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[rgb(var(--border-base))] hover:bg-opacity-50 transition"
          >
            <span className="flex items-center gap-2 text-sm text-[rgb(var(--text-secondary))]">
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
            </span>
            <div className={`relative h-5 w-9 rounded-full transition ${theme === 'dark' ? 'bg-brand-600' : 'bg-[rgb(var(--border-base))]'}`}>
              <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${theme === 'dark' ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
          </button>
        </div>

        <div className="px-5 py-4 border-t border-[rgb(var(--border-base))]">
          <div className="rounded-lg bg-[rgb(var(--border-base))] bg-opacity-50 px-3 py-2.5">
            <div className="text-[10px] uppercase tracking-wide text-[rgb(var(--text-muted))] font-medium">Records loaded</div>
            <div className="text-lg font-semibold text-[rgb(var(--text-primary))] font-mono">{recordCount.toLocaleString()}</div>
            <div className="text-[10px] text-[rgb(var(--text-muted))] mt-0.5">UCI Bank Marketing dataset</div>
          </div>
        </div>
      </aside>
    </>
  );
}

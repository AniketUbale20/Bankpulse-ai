import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
}

export function Card({ children, className = '', title, subtitle, action }: CardProps) {
  return (
    <div className={`bg-[rgb(var(--bg-card))] rounded-xl border border-[rgb(var(--border-base))] shadow-card animate-fade-in ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between px-5 pt-4 pb-3 border-b border-[rgb(var(--border-base))] border-opacity-50">
          <div>
            {title && <h3 className="text-sm font-semibold text-[rgb(var(--text-primary))]">{title}</h3>}
            {subtitle && <p className="text-xs text-[rgb(var(--text-muted))] mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

interface KPICardProps {
  label: string;
  value: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: ReactNode;
  accent?: string;
  sparkline?: number[];
}

export function KPICard({ label, value, delta, trend = 'neutral', icon, accent = 'brand', sparkline }: KPICardProps) {
  const trendColor = trend === 'up' ? 'text-success-600' : trend === 'down' ? 'text-danger-500' : 'text-[rgb(var(--text-muted))]';
  const accentBg: Record<string, string> = {
    brand: 'bg-brand-50 dark:bg-brand-900/30',
    success: 'bg-success-50 dark:bg-success-900/30',
    warning: 'bg-warning-50 dark:bg-warning-900/30',
    danger: 'bg-danger-50 dark:bg-danger-900/30',
    accent: 'bg-accent-50 dark:bg-accent-900/30',
    ink: 'bg-ink-100 dark:bg-ink-800',
  };
  return (
    <div className="bg-[rgb(var(--bg-card))] rounded-xl border border-[rgb(var(--border-base))] shadow-card p-5 animate-fade-in hover:shadow-card-lg transition-all hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="text-xs font-medium text-[rgb(var(--text-muted))] uppercase tracking-wide">{label}</div>
          <div className="mt-2 text-2xl font-semibold text-[rgb(var(--text-primary))] font-mono">{value}</div>
          {delta && <div className={`mt-1 text-xs font-medium ${trendColor}`}>{delta}</div>}
        </div>
        {icon && (
          <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${accentBg[accent] ?? accentBg.brand}`}>
            {icon}
          </div>
        )}
      </div>
      {sparkline && sparkline.length > 1 && (
        <div className="mt-3 h-8">
          <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="w-full h-full">
            <path
              d={sparkline.map((v, i) => {
                const x = (i / (sparkline.length - 1)) * 100;
                const max = Math.max(...sparkline), min = Math.min(...sparkline);
                const y = 18 - ((v - min) / (max - min || 1)) * 16;
                return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
              }).join(' ')}
              fill="none"
              stroke={trend === 'up' ? '#10b981' : trend === 'down' ? '#ef4444' : '#1c66f2'}
              strokeWidth={1}
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
}

import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  glass?: boolean;
}

export function GlassCard({ children, className = '', title, subtitle, action, glass = true }: GlassCardProps) {
  return (
    <div
      className={`rounded-xl border shadow-card animate-fade-in ${glass ? 'glass' : ''} ${!glass ? 'bg-[rgb(var(--bg-card))] border-[rgb(var(--border-base))]' : ''} ${className}`}
    >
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

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton rounded-lg ${className}`} />;
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-card))] p-5 space-y-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-3 w-20" />
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div className="rounded-xl border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-card))] p-5 space-y-4">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="h-14 w-14 rounded-2xl bg-[rgb(var(--border-base))] flex items-center justify-center mb-4">
        {icon ?? <Inbox className="h-7 w-7 text-[rgb(var(--text-muted))]" />}
      </div>
      <h3 className="text-base font-semibold text-[rgb(var(--text-primary))]">{title}</h3>
      {description && <p className="text-sm text-[rgb(var(--text-muted))] mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export function Toast({ message, type = 'info', onClose }: ToastProps) {
  const colors = {
    success: 'bg-success-500',
    error: 'bg-danger-500',
    info: 'bg-brand-600',
  };
  return (
    <div className="fixed bottom-6 right-6 z-50 animate-fade-in">
      <div className={`${colors[type]} text-white px-4 py-3 rounded-lg shadow-card-lg flex items-center gap-3`}>
        <span className="text-sm font-medium">{message}</span>
        <button onClick={onClose} className="text-white opacity-70 hover:opacity-100 transition">
          ×
        </button>
      </div>
    </div>
  );
}

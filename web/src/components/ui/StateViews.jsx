import React from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-[#94A3B8]">
      <Loader2 className="h-6 w-6 animate-spin text-[#8B5CF6] mb-3" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function ErrorAlert({ message, onRetry = null }) {
  if (!message) return null;
  return (
    <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="text-xs font-medium text-rose-200 underline hover:text-white shrink-0"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action = null }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-xl border border-dashed border-white/10 bg-[#111827]/40">
      {Icon && (
        <div className="h-10 w-10 rounded-lg bg-[#8B5CF6]/10 border border-[#8B5CF6]/20 flex items-center justify-center text-[#8B5CF6] mb-3">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h4 className="text-sm font-medium text-[#F8FAFC]">{title}</h4>
      {description && <p className="text-xs text-[#94A3B8] mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ScoreBadge({ score }) {
  const num = Math.round(Number(score) || 0);
  const tone =
    num >= 75
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : num >= 50
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : 'bg-rose-500/15 text-rose-300 border-rose-500/30';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${tone}`}>
      {num}/100
    </span>
  );
}

export function ProgressBar({ value, color = 'primary' }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  const fillClass =
    color === 'secondary'
      ? 'bg-[#22D3EE]'
      : pct >= 75
        ? 'bg-emerald-400'
        : pct >= 50
          ? 'bg-amber-400'
          : 'bg-[#8B5CF6]';

  return (
    <div className="h-2 w-full rounded-full bg-[#0B1020] overflow-hidden border border-white/5">
      <div
        className={`h-full rounded-full transition-all duration-300 ${fillClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function PageHeader({ title, description, actions = null }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-xl font-semibold text-[#F8FAFC] tracking-tight">{title}</h1>
        {description && <p className="text-sm text-[#94A3B8] mt-1">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

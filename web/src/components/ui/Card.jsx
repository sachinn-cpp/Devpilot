import React from 'react';

export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-xl bg-[#172033] border border-white/[0.07] shadow-sm transition-colors ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-start justify-between gap-4 px-5 pt-5 pb-3 ${className}`}>
      <div>
        <h3 className="text-sm font-semibold text-[#F8FAFC] tracking-tight">{title}</h3>
        {subtitle && <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardContent({ children, className = '' }) {
  return <div className={`px-5 pb-5 ${className}`}>{children}</div>;
}

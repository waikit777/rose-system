import React from 'react';
import { AlertTriangle, AlertCircle, Clock, Info } from 'lucide-react';

const MAP = {
  high_exceeds_capacity: { icon: AlertTriangle, label: 'High scenario exceeds capacity', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  missing_reports: { icon: AlertCircle, label: 'Missing reports', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  stale_data: { icon: Clock, label: 'Stale data', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  insufficient_data: { icon: Info, label: 'Insufficient data', className: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export default function WarningChip({ type }) {
  const s = MAP[type];
  if (!s) return null;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${s.className}`}>
      <Icon className="h-3.5 w-3.5" />{s.label}
    </span>
  );
}
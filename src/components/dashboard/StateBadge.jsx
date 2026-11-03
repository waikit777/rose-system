import React from 'react';
import { AlertTriangle, Info, AlertCircle, CheckCircle2, BadgeCheck } from 'lucide-react';

const MAP = {
  missing_report: { icon: AlertCircle, label: 'Missing Report', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  insufficient_data: { icon: Info, label: 'Insufficient Data', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  capacity_risk: { icon: AlertTriangle, label: 'Capacity Risk', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  submitted: { icon: CheckCircle2, label: 'Submitted', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  reviewed: { icon: BadgeCheck, label: 'Reviewed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export default function StateBadge({ state }) {
  const s = MAP[state];
  if (!s) return null;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${s.className}`}>
      <Icon className="h-3 w-3" />
      {s.label}
    </span>
  );
}
import React from 'react';
import { TrendingUp, TrendingDown, Pause, Clock, ArrowRight } from 'lucide-react';

const MAP = {
  'Continue Outreach': { icon: ArrowRight, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  'Increase Outreach': { icon: TrendingUp, className: 'bg-blue-50 text-blue-700 border-blue-200' },
  'Reduce Outreach': { icon: TrendingDown, className: 'bg-amber-50 text-amber-700 border-amber-200' },
  'Pause Outreach': { icon: Pause, className: 'bg-rose-50 text-rose-700 border-rose-200' },
  'Review Later': { icon: Clock, className: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export default function DecisionBadge({ label }) {
  const s = MAP[label];
  if (!s) return null;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${s.className}`}>
      <Icon className="h-3 w-3" />{label}
    </span>
  );
}
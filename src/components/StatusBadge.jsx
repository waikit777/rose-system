import React from 'react';
import {
  AlertTriangle, Info, AlertCircle, CheckCircle2, BadgeCheck,
  Circle, Clock, CalendarDays, Activity, XCircle, FileEdit, RefreshCw,
} from 'lucide-react';

const MAP = {
  // event statuses
  draft: { icon: FileEdit, label: 'Draft', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  planned: { icon: CalendarDays, label: 'Planned', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  active: { icon: Activity, label: 'Active', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  completed: { icon: CheckCircle2, label: 'Completed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { icon: XCircle, label: 'Cancelled', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  // task statuses
  not_started: { icon: Circle, label: 'Not Started', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  in_progress: { icon: Clock, label: 'In Progress', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  submitted: { icon: CheckCircle2, label: 'Submitted', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  late: { icon: AlertTriangle, label: 'Late', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  // report / warning states
  reviewed: { icon: BadgeCheck, label: 'Reviewed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  missing_report: { icon: AlertCircle, label: 'Missing Report', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  insufficient_data: { icon: Info, label: 'Insufficient Data', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  capacity_risk: { icon: AlertTriangle, label: 'Capacity Risk', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  // report_status (Title Case)
  'Submitted': { icon: CheckCircle2, label: 'Submitted', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  'Missing': { icon: AlertCircle, label: 'Missing', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  'Late': { icon: AlertTriangle, label: 'Late', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  'Updated': { icon: RefreshCw, label: 'Updated', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  'Possible Duplicate': { icon: AlertCircle, label: 'Possible Duplicate', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  // interest status (Title Case)
  'Active': { icon: CheckCircle2, label: 'Active', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  'Cancelled': { icon: XCircle, label: 'Cancelled', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  'Corrected': { icon: RefreshCw, label: 'Corrected', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  // attendance status
  not_recorded: { icon: Circle, label: 'Not Recorded', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  recorded: { icon: CheckCircle2, label: 'Recorded', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  at_capacity: { icon: AlertTriangle, label: 'At Capacity', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  low_turnout: { icon: AlertCircle, label: 'Low Turnout', className: 'bg-amber-50 text-amber-700 border-amber-200' },
};

export default function StatusBadge({ status }) {
  const s = MAP[status];
  if (!s) return null;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${s.className}`}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {s.label}
    </span>
  );
}
import React from 'react';
import Panel from '@/components/dashboard/Panel';
import { relativeTime } from '@/lib/relativeTime';
import {
  CalendarDays, CalendarClock, ClipboardList, FileText,
  ThumbsUp, Flag, ClipboardCheck, FileX,
} from 'lucide-react';

const TYPE = {
  event_created: { Icon: CalendarDays, cls: 'bg-rose-50 text-rose-600' },
  event_updated: { Icon: CalendarClock, cls: 'bg-indigo-50 text-indigo-600' },
  task_assigned: { Icon: ClipboardList, cls: 'bg-blue-50 text-blue-600' },
  report_submitted: { Icon: FileText, cls: 'bg-emerald-50 text-emerald-600' },
  interest_added: { Icon: ThumbsUp, cls: 'bg-amber-50 text-amber-600' },
  decision_recorded: { Icon: Flag, cls: 'bg-rose-50 text-rose-600' },
  attendance_recorded: { Icon: ClipboardCheck, cls: 'bg-emerald-50 text-emerald-600' },
  report_removed: { Icon: FileX, cls: 'bg-slate-100 text-slate-600' },
};

export default function RecentActivity({ items = [] }) {
  return (
    <Panel title="Recent Activity">
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No recent operational activity.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const { Icon, cls } = TYPE[item.type] || TYPE.event_created;
            return (
              <div key={item.id} className="flex items-center gap-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${cls}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.label}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.detail || '—'}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{relativeTime(item.timestamp)}</span>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
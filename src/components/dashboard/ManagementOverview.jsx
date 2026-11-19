import React from 'react';
import SummaryCard from '@/components/dashboard/SummaryCard';
import {
  CalendarDays, CalendarClock, ClipboardList, AlertTriangle,
  FileWarning, Clock, Flame, ClipboardCheck,
} from 'lucide-react';

export default function ManagementOverview({ overview, role }) {
  const o = overview || {};
  const cards = [
    { icon: CalendarDays, iconClass: 'bg-rose-100 text-rose-600', label: 'Active Events', value: o.activeEvents, sub: 'Not completed or cancelled' },
    { icon: CalendarClock, iconClass: 'bg-indigo-100 text-indigo-600', label: 'Upcoming Events', value: o.upcomingEvents, sub: 'Scheduled from today onward' },
    { icon: ClipboardList, iconClass: 'bg-blue-100 text-blue-600', label: 'Pending Outreach Tasks', value: o.pendingTasks, sub: 'Assigned or in progress' },
    { icon: AlertTriangle, iconClass: 'bg-red-100 text-red-600', label: 'Overdue Outreach Tasks', value: o.overdueTasks, sub: 'Past due, not completed' },
    { icon: FileWarning, iconClass: 'bg-amber-100 text-amber-600', label: 'Missing Reports', value: o.missingReports, sub: 'Past-due tasks, no report' },
    { icon: Clock, iconClass: 'bg-orange-100 text-orange-600', label: 'Stale Reports', value: o.staleReports, sub: 'Unreviewed over 7 days' },
    { icon: Flame, iconClass: 'bg-orange-100 text-orange-600', label: 'Capacity Risk Events', value: o.capacityRiskEvents, sub: 'At or near 80% of capacity' },
    { icon: ClipboardCheck, iconClass: 'bg-emerald-100 text-emerald-600', label: 'Events with Attendance Pending', value: o.attendancePending, sub: 'Ended, outcome not recorded' },
  ];

  return (
    <section>
      <div className="mb-3">
        <h2 className="text-base font-semibold">Management Overview</h2>
        <p className="text-xs text-muted-foreground">
          {role === 'admin'
            ? 'System-wide operational status across every event and outreach task.'
            : 'Operational status for the events and outreach work you coordinate.'}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* A count the backend could not confirm is shown as Unknown, never as 0. */}
        {cards.map((c) => <SummaryCard key={c.label} {...c} value={c.value ?? 'Unknown'} />)}
      </div>
    </section>
  );
}
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import StatusBadge from '@/components/StatusBadge';
import { formatDifference } from '@/lib/attendanceEstimate';
import { Pencil, Trash2, CalendarDays } from 'lucide-react';

// One event's attendance card.
//
// Every figure comes from the server-side attendance summary; the card only lays
// it out. Checked in is shown as the QR + manual split and their total, walk-ins
// are counted from individual walk-in records (or the legacy manual figure where
// none exist), and Total arrivals is Total checked in + Walk-ins. Actual
// attendance in Estimate vs Actual is that same total.

const unknown = (v) => (v === null || v === undefined || v === '' ? 'Unknown' : v);
const fmtDate = (d) => (d ? String(d).slice(0, 10) : 'Unknown');

function Stat({ label, value, tone = 'bg-slate-50' }) {
  return (
    <div className={`rounded-lg p-3 ${tone}`}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-base font-semibold">{value}</p>
    </div>
  );
}

function AttendanceStatus({ totalArrivals, capacity }) {
  if (totalArrivals === null || totalArrivals === undefined) return <StatusBadge status="not_recorded" />;
  if (capacity && totalArrivals >= capacity) return <StatusBadge status="at_capacity" />;
  if (capacity && totalArrivals < capacity * 0.5) return <StatusBadge status="low_turnout" />;
  return <StatusBadge status="recorded" />;
}

function Section({ title, children }) {
  return (
    <div className="mt-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <div className="mt-2 grid gap-2">{children}</div>
    </div>
  );
}

// How the walk-ins figure was arrived at, so a legacy manual figure and new
// individual records are never confused with one another.
function walkInNote(summary) {
  const cancelled = summary.cancelled_walk_ins || 0;
  const cancelledNote = cancelled > 0
    ? ` ${cancelled} cancelled entr${cancelled === 1 ? 'y is' : 'ies are'} not counted.`
    : '';
  if (summary.walk_ins_source === 'individual') {
    const count = summary.individual_walk_ins || 0;
    return `Counted from ${count} individual walk-in record${count === 1 ? '' : 's'}.`
      + (summary.legacy_walk_ins != null
        ? ` The legacy manual figure of ${summary.legacy_walk_ins} is preserved but not counted.`
        : '')
      + cancelledNote;
  }
  if (summary.walk_ins_source === 'legacy') {
    return `Legacy manual figure, recorded before individual walk-in records were used.${cancelledNote}`;
  }
  return `No walk-ins recorded yet.${cancelledNote}`;
}

export default function AttendanceEventCard({ event, summary, outcome, base, isCoordinator, onEdit, onDelete }) {
  const walkIns = summary.walk_ins;
  const total = summary.total_arrivals;
  const served = summary.served;
  const notServed = summary.not_served;

  return (
    <Card className="flex flex-col shadow-sm">
      <CardContent className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="break-words font-medium">{event.title}</h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" />{fmtDate(event.event_date)}
            </p>
          </div>
          <AttendanceStatus totalArrivals={total} capacity={summary.capacity} />
        </div>

        <Section title="Registration & Check-in">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label="Registered" value={summary.registered} tone="bg-rose-50/60" />
            <Stat label="QR checked in" value={summary.checked_in_qr} tone="bg-emerald-50/60" />
            <Stat label="Manual checked in" value={summary.checked_in_manual} tone="bg-violet-50/60" />
            <Stat label="Total checked in" value={summary.checked_in} tone="bg-emerald-50/60" />
            <Stat label="No-show" value={summary.no_show} tone="bg-amber-50/60" />
          </div>
        </Section>

        <Section title="Walk-ins">
          <Stat label="Walk-ins" value={unknown(walkIns)} tone="bg-blue-50/60" />
          <p className="text-xs text-muted-foreground">{walkInNote(summary)}</p>
        </Section>

        <Section title="Attendance Outcome">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label="Total arrivals" value={unknown(total)} tone="bg-rose-50/60" />
            <Stat label="Served" value={unknown(served)} tone="bg-emerald-50/60" />
            <Stat label="Not served" value={unknown(notServed)} tone="bg-amber-50/60" />
          </div>
          {summary.total_arrivals_derived && (
            <p className="text-xs text-muted-foreground">
              Total arrivals is calculated: {summary.checked_in} checked in + {walkIns == null ? 0 : walkIns} walk-ins.
            </p>
          )}
          {summary.outcome_needs_update && (
            <p className="text-xs font-medium text-amber-700">
              Attendance outcome needs updating: served and not served add up to {served + notServed}, but total arrivals is now {total}.
            </p>
          )}
          {summary.outcome_id && summary.served == null && summary.not_served == null && total != null && (
            <p className="text-xs text-muted-foreground">
              Served and not served are not recorded yet.
            </p>
          )}
        </Section>

        <Section title="Capacity">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Capacity" value={summary.capacity == null ? '—' : summary.capacity} />
            <Stat label="Capacity utilisation" value={summary.capacity_utilisation == null ? 'N/A' : `${summary.capacity_utilisation}%`} />
          </div>
        </Section>

        <Section title="Estimate vs Actual">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label="Base estimate" value={base != null ? base : 'Unknown'} tone="bg-blue-50/60" />
            <Stat label="Actual attendance" value={unknown(total)} tone="bg-blue-50/60" />
            <Stat label="Difference" value={formatDifference(total, base)} />
          </div>
        </Section>

        {summary.notes && <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{summary.notes}</p>}

        {isCoordinator && (
          <div className="mt-5 flex justify-end gap-3 pt-1">
            <Button variant="outline" size="icon" aria-label="Edit attendance" onClick={() => onEdit(outcome || { event_id: event.id })}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </Button>
            {outcome && (
              <Button
                variant="outline"
                size="icon"
                aria-label="Delete attendance record"
                className="text-rose-600 hover:text-rose-700"
                onClick={() => onDelete(outcome.id)}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { toast } from '@/components/ui/use-toast';
import PageShell from '@/components/PageShell';
import SummaryCard from '@/components/dashboard/SummaryCard';
import { Button } from '@/components/ui/button';
import AttendanceEventCard from '@/components/attendance/AttendanceEventCard';
import AttendanceForm from '@/components/attendance/AttendanceForm';
import QrScanDialog from '@/components/checkin/QrScanDialog';
import ManualCheckInDialog from '@/components/attendance/ManualCheckInDialog';
import WalkInDialog from '@/components/attendance/WalkInDialog';
import RecentActivity from '@/components/attendance/RecentActivity';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import ErrorState from '@/components/ErrorState';
import SkeletonGrid from '@/components/SkeletonGrid';
import { friendlyError } from '@/lib/formErrors';
import { isPermissionError } from '@/lib/loadErrors';
import { baseRateFromStorage, resolveBaseEstimate } from '@/lib/attendanceEstimate';
import { Plus, Users, Footprints, HeartHandshake, AlertTriangle, Inbox, ScanLine, UserCheck } from 'lucide-react';

const na = (v) => (v === null || v === undefined ? 'Unknown' : v);
const sumKnown = (recs, field) => {
  const known = recs.map((r) => r[field]).filter((v) => v !== null && v !== undefined && v !== '');
  return known.length ? known.reduce((s, v) => s + Number(v), 0) : null;
};

// The server returns a summary row for every event. This default keeps the
// screen stable if one is ever missing: figures read as unknown, not zero.
const emptySummary = (event) => ({
  event_id: event.id,
  registered: 0,
  checked_in_qr: 0,
  checked_in_manual: 0,
  checked_in: 0,
  no_show: 0,
  walk_ins: null,
  walk_ins_source: 'none',
  individual_walk_ins: 0,
  legacy_walk_ins: null,
  total_arrivals: null,
  served: null,
  not_served: null,
  capacity: event.capacity == null ? null : Number(event.capacity),
  capacity_utilisation: null,
  total_arrivals_derived: false,
  outcome_needs_update: false,
});

export default function Attendance() {
  const { user } = useAuth();
  const isCoordinator = user?.role === 'coordinator' || user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [estimates, setEstimates] = useState([]);
  const [interests, setInterests] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [baseRate] = useState(() => baseRateFromStorage());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [activity, setActivity] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    const [attRes, eventRes, estRes, intRes, sumRes, actRes] = await Promise.all([
      base44.functions.invoke('supabaseData', { entity: 'attendance_outcome', action: 'list' }),
      base44.functions.invoke('supabaseData', { entity: 'event', action: 'list' }),
      base44.functions.invoke('supabaseData', { entity: 'estimate_snapshot', action: 'list' }),
      base44.functions.invoke('supabaseData', { entity: 'interest_record', action: 'list' }),
      // Event-level attendance figures and the individual check-in activity are
      // coordinator/admin only; neither request is made for any other role.
      isCoordinator
        ? base44.functions.invoke('supabaseData', { entity: 'attendance_outcome', action: 'summary' })
        : Promise.resolve(null),
      isCoordinator
        ? base44.functions.invoke('supabaseData', { entity: 'attendance_outcome', action: 'activity' })
        : Promise.resolve(null),
    ]);
    setItems(attRes.data?.items || []);
    setEvents(eventRes.data?.items || []);
    setEstimates(estRes.data?.items || []);
    setInterests(intRes.data?.items || []);
    setSummaries(sumRes?.data?.items || []);
    setActivity(actRes?.data?.items || []);
    setLoading(false);
  };

  // A failed load keeps whatever is already on screen and shows a retry, rather
  // than an empty page that looks like there is no attendance.
  const loadWithRetry = async () => {
    try {
      await load();
    } catch (e) {
      setError(e);
      setLoading(false);
    }
  };
  useEffect(() => { loadWithRetry(); }, [isCoordinator]);

  // A QR check-in, a manual check-in or a walk-in changes an event's attendance
  // figures, so the summary and the activity list are refreshed as soon as one is
  // recorded — no application reload needed.
  const refreshSummary = useCallback(async () => {
    const res = await base44.functions.invoke('supabaseData', { entity: 'attendance_outcome', action: 'summary' });
    setSummaries(res.data?.items || []);
  }, []);

  const refreshActivity = useCallback(async () => {
    const res = await base44.functions.invoke('supabaseData', { entity: 'attendance_outcome', action: 'activity' });
    setActivity(res.data?.items || []);
  }, []);

  const refreshAttendance = useCallback(async () => {
    await Promise.all([refreshSummary(), refreshActivity()]);
  }, [refreshSummary, refreshActivity]);

  // Registration/check-in figures keyed by event. Everything shown for an event
  // is looked up by event_id — never by title.
  const summariesByEvent = useMemo(() => {
    const map = {};
    for (const e of events) {
      map[e.id] = { ...emptySummary(e), ...(summaries.find((s) => s.event_id === e.id) || {}) };
    }
    return map;
  }, [events, summaries]);

  // Base estimate for an event: its own saved snapshot when one exists, else its
  // own active-interest base estimate. Matched by event_id only — never another
  // event's estimate and never a global/aggregate figure. null means genuinely
  // no estimate, which is shown as Unknown rather than 0.
  const baseFor = (eventId, recordedDate) => resolveBaseEstimate({ eventId, recordedDate, estimates, interests, baseRate });

  const handleSubmit = async (payload) => {
    try {
      if (editing?.id) await base44.functions.invoke('supabaseData', { entity: 'attendance_outcome', action: 'update', id: editing.id, data: payload });
      else await base44.functions.invoke('supabaseData', { entity: 'attendance_outcome', action: 'create', data: payload });
      toast({ title: editing?.id ? 'Attendance updated' : 'Attendance recorded' });
      setOpen(false); setEditing(null); await load();
    } catch (e) {
      toast({
        title: 'Could not save attendance',
        description: friendlyError(e, 'The attendance outcome could not be saved. Please try again.'),
        variant: 'destructive',
      });
    }
  };

  // Deleting a recorded outcome is permanent, so it always goes through a
  // confirmation.
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await base44.functions.invoke('supabaseData', { entity: 'attendance_outcome', action: 'delete', id: deleteTarget.id });
      toast({ title: 'Attendance deleted' });
      setDeleteTarget(null);
      await load();
    } catch (e) {
      toast({
        title: 'Could not delete attendance',
        description: friendlyError(e, 'The attendance outcome could not be deleted. Please try again.'),
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageShell
      title="Attendance"
      description="Check-ins, walk-ins and service outcomes for each event."
      actions={isCoordinator && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setScanOpen(true)}><ScanLine className="h-4 w-4 mr-2" />Scan Check-in QR</Button>
          <Button variant="outline" onClick={() => setManualOpen(true)}><UserCheck className="h-4 w-4 mr-2" />Manual Check-in</Button>
          <Button variant="outline" onClick={() => setWalkInOpen(true)}><Footprints className="h-4 w-4 mr-2" />Walk-ins</Button>
          <Button onClick={() => { setEditing(null); setOpen(true); }} className="bg-rose-600 hover:bg-rose-700"><Plus className="h-4 w-4 mr-2" />Record Attendance</Button>
        </div>
      )}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard icon={Users} iconClass="bg-rose-100 text-rose-600" label="Total Arrivals" value={na(sumKnown(summaries, 'total_arrivals'))} />
        <SummaryCard icon={Footprints} iconClass="bg-blue-100 text-blue-600" label="Walk-ins" value={na(sumKnown(summaries, 'walk_ins'))} />
        <SummaryCard icon={HeartHandshake} iconClass="bg-emerald-100 text-emerald-600" label="Served" value={na(sumKnown(summaries, 'served'))} />
        <SummaryCard icon={AlertTriangle} iconClass="bg-amber-100 text-amber-600" label="Not served" value={na(sumKnown(summaries, 'not_served'))} />
      </div>

      {isCoordinator && !loading && !error && (
        <div className="mt-4">
          <RecentActivity items={activity} />
        </div>
      )}

      {loading ? (
        <SkeletonGrid count={4} height="h-56" className="mt-4 grid gap-4 lg:grid-cols-2" label="Loading attendance" />
      ) : error ? (
        <div className="mt-4">
          <ErrorState
            permission={isPermissionError(error)}
            title={isPermissionError(error) ? 'You do not have permission to view this information.' : "We couldn't load the attendance records."}
            description={isPermissionError(error) ? 'Attendance is limited to coordinators and administrators.' : 'Please check your connection and try again.'}
            onRetry={loadWithRetry}
          />
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={Inbox}
          title="No attendance records available."
          description="Create an event first, then record its attendance outcome and check-ins."
        />
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {events.map((e) => {
            const summary = summariesByEvent[e.id];
            const outcome = items.find((x) => x.event_id === e.id) || null;
            return (
              <AttendanceEventCard
                key={e.id}
                event={e}
                summary={summary}
                outcome={outcome}
                base={baseFor(e.id, outcome?.recorded_date)}
                isCoordinator={isCoordinator}
                onEdit={(row) => { setEditing(row); setOpen(true); }}
                onDelete={() => setDeleteTarget({ id: outcome.id, title: e.title })}
              />
            );
          })}
        </div>
      )}

      {isCoordinator && (
        <AttendanceForm
          open={open}
          onOpenChange={setOpen}
          events={events}
          initial={editing}
          summariesByEvent={summariesByEvent}
          onSubmit={handleSubmit}
        />
      )}

      {isCoordinator && (
        <ManualCheckInDialog
          open={manualOpen}
          onOpenChange={setManualOpen}
          events={events}
          onCheckedIn={refreshAttendance}
        />
      )}

      {isCoordinator && (
        <WalkInDialog
          open={walkInOpen}
          onOpenChange={setWalkInOpen}
          events={events}
          onChanged={refreshAttendance}
        />
      )}

      {isCoordinator && <QrScanDialog open={scanOpen} onOpenChange={setScanOpen} onCheckedIn={refreshAttendance} />}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        title="Delete this attendance record?"
        description={deleteTarget
          ? `The recorded attendance outcome for "${deleteTarget.title}" will be permanently deleted. Check-ins and walk-ins are not affected. This cannot be undone.`
          : ''}
        confirmLabel="Delete Attendance"
        busy={deleting}
        onConfirm={confirmDelete}
      />
    </PageShell>
  );
}
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listRows } from '../../shared/supabaseRest.ts';
import { countAttendanceByEvent, totalArrivalsFor, totalArrivalsDerived, effectiveWalkIns } from '../../shared/attendanceOutcome.ts';
import { countWalkInsByEvent } from '../../shared/eventWalkins.ts';

// Privacy-protected aggregate summary for research review.
// Returns per-event aggregates ONLY — no individual interest records.
// Estimated attendance is derived server-side from active interest x base rate
// so researchers never receive participant-level data.
// Small counts (1-4) are suppressed to null so small groups cannot be re-identified.

const SMALL = 5;
const suppress = (n) => (n == null ? null : n > 0 && n < SMALL ? null : n);

const sumKnown = (recs, field) => {
  const known = recs.map((r) => r[field]).filter((v) => v !== null && v !== undefined && v !== '');
  return known.length ? known.reduce((s, v) => s + Number(v), 0) : null;
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    // Research aggregates expose organization-wide attendance and demand data,
    // so access is restricted to the research-review roles (coordinator/admin/
    // researcher). Community leaders and other roles are denied, mirroring the
    // EstimateSnapshot read rules.
    if (user.role !== 'coordinator' && user.role !== 'admin' && user.role !== 'researcher') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const baseRate = Math.max(0, Math.min(100, Number(body.base_rate) || 85));

    const [events, interests, outcomes, tasks, reports, checkIns, walkIns] = await Promise.all([
      listRows(base44, 'rose_events', { order: 'event_date', ascending: true, limit: 500 }),
      listRows(base44, 'rose_interest_records', { limit: 500 }),
      listRows(base44, 'rose_attendance_outcomes', { limit: 500 }),
      listRows(base44, 'rose_outreach_tasks', { limit: 500 }),
      // Soft-deleted reports never count towards research completeness.
      listRows(base44, 'rose_outreach_reports', { filter: { is_deleted: false }, limit: 500 }),
      // Aggregate check-in and walk-in counts only — no participant identity is
      // read, so researchers never receive check-in or walk-in identities.
      countAttendanceByEvent(base44),
      countWalkInsByEvent(base44),
    ]);

    const today = new Date().toISOString().slice(0, 10);
    const reportedTaskIds = new Set(reports.map((r) => r.outreach_task_id).filter(Boolean));

    const items = events.map((e) => {
      const evInterests = interests.filter((i) => i.event_id === e.id && (i.status === 'Active' || i.status === 'Corrected'));
      const activeInterest = sumKnown(evInterests, 'confirmed_interest');
      const estimated = activeInterest != null ? Math.round((activeInterest * baseRate) / 100) : null;
      const outcome = outcomes.find((o) => o.event_id === e.id);
      // Actual attendance is Total Arrivals: once QR check-in data exists for
      // the event it is the check-in count plus recorded walk-ins, otherwise
      // the recorded outcome value. Aggregates only — identity is never read.
      const eventCheckIns = checkIns[e.id] || null;
      const eventWalkIns = walkIns[e.id] || null;
      const checkedIn = eventCheckIns ? eventCheckIns.checked_in : 0;
      // Individual walk-in records take over from an event's legacy manual
      // walk-in figure once it has them; the two are never added together.
      const hasIndividual = !!eventWalkIns && eventWalkIns.active > 0;
      const actual = totalArrivalsFor({
        checkedIn,
        derived: totalArrivalsDerived({ checkedIn, hasIndividual }),
        walkIns: effectiveWalkIns({
          individualWalkIns: eventWalkIns ? eventWalkIns.active : 0,
          hasIndividual,
          legacyWalkIns: outcome ? outcome.walk_ins : null,
        }),
        recordedTotal: outcome ? outcome.total_arrivals : null,
      });
      const safeActual = suppress(actual);
      // Utilization is suppressed whenever actual attendance is suppressed,
      // otherwise the hidden small count is recoverable from util * capacity.
      const util = e.capacity && safeActual != null ? Math.round((safeActual / e.capacity) * 100) : null;
      const evTasks = tasks.filter((t) => t.event_id === e.id);
      const pastDue = evTasks.filter((t) => t.due_date && t.due_date < today);
      // Reporting completeness is an operational workflow metric: the share of
      // past-due outreach tasks that have at least one non-deleted linked report,
      // matched through outreach_task_id (reports) and event_id (tasks). It
      // measures task completion, not participant data, so it is deliberately
      // never small-count suppressed. null means the event has no past-due tasks
      // (nothing to report on); 0% is a real value meaning nothing was reported.
      const completeness = pastDue.length > 0
        ? Math.round((pastDue.filter((t) => reportedTaskIds.has(t.id)).length / pastDue.length) * 100)
        : null;
      return {
        event_id: e.id,
        title: e.title,
        event_date: e.event_date,
        location: e.location,
        capacity: e.capacity ?? null,
        estimated_attendance: suppress(estimated),
        actual_attendance: suppress(actual),
        capacity_utilisation: util,
        reporting_completeness: completeness,
      };
    });

    return Response.json({ items, base_rate: baseRate });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
// Management overview for the ROSE Administrator / Coordinator dashboard.
//
// The caller resolves the role from the authenticated Base44 session before
// calling this, so access is never decided here. Everything below is a pure
// calculation over rows the dashboard already reads, and only counts,
// operational record titles, dates and timestamps are used or returned. No
// participant names, contact details, registration identities, QR tokens or
// check-in rows pass through this module.

const DAY_MS = 86400000;
const STALE_REPORT_MS = 7 * DAY_MS;
const APPROACHING_RATIO = 0.8; // 80% of capacity counts as approaching
const PER_KIND_LIMIT = 2; // actionable items of each kind
const ACTIVITY_LIMIT = 8;

const DECISION_LABELS = {
  continue_outreach: 'Continue outreach',
  increase_outreach: 'Increase outreach',
  reduce_outreach: 'Reduce outreach',
  pause_outreach: 'Pause outreach',
  review_later: 'Review later',
};

const toNumber = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const todayIso = (now) => new Date(now).toISOString().slice(0, 10);

// An event still needing operational attention: not cancelled or completed.
const isOpenEvent = (e) => e.status !== 'cancelled' && e.status !== 'completed';

const daysOverdue = (dueDate, today) =>
  Math.max(0, Math.round((Date.parse(today) - Date.parse(dueDate)) / DAY_MS));

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Projected demand for an event: the highest of its registered attendees, its
// confirmed interest and its latest estimate. All three are event-level totals.
function demandFor(event, interestByEvent, estimateByEvent, registrationCounts) {
  const candidates = [
    toNumber((registrationCounts[event.id] || {}).registered),
    toNumber(interestByEvent.get(event.id)),
    toNumber(estimateByEvent.get(event.id)),
  ].filter((v) => v !== null);
  return candidates.length ? Math.max(...candidates) : null;
}

// A count derived from a list that came back full is a partial view, not a
// confirmed zero. Those counts are reported as unknown (null) so the Dashboard
// can say so instead of showing a smaller number.
export function overviewWithTruncation(overview, truncated = {}) {
  const out = { ...overview };
  if (truncated.events) {
    out.activeEvents = null;
    out.upcomingEvents = null;
    out.capacityRiskEvents = null;
    out.attendancePending = null;
  }
  if (truncated.tasks) {
    out.pendingTasks = null;
    out.overdueTasks = null;
    out.missingReports = null;
  }
  if (truncated.reports) {
    out.missingReports = null;
    out.staleReports = null;
  }
  if (truncated.estimates) out.capacityRiskEvents = null;
  return out;
}

export function buildManagement({
  events = [],
  tasks = [],
  reports = [],
  interests = [],
  estimates = [],
  decisions = [],
  outcomes = [],
  deletedReports = [],
  registrationCounts = {},
  now = new Date(),
}) {
  const today = todayIso(now);
  const titles = new Map(events.map((e) => [e.id, e.title]));
  const eventTitle = (id) => titles.get(id) || null;

  // Event-level interest and estimate totals feed the capacity projection.
  const interestByEvent = new Map();
  for (const r of interests) {
    if (r.status !== 'Active' && r.status !== 'Corrected') continue;
    const n = toNumber(r.confirmed_interest);
    if (n === null) continue;
    interestByEvent.set(r.event_id, (interestByEvent.get(r.event_id) || 0) + n);
  }
  const estimateByEvent = new Map();
  for (const s of estimates) {
    const n = toNumber(s.estimated_attendance);
    if (n === null) continue;
    estimateByEvent.set(s.event_id, Math.max(estimateByEvent.get(s.event_id) ?? 0, n));
  }

  const openEvents = events.filter(isOpenEvent);
  const outcomeEventIds = new Set(outcomes.map((o) => o.event_id).filter(Boolean));

  // --- Overview counts -----------------------------------------------------
  const upcoming = openEvents.filter((e) => e.event_date && e.event_date >= today);
  const pendingTasks = tasks.filter((t) => t.status !== 'completed');
  const pastDueTasks = tasks.filter((t) => t.due_date && t.due_date < today);
  const overdueTasks = pastDueTasks.filter((t) => t.status !== 'completed');
  const reportedTaskIds = new Set(reports.map((r) => r.outreach_task_id).filter(Boolean));
  const missingReportTasks = pastDueTasks.filter((t) => !reportedTaskIds.has(t.id));
  const staleReports = reports.filter(
    (r) => r.status !== 'reviewed' && r.created_at && Date.now() - new Date(r.created_at).getTime() > STALE_REPORT_MS,
  );

  // Capacity risk: an open event whose projected demand reaches 80% of its
  // capacity (approaching) or passes it (exceeded).
  const capacityRisks = [];
  for (const event of openEvents) {
    const capacity = toNumber(event.capacity);
    if (capacity === null || capacity <= 0) continue;
    const demand = demandFor(event, interestByEvent, estimateByEvent, registrationCounts);
    if (demand === null) continue;
    const ratio = demand / capacity;
    if (ratio < APPROACHING_RATIO) continue;
    capacityRisks.push({
      event,
      demand,
      capacity,
      percent: Math.round(ratio * 100),
      exceeded: ratio >= 1,
    });
  }
  capacityRisks.sort((a, b) => b.percent - a.percent);

  // Ended events with no attendance outcome recorded yet.
  const attendancePending = events
    .filter((e) => e.status !== 'cancelled' && e.event_date && e.event_date < today && !outcomeEventIds.has(e.id))
    .sort((a, b) => (a.event_date || '').localeCompare(b.event_date || ''));

  const overview = {
    activeEvents: openEvents.length,
    upcomingEvents: upcoming.length,
    pendingTasks: pendingTasks.length,
    overdueTasks: overdueTasks.length,
    missingReports: missingReportTasks.length,
    staleReports: staleReports.length,
    capacityRiskEvents: capacityRisks.length,
    attendancePending: attendancePending.length,
  };

  // --- Needs attention -----------------------------------------------------
  // Only actionable issues, highest severity first, at most two of each kind.
  const issues = [];
  [...overdueTasks]
    .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''))
    .slice(0, PER_KIND_LIMIT)
    .forEach((t) => issues.push({
      id: `overdue-task-${t.id}`,
      kind: 'overdue_task',
      severity: 'high',
      title: t.title || 'Outreach task',
      detail: `Due ${t.due_date} · ${plural(daysOverdue(t.due_date, today), 'day')} overdue`,
      to: '/tasks',
    }));

  capacityRisks.slice(0, PER_KIND_LIMIT).forEach((c) => issues.push({
    id: `capacity-${c.event.id}`,
    kind: 'capacity',
    severity: c.exceeded ? 'high' : 'medium',
    title: c.event.title || 'Event',
    detail: `${c.exceeded ? 'Over capacity' : 'Approaching capacity'} · ${c.demand} of ${c.capacity} places (${c.percent}%)`,
    to: `/events/${c.event.id}`,
  }));

  [...missingReportTasks]
    .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''))
    .slice(0, PER_KIND_LIMIT)
    .forEach((t) => issues.push({
      id: `missing-report-${t.id}`,
      kind: 'missing_report',
      severity: 'medium',
      title: t.title || 'Outreach task',
      detail: `Due ${t.due_date} · no report submitted`,
      to: '/reports',
    }));

  attendancePending.slice(0, PER_KIND_LIMIT).forEach((e) => issues.push({
    id: `attendance-pending-${e.id}`,
    kind: 'attendance_pending',
    severity: 'medium',
    title: e.title || 'Event',
    detail: `Ended ${e.event_date} · attendance not recorded`,
    to: '/attendance',
  }));

  // --- Recent activity -----------------------------------------------------
  const activity = [];
  const add = (type, label, detail, timestamp, id) => {
    if (!timestamp) return;
    activity.push({ id: `${type}-${id}`, type, label, detail: detail || null, timestamp });
  };

  for (const e of events) {
    add('event_created', 'Event created', e.title, e.created_at, e.id);
    const created = Date.parse(e.created_at || '');
    const updated = Date.parse(e.updated_at || '');
    // Only a real later edit counts as an update, not the row's first write.
    if (Number.isFinite(created) && Number.isFinite(updated) && updated - created > 60000) {
      add('event_updated', 'Event updated', e.title, e.updated_at, e.id);
    }
  }
  for (const t of tasks) add('task_assigned', 'Outreach task assigned', t.title, t.created_at, t.id);
  for (const r of reports) add('report_submitted', 'Outreach report submitted', eventTitle(r.event_id), r.created_at, r.id);
  for (const i of interests) add('interest_added', 'Interest record added', eventTitle(i.event_id), i.created_at, i.id);
  for (const d of decisions) {
    add(
      'decision_recorded',
      'Coordinator decision recorded',
      [DECISION_LABELS[d.decision_type], eventTitle(d.event_id)].filter(Boolean).join(' · ') || null,
      d.created_at,
      d.id,
    );
  }
  for (const o of outcomes) {
    add('attendance_recorded', 'Attendance outcome recorded', eventTitle(o.event_id), o.updated_at || o.created_at, o.id);
  }
  // Administrator only: the governance trail of reports removed from the
  // operational view. Coordinators receive an empty list here.
  for (const r of deletedReports) {
    add('report_removed', 'Report removed from operational view', eventTitle(r.event_id), r.updated_at || r.created_at, r.id);
  }

  activity.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));

  return {
    overview,
    needsAttention: issues,
    activity: activity.slice(0, ACTIVITY_LIMIT),
  };
}
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listRows, createRow, updateRow, deleteRow } from '../../shared/supabaseRest.ts';
import { getActiveCommunityLeaderProfile, listProfilesByIds } from '../../shared/userProfiles.ts';
import {
  countAttendanceForEvent,
  countAttendanceByEvent,
  prepareAttendanceWrite,
  attendanceSummary,
} from '../../shared/attendanceOutcome.ts';
import { countWalkInsByEvent, countWalkInsForEvent } from '../../shared/eventWalkins.ts';
import { buildRecentActivity } from '../../shared/attendanceActivity.ts';
import { buildManagement, overviewWithTruncation } from '../../shared/dashboardManagement.ts';
import { normalizeEventImageFields } from '../../shared/eventImages.ts';
import { promoteAfterCapacityChange } from '../../shared/registrationWaitlist.ts';

// Role-enforced data access for the NGO schema in Supabase.
// Request: { entity, action, data?, id?, order?, ascending?, limit? }
// RBAC mirrors the original Base44 entity RLS rules.

const isCoord = (u) => u.role === 'coordinator' || u.role === 'admin';
const isLeader = (u) => u.role === 'community_leader';
// Removing or restoring an Outreach Report is deliberately narrower than the
// coordinator-level write access used elsewhere: Admin only.
const isAdmin = (u) => u.role === 'admin';

// Fixed, standardized Event Category values. Mirrors the frontend dropdown and
// the rose_events_event_category_check constraint so stored values stay
// consistent for future AI attendance estimation and similarity matching.
const EVENT_CATEGORIES = [
  'Health Screening', 'Vaccination', 'Health Education', 'Community Outreach',
  'Workshop / Seminar', 'Family Activity', 'Elderly Support', "Women's Health",
  'Youth Activity', 'Other',
];

// Fixed, standardized Event District and Venue Type values. Mirrors the
// frontend dropdowns and the rose_events_district_check /
// rose_events_venue_type_check constraints so stored values stay consistent for
// future AI attendance estimation and historical event matching.
const DISTRICTS = [
  'Central and Western', 'Eastern', 'Southern', 'Wan Chai', 'Kowloon City',
  'Kwun Tong', 'Sham Shui Po', 'Wong Tai Sin', 'Yau Tsim Mong', 'Islands',
  'Kwai Tsing', 'North', 'Sai Kung', 'Sha Tin', 'Tai Po', 'Tsuen Wan',
  'Tuen Mun', 'Yuen Long',
];

const VENUE_TYPES = [
  'Community Centre', 'Sports Centre', 'School', 'Clinic / Health Centre',
  'Shopping Mall', 'Public Housing Estate', 'Church / Religious Venue',
  'NGO Centre', 'Outdoor Public Space', 'University / College', 'Other',
];

function categoryError(data) {
  const c = data.event_category;
  if (c === undefined) return null;
  if (typeof c !== 'string' || !EVENT_CATEGORIES.includes(c)) return 'Invalid event category';
  return null;
}

// Venue Name is free text, so it is only trimmed before saving. Blank values
// are dropped rather than stored, so legacy events can be edited without being
// forced to fill in the new location fields.
function normalizeLocation(data) {
  for (const key of ['district', 'venue_type', 'venue_name']) {
    if (typeof data[key] !== 'string') continue;
    const trimmed = data[key].trim();
    if (trimmed) data[key] = trimmed;
    else delete data[key];
  }
}

// `required` is true only for newly created events. On edit, a legacy event is
// still valid with the fields unset — supplied values are always validated.
function locationError(data, required) {
  if (required) {
    if (!data.district) return 'District is required';
    if (!data.venue_type) return 'Venue type is required';
    if (!data.venue_name) return 'Venue name is required';
  }
  if (data.district !== undefined && !DISTRICTS.includes(data.district)) return 'Invalid district';
  if (data.venue_type !== undefined && !VENUE_TYPES.includes(data.venue_type)) return 'Invalid venue type';
  return null;
}

const SCHEMA = {
  event: { table: 'rose_events', cols: ['title', 'description', 'event_category', 'district', 'venue_type', 'venue_name', 'event_date', 'location', 'capacity', 'status', 'community_leader_ids', 'event_image_url', 'event_image_source', 'event_image_generated_at', 'event_image_prompt_summary'] },
  outreach_task: { table: 'rose_outreach_tasks', cols: ['event_id', 'community_leader_id', 'title', 'description', 'due_date', 'status', 'outreach_channel'] },
  outreach_report: { table: 'rose_outreach_reports', cols: ['outreach_task_id', 'event_id', 'community_leader_id', 'report_date', 'households_contacted', 'people_interested', 'notes', 'status', 'outreach_channel', 'reporting_method', 'report_status', 'entry_date'] },
  interest_record: { table: 'rose_interest_records', cols: ['event_id', 'community_leader_id', 'reference_code', 'interest_level', 'promotional_reach', 'confirmed_interest', 'count', 'notes', 'recorded_date', 'status'] },
  estimate_snapshot: { table: 'rose_estimate_snapshots', cols: ['event_id', 'snapshot_date', 'estimated_attendance', 'confidence', 'notes'] },
  outreach_decision: { table: 'rose_outreach_decisions', cols: ['event_id', 'decision_date', 'decision_type', 'rationale', 'decided_by_id', 'responsible_person_id', 'review_date', 'acknowledgement_status', 'acknowledged_by_id', 'acknowledged_at'] },
  attendance_outcome: { table: 'rose_attendance_outcomes', cols: ['event_id', 'total_arrivals', 'walk_ins', 'people_served', 'unmet_demand', 'recorded_date', 'notes'] },
};

function listAccess(entity, u) {
  switch (entity) {
    case 'event':
      return { mode: 'all' };
    case 'attendance_outcome':
      // Attendance outcomes are internal operational data — staff only.
      return isCoord(u) ? { mode: 'all' } : { mode: 'none' };
    case 'outreach_task':
    case 'outreach_report':
      return isCoord(u) ? { mode: 'all' }
        : isLeader(u) ? { mode: 'filter', filter: { community_leader_id: u.id } }
        : { mode: 'none' };
    case 'interest_record':
      return isCoord(u) ? { mode: 'all' }
        : isLeader(u) ? { mode: 'filter', filter: { created_by_id: u.id } }
        : { mode: 'none' };
    case 'estimate_snapshot':
      return isCoord(u) ? { mode: 'all' } : { mode: 'none' };
    case 'outreach_decision':
      return (isCoord(u) || isLeader(u)) ? { mode: 'all' } : { mode: 'none' };
    default:
      return { mode: 'none' };
  }
}

function canWrite(entity, action, u) {
  if (action === 'create') {
    if (entity === 'outreach_report' || entity === 'interest_record') return isCoord(u) || isLeader(u);
    return isCoord(u);
  }
  // Deleting an Outreach Report is Admin-only, decided from the authenticated
  // server-side session — never from a client-supplied role.
  if (action === 'delete' && entity === 'outreach_report') return isAdmin(u);
  // A Community Leader may edit their own Outreach Report. Ownership is not
  // decided here: the update branch verifies the stored community_leader_id
  // against the authenticated session and returns 403 for anyone else's report.
  if (action === 'update' && entity === 'outreach_report') return isCoord(u) || isLeader(u);
  return isCoord(u); // update + delete always coordinator/admin
}

function sanitize(entity, data) {
  const allowed = SCHEMA[entity].cols;
  const out = {};
  for (const k of allowed) if (data[k] !== undefined && data[k] !== null) out[k] = data[k];
  return out;
}

// Shape the profile rows the UI uses to show a real Community Leader name
// instead of "Unknown". Only non-secret display metadata is returned
// (display_name + email); names always come from the stored profile record,
// never from client-supplied text.
function profileList(profileMap, ids) {
  return ids.map((id) => {
    const p = profileMap.get(id);
    return {
      base44_user_id: id,
      display_name: p && p.display_name ? p.display_name : null,
      email: p && p.email ? p.email : null,
    };
  });
}

// The report fields a Community Leader may change on their own report. Task,
// event link, creator, entry metadata, review state and reporting method are
// deliberately excluded so an edit can never re-point the report or take it
// over.
const LEADER_EDITABLE_REPORT_FIELDS = [
  'report_date', 'outreach_channel', 'households_contacted', 'people_interested', 'notes',
];

// ---------------------------------------------------------------------------
// Dashboard summary (role-shaped server-side payload).
// The Dashboard used to fetch six raw operational lists and hide parts of them
// in React. The role is resolved here from base44.auth.me() and only that
// role's summary is returned, so what a user can see never depends on the
// browser. The figures below reproduce the previous client calculations.
// ---------------------------------------------------------------------------
const DASHBOARD_ROLES = ['admin', 'coordinator', 'community_leader', 'researcher'];
const DASHBOARD_LIMIT = 100; // the window the dashboard previously read
const PUBLIC_EVENT_FIELDS = [
  'id', 'title', 'event_date', 'status', 'venue_name', 'location',
  'district', 'capacity', 'event_image_url',
];

const publicEvent = (e) => Object.fromEntries(PUBLIC_EVENT_FIELDS.map((k) => [k, e[k] ?? null]));

const sumKnown = (rows, field) => {
  const known = rows.map((r) => r[field]).filter((v) => v !== null && v !== undefined && v !== '');
  if (known.length === 0) return null;
  return known.reduce((s, v) => s + Number(v), 0);
};

// A figure is only reported when every input it depends on is present. A window
// that came back full is a partial view, and a capacity an event does not record
// is unknown rather than zero, so the figures below return null ("unknown")
// instead of a smaller number that looks exact.
function operationalMetrics({ events, tasks, reports, interests, estimates, decisions, truncated = {} }) {
  const today = new Date().toISOString().slice(0, 10);
  const known = (v) => v !== null && v !== undefined && v !== '';
  const activeEvents = events.filter((e) => e.status !== 'cancelled' && e.status !== 'completed');
  const capacityMissingEvents = activeEvents.filter((e) => !known(e.capacity)).length;
  const serviceCapacity = activeEvents.some((e) => known(e.capacity))
    ? activeEvents.filter((e) => known(e.capacity)).reduce((s, e) => s + Number(e.capacity), 0)
    : null;

  const activeInterestRecs = interests.filter((i) => i.status === 'Active' || i.status === 'Corrected');
  const interestMissingRecords = activeInterestRecs.filter((i) => !known(i.confirmed_interest)).length;
  const activeInterest = sumKnown(activeInterestRecs, 'confirmed_interest');

  const reportedTaskIds = new Set(reports.map((r) => r.outreach_task_id).filter(Boolean));
  const pastDueTasks = tasks.filter((t) => t.due_date && t.due_date < today);
  const countsComplete = !truncated.tasks && !truncated.reports;
  const missingReports = countsComplete ? pastDueTasks.filter((t) => !reportedTaskIds.has(t.id)).length : null;
  const staleReports = !truncated.reports
    ? reports.filter((r) => r.status !== 'reviewed' && r.created_at && (Date.now() - new Date(r.created_at).getTime()) > 7 * 86400000).length
    : null;
  const dataCompleteness = countsComplete && pastDueTasks.length
    ? Math.round((pastDueTasks.filter((t) => reportedTaskIds.has(t.id)).length / pastDueTasks.length) * 100)
    : null;
  // A ratio is only meaningful when both sides are fully known.
  const demandVsCapacity = (
    !truncated.events && capacityMissingEvents === 0
    && !truncated.interests && interestMissingRecords === 0
    && serviceCapacity != null && activeInterest != null && serviceCapacity > 0
  ) ? Math.round((activeInterest / serviceCapacity) * 100) : null;
  const capacityRiskEvents = (!truncated.events && !truncated.estimates)
    ? events.filter((e) => {
        const ests = estimates.filter((x) => x.event_id === e.id);
        if (!ests.length || e.capacity == null) return false;
        return Math.max(...ests.map((x) => x.estimated_attendance || 0)) >= e.capacity;
      }).length
    : null;

  const allTimes = [];
  [...events, ...tasks, ...reports, ...interests, ...estimates, ...(decisions || [])].forEach((r) => {
    if (r.updated_at) allTimes.push(r.updated_at);
    if (r.created_at) allTimes.push(r.created_at);
  });
  const lastUpdate = allTimes.length ? allTimes.sort().reverse()[0] : null;

  return {
    activeEventCount: truncated.events ? null : activeEvents.length,
    serviceCapacity: truncated.events ? null : serviceCapacity,
    capacityMissingEvents: truncated.events ? null : capacityMissingEvents,
    activeInterest: truncated.interests ? null : activeInterest,
    interestMissingRecords: truncated.interests ? null : interestMissingRecords,
    pastDueTaskCount: truncated.tasks ? null : pastDueTasks.length,
    missingReports,
    staleReports,
    dataCompleteness,
    demandVsCapacity,
    capacityRiskEvents,
    lastUpdate,
  };
}

// Community Leader: only their own assigned work — no system-wide figures.
function leaderMetrics({ tasks, reports, interests }) {
  const today = new Date().toISOString().slice(0, 10);
  const reportedTaskIds = new Set(reports.map((r) => r.outreach_task_id).filter(Boolean));
  const pastDue = tasks.filter((t) => t.due_date && t.due_date < today);
  const activeInterestRecs = interests.filter((i) => i.status === 'Active' || i.status === 'Corrected');
  return {
    openTasks: tasks.filter((t) => t.status !== 'completed').length,
    pastDueTaskCount: pastDue.length,
    missingReports: pastDue.filter((t) => !reportedTaskIds.has(t.id)).length,
    reportsSubmitted: reports.length,
    activeInterest: sumKnown(activeInterestRecs, 'confirmed_interest'),
  };
}

const upcomingEvents = (events) => [...events]
  .sort((a, b) => (a.event_date || '9999').localeCompare(b.event_date || '9999'))
  .slice(0, 5)
  .map(publicEvent);

const recentDecisions = (decisions, events) => {
  const titles = new Map(events.map((e) => [e.id, e.title]));
  return [...decisions]
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 5)
    .map((d) => ({
      id: d.id,
      decision_type: d.decision_type,
      decision_date: d.decision_date,
      event_title: titles.get(d.event_id) || '—',
    }));
};

export default async function(req) {
  // Set once the request is known to be the Dashboard summary, so a failure can
  // answer with a safe message instead of raw backend error text.
  let dashboardRequest = false;
  try {
    const base44 = createClientFromRequest(req);
    // Unauthenticated or invalid-token calls are rejected before any data is
    // read, and the current role always comes from this authenticated session.
    let user = null;
    try { user = await base44.auth.me(); } catch { user = null; }
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { entity, action } = body;
    // The dashboard action is role-shaped across several entities, so it does
    // not name a single entity.
    if (action !== 'dashboard' && !SCHEMA[entity]) {
      return Response.json({ error: 'Unknown entity' }, { status: 400 });
    }
    const table = SCHEMA[entity]?.table;

    if (action === 'list') {
      const access = listAccess(entity, user);
      if (access.mode === 'none') return Response.json({ items: [] });
      const filter = { ...(access.mode === 'filter' ? access.filter : {}) };
      // Soft-deleted Outreach Reports are excluded from every normal query, so
      // they never reach the lists, dashboards, summaries, duplicate detection
      // or demand calculations that read reports.
      if (entity === 'outreach_report') filter.is_deleted = false;
      let items = await listRows(base44, table, {
        filter: Object.keys(filter).length ? filter : null,
        order: body.order || 'created_at',
        ascending: !!body.ascending,
        limit: body.limit || 100,
      });
      // Residents (role "user") receive only the public event fields: the
      // assigned community leaders and author ids are internal outreach
      // information and are never returned to them.
      if (entity === 'event' && user.role === 'user') {
        items = items.map(({ community_leader_ids, created_by_id, updated_by_id, ...rest }) => rest);
      }
      // Community Leader display names are resolved here from rose_user_profiles,
      // so every role (including a leader viewing their own reports) sees the
      // real name. A report that stores no usable leader id stays unresolved.
      let profiles = [];
      if (entity === 'outreach_report') {
        const leaderIds = [...new Set(items.map((r) => r.community_leader_id).filter(Boolean))];
        profiles = profileList(await listProfilesByIds(base44, leaderIds), leaderIds);
      }
      return Response.json({ items, profiles });
    }

    // Role-shaped Dashboard payload. The role always comes from the
    // authenticated Base44 session — a role or user id in the request body is
    // ignored — and only that role's data is read and returned.
    if (action === 'dashboard') {
      dashboardRequest = true;
      const role = user.role;
      // Residents (and any other role) receive no operational dashboard data.
      if (!DASHBOARD_ROLES.includes(role)) {
        return Response.json({ role, scope: 'none' });
      }

      // One row beyond the window is requested, so a full window is detected
      // rather than assumed. A list that came back full is a partial view and
      // the figures derived from it are reported as unknown, never as a
      // confident smaller number.
      const dashboardRows = async (entity, filter) => {
        const rows = await listRows(base44, SCHEMA[entity].table, {
          filter: filter || null,
          order: 'created_at',
          ascending: false,
          limit: DASHBOARD_LIMIT + 1,
        });
        return { rows: rows.slice(0, DASHBOARD_LIMIT), truncated: rows.length > DASHBOARD_LIMIT };
      };

      if (role === 'community_leader') {
        // Own work only. Ownership is taken from the authenticated session id,
        // never from a browser-supplied identifier.
        const [eventsSrc, tasksSrc, reportsSrc, interestsSrc] = await Promise.all([
          dashboardRows('event'),
          dashboardRows('outreach_task', { community_leader_id: user.id }),
          dashboardRows('outreach_report', { community_leader_id: user.id, is_deleted: false }),
          dashboardRows('interest_record', { created_by_id: user.id }),
        ]);
        const mine = eventsSrc.rows.filter((e) => (e.community_leader_ids || []).includes(user.id));
        return Response.json({
          role,
          scope: 'own',
          metrics: leaderMetrics({ tasks: tasksSrc.rows, reports: reportsSrc.rows, interests: interestsSrc.rows }),
          upcomingEvents: upcomingEvents(mine),
        });
      }

      const [eventsSrc, tasksSrc, reportsSrc, interestsSrc, estimatesSrc, decisionsSrc] = await Promise.all([
        dashboardRows('event'),
        dashboardRows('outreach_task'),
        dashboardRows('outreach_report', { is_deleted: false }),
        dashboardRows('interest_record'),
        dashboardRows('estimate_snapshot'),
        dashboardRows('outreach_decision'),
      ]);
      const rows = {
        events: eventsSrc.rows,
        tasks: tasksSrc.rows,
        reports: reportsSrc.rows,
        interests: interestsSrc.rows,
        estimates: estimatesSrc.rows,
        decisions: decisionsSrc.rows,
      };
      const truncated = {
        events: eventsSrc.truncated,
        tasks: tasksSrc.truncated,
        reports: reportsSrc.truncated,
        interests: interestsSrc.truncated,
        estimates: estimatesSrc.truncated,
      };
      const partial = Object.values(truncated).some(Boolean);

      if (role === 'researcher') {
        // Aggregate figures only: no event, task, report or decision records,
        // and no participant identities or contact details leave the server.
        const m = operationalMetrics({ ...rows, truncated });
        return Response.json({
          role,
          scope: 'aggregate',
          partial,
          metrics: {
            activeEventCount: m.activeEventCount,
            serviceCapacity: m.serviceCapacity,
            activeInterest: m.activeInterest,
            pastDueTaskCount: m.pastDueTaskCount,
            missingReports: m.missingReports,
            staleReports: m.staleReports,
            dataCompleteness: m.dataCompleteness,
            demandVsCapacity: m.demandVsCapacity,
            capacityRiskEvents: m.capacityRiskEvents,
          },
        });
      }

      // Administrator / Coordinator: system-wide operational summary plus the
      // management overview. Needs-attention items and the activity feed are
      // derived server-side from the same authorised rows; only counts, record
      // titles and timestamps are returned — never participant-level data.
      // The removed-report audit trail stays Administrator-only, so a
      // Coordinator never receives it.
      let deletedReports = [];
      if (role === 'admin') {
        deletedReports = await listRows(base44, SCHEMA.outreach_report.table, {
          filter: { is_deleted: true },
          select: 'id,event_id,created_at,updated_at',
          limit: 500,
        });
      }
      const [outcomes, registrationCounts] = await Promise.all([
        listRows(base44, SCHEMA.attendance_outcome.table, { limit: 1000 }),
        countAttendanceByEvent(base44),
      ]);
      const management = buildManagement({
        ...rows,
        outcomes, registrationCounts, deletedReports,
      });
      management.overview = overviewWithTruncation(management.overview, truncated);
      const payload = {
        role,
        scope: 'system',
        partial,
        metrics: operationalMetrics({ ...rows, truncated }),
        management,
        upcomingEvents: upcomingEvents(rows.events),
        recentDecisions: recentDecisions(rows.decisions, rows.events),
      };
      if (role === 'admin') {
        payload.audit = { deletedReportCount: deletedReports.length };
      }
      return Response.json(payload);
    }

    // Attendance summary (Phase 2/3). Per-event registration and check-in counts
    // (QR + manual) combined with the event's walk-ins and the recorded outcome.
    // Total arrivals, no-show and capacity utilisation are all calculated here
    // rather than on the client, and individual walk-in records take over from a
    // legacy manual walk-in figure without ever counting both. Event-level
    // attendance management is coordinator/admin only, so no other role
    // (community leader, resident, researcher) receives it.
    if (action === 'summary') {
      if (entity !== 'attendance_outcome') {
        return Response.json({ error: 'summary only supports attendance_outcome' }, { status: 400 });
      }
      if (!isCoord(user)) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const [events, outcomes, counts, walkIns] = await Promise.all([
        listRows(base44, 'rose_events', { limit: 500 }),
        listRows(base44, table, { limit: 500 }),
        countAttendanceByEvent(base44),
        countWalkInsByEvent(base44),
      ]);
      const items = events.map((event) => attendanceSummary({
        event,
        outcome: outcomes.find((o) => o.event_id === event.id) || null,
        counts: counts[event.id] || null,
        walkIns: walkIns[event.id] || null,
      }));
      return Response.json({ items });
    }

    // Recent check-in activity (Phase 3): the latest arrivals with how each one
    // was recorded and which staff member recorded it. Coordinator/admin only,
    // so individual attendance identity never reaches a researcher or any other
    // role. Labels come from the stored profile records or the walk-in entry
    // itself; email addresses are never included.
    if (action === 'activity') {
      if (entity !== 'attendance_outcome') {
        return Response.json({ error: 'activity only supports attendance_outcome' }, { status: 400 });
      }
      if (!isCoord(user)) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const eventId = body.event_id ? String(body.event_id) : null;
      const [registrations, allWalkIns, events] = await Promise.all([
        listRows(base44, 'rose_event_registrations', {
          filter: { status: 'registered' },
          select: 'event_id,base44_user_id,check_in_status,check_in_method,checked_in_at,checked_in_by_user_id',
          limit: 5000,
        }),
        listRows(base44, 'rose_event_walkins', {
          filter: { status: 'active' },
          select: 'event_id,display_name,recorded_at,recorded_by_user_id',
          limit: 5000,
        }),
        listRows(base44, 'rose_events', { select: 'id,title', limit: 500 }),
      ]);
      const scoped = (rows) => (eventId ? rows.filter((r) => r.event_id === eventId) : rows);
      const regs = scoped(registrations);
      const walkIns = scoped(allWalkIns);
      // Display names of the participants (registrations) and of the staff who
      // recorded each arrival, resolved server-side from the profile table.
      const ids = [...new Set([
        ...regs.map((r) => r.base44_user_id),
        ...regs.map((r) => r.checked_in_by_user_id),
        ...walkIns.map((w) => w.recorded_by_user_id),
      ].filter(Boolean))];
      const profiles = await listProfilesByIds(base44, ids);
      const titles = new Map(events.map((e) => [e.id, e.title]));
      const items = buildRecentActivity({
        registrations: regs,
        walkIns,
        profileName: (userId) => (userId ? (profiles.get(userId) || {}).display_name || null : null),
        eventTitle: (id) => titles.get(id) || null,
      });
      return Response.json({ items });
    }

    if (action === 'acknowledge') {
      if (entity !== 'outreach_decision') return Response.json({ error: 'acknowledge only supports outreach_decision' }, { status: 400 });
      if (!body.id) return Response.json({ error: 'id required' }, { status: 400 });
      // Acknowledgement mutates governance state and the audit trail, so it is
      // restricted to coordinator/admin to match the mirrored OutreachDecision
      // update rules (community leaders cannot acknowledge arbitrary decisions).
      if (!isCoord(user)) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const item = await updateRow(base44, table, body.id, {
        acknowledgement_status: 'acknowledged',
        acknowledged_by_id: user.id,
        acknowledged_at: new Date().toISOString(),
      });
      return Response.json({ item });
    }

    // Admin-only view of soft-deleted Outreach Reports. Display names of the
    // admins who deleted them are resolved server-side from the profile table.
    if (action === 'listDeleted') {
      if (entity !== 'outreach_report') return Response.json({ error: 'listDeleted only supports outreach_report' }, { status: 400 });
      if (!isAdmin(user)) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const items = await listRows(base44, table, {
        filter: { is_deleted: true },
        order: 'deleted_at',
        ascending: false,
        limit: 200,
      });
      // Names for both the deleting Admin and the Community Leader the report
      // belongs to, resolved from the profile table.
      const ids = [...new Set([
        ...items.map((r) => r.deleted_by_user_id),
        ...items.map((r) => r.community_leader_id),
      ].filter(Boolean))];
      const profiles = profileList(await listProfilesByIds(base44, ids), ids);
      return Response.json({ items, profiles });
    }

    // Restoring only clears the soft-delete flags. The report content itself is
    // never rewritten, so a restored report is identical to the one removed.
    if (action === 'restore') {
      if (entity !== 'outreach_report') return Response.json({ error: 'restore only supports outreach_report' }, { status: 400 });
      if (!isAdmin(user)) return Response.json({ error: 'Forbidden' }, { status: 403 });
      if (!body.id) return Response.json({ error: 'id required' }, { status: 400 });
      const item = await updateRow(base44, table, body.id, {
        is_deleted: false,
        deleted_at: null,
        deleted_by_user_id: null,
      });
      return Response.json({ item });
    }

    if (!canWrite(entity, action, user)) return Response.json({ error: 'Forbidden' }, { status: 403 });

    if (action === 'create') {
      const data = sanitize(entity, body.data || {});
      if (entity === 'outreach_report') {
        const taskId = data.outreach_task_id;
        const taskRows = taskId ? await listRows(base44, 'rose_outreach_tasks', { filter: { id: taskId }, limit: 1 }) : [];
        const task = taskRows[0];
        if (task) data.event_id = task.event_id;
        if (isLeader(user)) {
          if (!task || task.community_leader_id !== user.id) {
            return Response.json({ error: 'You are not assigned to this outreach task' }, { status: 403 });
          }
          data.community_leader_id = user.id;
        }
        if (isCoord(user)) {
          data.entered_by_user_id = user.id;
          if (!data.community_leader_id && task) data.community_leader_id = task.community_leader_id;
        }
        if (!data.entry_date) data.entry_date = new Date().toISOString().slice(0, 10);
        let reportStatus = 'Submitted';
        if (taskId && data.report_date && data.community_leader_id) {
          const existing = await listRows(base44, 'rose_outreach_reports', { filter: { outreach_task_id: taskId, report_date: data.report_date, community_leader_id: data.community_leader_id, is_deleted: false }, limit: 1 });
          if (existing.length > 0) reportStatus = 'Possible Duplicate';
        }
        data.report_status = reportStatus;
        data.status = 'submitted';
      }
      if (entity === 'interest_record') {
        data.created_by_id = user.id;
        if (isLeader(user)) data.community_leader_id = user.id;
        if (!data.reference_code) {
          data.reference_code = 'INT-' + Math.random().toString(36).slice(2, 8).toUpperCase();
        }
        let status = data.status || 'Active';
        if (data.event_id && data.recorded_date && data.community_leader_id) {
          const existing = await listRows(base44, 'rose_interest_records', { filter: { event_id: data.event_id, recorded_date: data.recorded_date, community_leader_id: data.community_leader_id }, limit: 1 });
          if (existing.length > 0) status = 'Possible Duplicate';
        }
        data.status = status;
      }
      if (entity === 'outreach_decision') data.decided_by_id = user.id;
      if (entity === 'event' || entity === 'outreach_task') data.created_by_id = user.id;
      // Server-side validation: the assigned community_leader_id must belong
      // to an active Community Leader profile. The frontend dropdown filter
      // is not trusted. Base44 remains the auth/authorization source of truth.
      if (entity === 'outreach_task') {
        if (!data.community_leader_id) {
          return Response.json({ error: 'Community leader is required' }, { status: 400 });
        }
        const leader = await getActiveCommunityLeaderProfile(base44, data.community_leader_id);
        if (!leader) {
          return Response.json({ error: 'Selected user is not an active Community Leader' }, { status: 400 });
        }
      }
      // Attendance outcome: total arrivals is calculated from the event's
      // check-ins (QR + manual) and its walk-ins whenever arrival data exists, so
      // a total sent by the frontend is never trusted. An event using individual
      // walk-in records counts those and keeps its legacy manual figure exactly
      // as it was recorded — the two are never added together.
      if (entity === 'attendance_outcome') {
        const counts = await countAttendanceForEvent(base44, data.event_id);
        const walkIns = await countWalkInsForEvent(base44, data.event_id);
        const hasIndividual = walkIns.active > 0;
        const { derived, total, error } = prepareAttendanceWrite({
          checkedIn: counts.checked_in,
          data,
          existing: null,
          hasIndividual,
          individualWalkIns: walkIns.active,
        });
        if (error) return Response.json({ error }, { status: 400 });
        if (hasIndividual) delete data.walk_ins;
        if (derived) data.total_arrivals = total;
      }
      // Event Category, District, Venue Type and Venue Name are required for
      // newly created events; District and Venue Type must be approved values —
      // never free text.
      if (entity === 'event') {
        if (!data.event_category) return Response.json({ error: 'Event category is required' }, { status: 400 });
        const err = categoryError(data);
        if (err) return Response.json({ error: err }, { status: 400 });
        normalizeLocation(data);
        const locErr = locationError(data, true);
        if (locErr) return Response.json({ error: locErr }, { status: 400 });
        // Event Picture: only a JPEG/PNG/WebP image on ROSE storage is accepted,
        // and only its reference is stored — never image bytes.
        const imgErr = normalizeEventImageFields(data, body.data || {});
        if (imgErr) return Response.json({ error: imgErr }, { status: 400 });
      }
      const item = await createRow(base44, table, data);
      return Response.json({ item });
    }

    if (action === 'update') {
      if (!body.id) return Response.json({ error: 'id required' }, { status: 400 });
      const data = sanitize(entity, body.data || {});
      // Community Leader self-service edit. Ownership comes from the stored
      // community_leader_id compared with the authenticated session — never from
      // a client-supplied user id or role. Coordinator and Admin updates keep
      // their existing behaviour untouched.
      if (entity === 'outreach_report' && isLeader(user)) {
        const rows = await listRows(base44, table, { filter: { id: body.id, is_deleted: false }, limit: 1 });
        const existing = rows[0];
        if (!existing) return Response.json({ error: 'Report not found' }, { status: 404 });
        if (existing.community_leader_id !== user.id) {
          return Response.json({ error: 'Forbidden' }, { status: 403 });
        }
        const content = {};
        for (const k of LEADER_EDITABLE_REPORT_FIELDS) if (data[k] !== undefined) content[k] = data[k];
        if (Object.keys(content).length === 0) {
          return Response.json({ error: 'No editable fields supplied' }, { status: 400 });
        }
        // An existing duplicate warning is never cleared by an edit; otherwise
        // the report is marked Updated. The table's updated_at trigger refreshes
        // the edited timestamp the card badge reads.
        const reportStatus = existing.report_status === 'Possible Duplicate' ? 'Possible Duplicate' : 'Updated';
        const item = await updateRow(base44, table, body.id, { ...content, report_status: reportStatus });
        return Response.json({ item });
      }
      // An edited Event Category, District or Venue Type must also be an
      // approved value. Events that predate the location fields stay valid:
      // they are only validated when a value is supplied.
      if (entity === 'event') {
        const err = categoryError(data);
        if (err) return Response.json({ error: err }, { status: 400 });
        normalizeLocation(data);
        const locErr = locationError(data, false);
        if (locErr) return Response.json({ error: locErr }, { status: 400 });
        // Event Picture: replacing keeps one reference only; an explicit null
        // removes the picture and records the source as "none".
        const imgErr = normalizeEventImageFields(data, body.data || {});
        if (imgErr) return Response.json({ error: imgErr }, { status: 400 });
      }
      if (entity === 'event' || entity === 'outreach_task') data.updated_by_id = user.id;
      // Server-side validation: if reassigning a task, the new
      // community_leader_id must belong to an active Community Leader profile.
      if (entity === 'outreach_task' && data.community_leader_id) {
        const leader = await getActiveCommunityLeaderProfile(base44, data.community_leader_id);
        if (!leader) {
          return Response.json({ error: 'Selected user is not an active Community Leader' }, { status: 400 });
        }
      }
      // Attendance outcome: the stored total arrivals always follows the
      // check-in and walk-in data once arrival data exists, and the served / not
      // served figures are validated against that calculated total — they are
      // never changed here, so an outcome that no longer agrees with arrivals is
      // flagged on the Attendance page for the coordinator to update.
      if (entity === 'attendance_outcome') {
        const rows = await listRows(base44, table, { filter: { id: body.id }, limit: 1 });
        const existing = rows[0] || null;
        const eventId = data.event_id || (existing && existing.event_id);
        const counts = await countAttendanceForEvent(base44, eventId);
        const walkIns = await countWalkInsForEvent(base44, eventId);
        const hasIndividual = walkIns.active > 0;
        const { derived, total, error } = prepareAttendanceWrite({
          checkedIn: counts.checked_in,
          data,
          existing,
          hasIndividual,
          individualWalkIns: walkIns.active,
        });
        if (error) return Response.json({ error }, { status: 400 });
        if (hasIndividual) delete data.walk_ins;
        if (derived) data.total_arrivals = total;
      }
      const item = await updateRow(base44, table, body.id, data);
      // Raising an event's capacity frees places for the waiting list. The
      // promotion runs in one locked transaction and only promotes residents
      // who are still waiting and still eligible, so it is safe to run on every
      // capacity edit; a failure here never fails the capacity change itself.
      if (entity === 'event' && body.data && Object.prototype.hasOwnProperty.call(body.data, 'capacity')) {
        try {
          await promoteAfterCapacityChange(base44, body.id);
        } catch {
          // The capacity change stands; the next cancellation or capacity edit
          // picks up the waiting list again.
        }
      }
      return Response.json({ item });
    }

    if (action === 'delete') {
      if (!body.id) return Response.json({ error: 'id required' }, { status: 400 });
      // Outreach Reports are never erased. An Admin soft-deletes the row: the
      // flags are set and the original report content is preserved for audit.
      if (entity === 'outreach_report') {
        const item = await updateRow(base44, table, body.id, {
          is_deleted: true,
          deleted_at: new Date().toISOString(),
          deleted_by_user_id: user.id,
        });
        return Response.json({ item });
      }
      await deleteRow(base44, table, body.id);
      return Response.json({ success: true });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    // Technical detail (database messages, table and column names, provider
    // configuration) is logged server-side only. The Dashboard answer never
    // carries it to the browser.
    if (dashboardRequest) {
      console.error('dashboard summary failed', error);
      return Response.json({ error: 'Dashboard unavailable' }, { status: 500 });
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}
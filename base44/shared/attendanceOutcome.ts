// Attendance outcome rules (Phase 2: QR check-in → attendance summary.
// Phase 3: manual check-in and individual walk-in records).
//
// Definitions:
//   Registered          active registrations                     (status = registered)
//   QR checked in       active registrations checked in by a QR scan
//   Manual checked in   active registrations checked in at the desk
//   Total checked in    QR checked in + manual checked in
//   No-show             Registered - Total checked in             (never negative)
//   Walk-ins            individual walk-in records for the event, or the legacy
//                       manual figure when the event has no individual records
//   Total arrivals      Total checked in + Walk-ins, once arrival data exists
//   Served / Not served the recorded outcome values
//
// Registration counts are always filtered by event_id and by the active status,
// so a cancelled registration counts towards neither Registered nor a check-in,
// and one arrival can never be counted twice. Only counts and the walk-in fields
// needed for a total are read here — no participant identity passes through
// these helpers.
import { listRows } from './supabaseRest.ts';

const TABLE = 'rose_event_registrations';
const ROW_LIMIT = 5000;

export const REGISTRATION_ACTIVE = 'registered';
export const REGISTRATION_CHECKED_IN = 'checked_in';
export const CHECK_IN_METHOD_MANUAL = 'manual';

// Which walk-ins an event is counting: its own individual records, the legacy
// manual figure recorded on the outcome, or nothing recorded yet.
export const WALKINS_INDIVIDUAL = 'individual';
export const WALKINS_LEGACY = 'legacy';
export const WALKINS_NONE = 'none';

function numberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

// Registered / checked-in / no-show counts. Total checked in is always the
// QR + manual split, so the parts and the total can never disagree, and no-show
// is never allowed to go negative.
export function attendanceCounts(counts) {
  const registered = numberOrNull(counts && counts.registered) || 0;
  const qr = numberOrNull(counts && counts.checked_in_qr) || 0;
  const manual = numberOrNull(counts && counts.checked_in_manual) || 0;
  const checkedIn = qr + manual;
  return {
    registered,
    checked_in_qr: qr,
    checked_in_manual: manual,
    checked_in: checkedIn,
    no_show: Math.max(0, registered - checkedIn),
  };
}

// Active registration rows → counts. A row checked in with an unknown method
// (written before the method column existed) counts as a QR check-in, because
// that was the only method at the time.
function countsFromRows(rows) {
  let qr = 0;
  let manual = 0;
  for (const row of rows) {
    if (row.check_in_status !== REGISTRATION_CHECKED_IN) continue;
    if (row.check_in_method === CHECK_IN_METHOD_MANUAL) manual += 1;
    else qr += 1;
  }
  return { registered: rows.length, checked_in_qr: qr, checked_in_manual: manual };
}

// Registered / check-in counts for one event.
export async function countAttendanceForEvent(base44, eventId) {
  if (!eventId) return attendanceCounts(null);
  const rows = await listRows(base44, TABLE, {
    filter: { event_id: eventId, status: REGISTRATION_ACTIVE },
    select: 'check_in_status,check_in_method',
    limit: ROW_LIMIT,
  });
  return attendanceCounts(countsFromRows(rows));
}

// The same counts for every event in one request, so a list view never needs a
// call per event. Returns { [event_id]: { registered, checked_in_qr, checked_in_manual } }.
export async function countAttendanceByEvent(base44) {
  const rows = await listRows(base44, TABLE, {
    filter: { status: REGISTRATION_ACTIVE },
    select: 'event_id,check_in_status,check_in_method',
    limit: ROW_LIMIT,
  });
  const byEvent = {};
  for (const row of rows) {
    (byEvent[row.event_id] = byEvent[row.event_id] || []).push(row);
  }
  const counts = {};
  for (const [eventId, bucket] of Object.entries(byEvent)) counts[eventId] = countsFromRows(bucket);
  return counts;
}

// Which walk-in source an event is using. An event with individual walk-in
// records in play uses those; otherwise its legacy manual figure (if any) still
// stands, so events recorded before Phase 3 keep their numbers — and an event
// whose only individual entries were cancelled falls back to that figure rather
// than losing it.
export function walkInsSource({ hasIndividual, legacyWalkIns }) {
  if (hasIndividual) return WALKINS_INDIVIDUAL;
  return numberOrNull(legacyWalkIns) === null ? WALKINS_NONE : WALKINS_LEGACY;
}

// Effective walk-ins: the individual record count when the event has them,
// otherwise the legacy manual figure. The two sources are never added together,
// so a legacy total can never be double-counted by new individual records.
export function effectiveWalkIns({ individualWalkIns, hasIndividual, legacyWalkIns }) {
  if (hasIndividual) return numberOrNull(individualWalkIns) || 0;
  return numberOrNull(legacyWalkIns);
}

// Real arrival data exists for an event once someone has been checked in (by QR
// or manually) or an individual walk-in has been recorded. Until then the
// recorded total stands exactly as it always has, so events that do not use
// check-in keep their existing recorded figures.
export function totalArrivalsDerived({ checkedIn, hasIndividual = false }) {
  return (numberOrNull(checkedIn) || 0) > 0 || !!hasIndividual;
}

// Total arrivals: the calculated total once arrival data exists, otherwise the
// recorded value unchanged (null when it was never recorded — unknown, never
// silently zero).
export function totalArrivalsFor({ checkedIn, derived, walkIns, recordedTotal }) {
  if (derived) return (numberOrNull(checkedIn) || 0) + (numberOrNull(walkIns) || 0);
  return numberOrNull(recordedTotal);
}

// Total arrivals ÷ capacity × 100. Null when capacity is missing or zero, so
// the screen shows N/A rather than dividing by zero.
export function capacityUtilisation(capacity, totalArrivals) {
  const cap = numberOrNull(capacity);
  const total = numberOrNull(totalArrivals);
  if (cap === null || cap <= 0 || total === null) return null;
  return Math.round((total / cap) * 100);
}

function countProblem(value, label) {
  const n = numberOrNull(value);
  if (n === null) return null;
  if (!Number.isInteger(n)) return `${label} must be a whole number`;
  if (n < 0) return `${label} cannot be negative`;
  return null;
}

// Validation for an attendance outcome, judged against the effective total
// arrivals (the derived one whenever arrival data exists). Returns the message
// to reject the write with, or null when the values are acceptable.
export function outcomeError(values) {
  const walkIns = countProblem(values.walk_ins, 'Walk-ins');
  if (walkIns) return walkIns;
  const served = countProblem(values.people_served, 'People served');
  if (served) return served;
  const notServed = countProblem(values.unmet_demand, 'Not served');
  if (notServed) return notServed;

  const total = numberOrNull(values.total_arrivals);
  if (total === null) return null;
  if (!Number.isInteger(total) || total < 0) return 'Total arrivals must be a whole number of 0 or more';

  const walk = numberOrNull(values.walk_ins);
  if (walk !== null && walk > total) return 'Walk-ins cannot exceed total arrivals';
  const s = numberOrNull(values.people_served);
  const ns = numberOrNull(values.unmet_demand);
  if (s !== null && s > total) return 'People served cannot exceed total arrivals';
  if (ns !== null && ns > total) return 'Not served cannot exceed total arrivals';
  // Served and not served describe the whole of total arrivals, so they are
  // recorded together and must add up exactly.
  if ((s === null) !== (ns === null)) return 'Enter both served and not served so they add up to total arrivals';
  if (s !== null && ns !== null && s + ns !== total) return 'Served and not served must add up to total arrivals';
  return null;
}

// The effective total arrivals for a write, the walk-in figure it was built from
// and the validation error (if any). Once arrival data exists the total is
// calculated here, so any total sent by the frontend is ignored. When individual
// walk-in records are in play the walk-in figure is their count and the stored
// legacy value is left untouched — never overwritten, never added on top.
export function prepareAttendanceWrite({ checkedIn, data, existing, hasIndividual = false, individualWalkIns = 0 }) {
  const merged = { ...(existing || {}), ...data };
  const derived = totalArrivalsDerived({ checkedIn, hasIndividual });
  const walkIns = hasIndividual
    ? (numberOrNull(individualWalkIns) || 0)
    : (data.walk_ins !== undefined ? numberOrNull(data.walk_ins) : (existing ? numberOrNull(existing.walk_ins) : null));
  const total = totalArrivalsFor({ checkedIn, derived, walkIns, recordedTotal: merged.total_arrivals });
  return {
    derived,
    total,
    walkIns,
    error: outcomeError({ ...merged, walk_ins: walkIns, total_arrivals: total }),
  };
}

// True when the recorded outcome no longer agrees with the calculated total
// arrivals after new arrivals were recorded. The screen flags this for the
// coordinator; served / not served are never changed on their own.
function outcomeNeedsUpdate(served, notServed, total) {
  if (served === null || notServed === null || total === null) return false;
  return served + notServed !== total;
}

// One event's attendance summary for the Attendance page. Every figure is
// calculated on the server from the registration, check-in and walk-in rows plus
// the recorded outcome; the client never supplies or recomputes one.
export function attendanceSummary({ event, outcome, counts, walkIns }) {
  const c = attendanceCounts(counts);
  const individual = {
    active: numberOrNull(walkIns && walkIns.active) || 0,
    any: numberOrNull(walkIns && walkIns.any) || 0,
  };
  // Individual records are in play only while at least one of them is active:
  // cancelled entries never count, and an event left with none active keeps the
  // legacy figure it had recorded.
  const hasIndividual = individual.active > 0;
  const legacyWalkIns = outcome ? numberOrNull(outcome.walk_ins) : null;
  const walkInCount = effectiveWalkIns({
    individualWalkIns: individual.active,
    hasIndividual,
    legacyWalkIns,
  });
  const derived = totalArrivalsDerived({ checkedIn: c.checked_in, hasIndividual });
  const total = totalArrivalsFor({
    checkedIn: c.checked_in,
    derived,
    walkIns: walkInCount,
    recordedTotal: outcome ? outcome.total_arrivals : null,
  });
  const served = outcome ? numberOrNull(outcome.people_served) : null;
  const notServed = outcome ? numberOrNull(outcome.unmet_demand) : null;
  return {
    event_id: event.id,
    outcome_id: outcome ? outcome.id : null,
    capacity: numberOrNull(event.capacity),
    registered: c.registered,
    checked_in_qr: c.checked_in_qr,
    checked_in_manual: c.checked_in_manual,
    checked_in: c.checked_in,
    no_show: c.no_show,
    walk_ins: walkInCount,
    walk_ins_source: walkInsSource({ hasIndividual, legacyWalkIns }),
    individual_walk_ins: individual.active,
    cancelled_walk_ins: Math.max(0, individual.any - individual.active),
    legacy_walk_ins: legacyWalkIns,
    total_arrivals: total,
    total_arrivals_derived: derived,
    served,
    not_served: notServed,
    outcome_needs_update: outcomeNeedsUpdate(served, notServed, total),
    recorded_date: outcome ? outcome.recorded_date : null,
    notes: outcome ? outcome.notes : null,
    capacity_utilisation: capacityUtilisation(event.capacity, total),
  };
}
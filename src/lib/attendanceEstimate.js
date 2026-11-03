// Base-attendance resolution for the Attendance comparison (Estimate vs Actual).
// Every estimate is scoped to a single event_id: a value from another event, or a
// global/aggregate estimate, is never used. null means "genuinely no estimate for
// this event" and is displayed as Unknown — never converted to 0.

export const DEFAULT_BASE_RATE = 85;

// The base rate the user last set on the Attendance Estimates page (the same
// device-local key that page writes), so both pages show the same figure.
export function baseRateFromStorage() {
  try {
    const raw = localStorage.getItem('rose.attendance.rates');
    if (!raw) return DEFAULT_BASE_RATE;
    const n = Number(JSON.parse(raw)?.base);
    return isNaN(n) ? DEFAULT_BASE_RATE : n;
  } catch {
    return DEFAULT_BASE_RATE;
  }
}

// Sum of an event's active confirmed interest. null when nothing is known.
export function activeInterestFor(interests, eventId) {
  const recs = interests.filter((i) => i.event_id === eventId && (i.status === 'Active' || i.status === 'Corrected'));
  const known = recs.map((r) => r.confirmed_interest).filter((v) => v !== null && v !== undefined && v !== '');
  return known.length ? known.reduce((s, v) => s + Number(v), 0) : null;
}

// The event's saved estimate snapshot: the latest valid snapshot dated on or
// before the attendance outcome, otherwise the latest valid snapshot. Snapshots
// without a usable estimate are ignored. The data model has no explicit
// "final/selected" snapshot flag, so the snapshot date decides.
export function latestValidSnapshot(estimates, eventId, recordedDate) {
  const valid = estimates
    .filter((s) => s.event_id === eventId && s.estimated_attendance !== null && s.estimated_attendance !== undefined && s.estimated_attendance !== '')
    .sort((a, b) => String(b.snapshot_date || '').localeCompare(String(a.snapshot_date || ''))
      || String(b.created_at || '').localeCompare(String(a.created_at || '')));
  if (valid.length === 0) return null;
  if (recordedDate) {
    const beforeOutcome = valid.find((s) => s.snapshot_date && String(s.snapshot_date) <= String(recordedDate));
    if (beforeOutcome) return beforeOutcome;
  }
  return valid[0];
}

// Base estimate for one event: its saved snapshot when one exists, otherwise its
// own interest-derived base estimate (the same transparent rule the Estimates
// page and the research summary use).
export function resolveBaseEstimate({ eventId, recordedDate, estimates = [], interests = [], baseRate = DEFAULT_BASE_RATE }) {
  const snapshot = latestValidSnapshot(estimates, eventId, recordedDate);
  if (snapshot) return Number(snapshot.estimated_attendance);
  const activeInterest = activeInterestFor(interests, eventId);
  if (activeInterest === null) return null;
  return Math.round((activeInterest * baseRate) / 100);
}

// Difference = Actual attendance - Base estimate, shown as +X / -X / 0.
export function formatDifference(actual, base) {
  if (actual === null || actual === undefined || base === null || base === undefined) return 'Unknown';
  const diff = Number(actual) - Number(base);
  return diff > 0 ? `+${diff}` : `${diff}`;
}
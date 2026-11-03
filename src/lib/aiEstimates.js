// Client helpers for AI historical attendance estimates.
//
// AI snapshots live in the same estimate table as the rule-based snapshots and
// are told apart by estimate_source. They carry no estimated_attendance, so the
// Calculated Estimate, the attendance comparison and the research summary keep
// using rule-based rows only.

export const AI_SOURCE = 'ai_historical';
export const UNAVAILABLE_MESSAGE = 'AI attendance estimate is currently unavailable. Please try again later.';
export const INSUFFICIENT_HISTORY_MESSAGE = 'Insufficient historical data for AI estimate';

// Kept in step with the server-side check in shared/aiEstimate.ts: the same
// fields block generation there, so the page can warn before calling out.
const REQUIRED_EVENT_FIELDS = [
  ['title', 'Event Title'],
  ['event_category', 'Event Category'],
  ['district', 'District'],
  ['venue_type', 'Venue Type'],
  ['capacity', 'Capacity'],
];

const knowable = (v) => v !== null && v !== undefined && String(v).trim() !== '';

export function missingEventFields(event) {
  if (!event) return [];
  return REQUIRED_EVENT_FIELDS.filter(([field]) => !knowable(event[field])).map(([, label]) => label);
}

// Generation is restricted to Coordinators and Admins; the server enforces the
// same rule from the authenticated session.
export function canUseAiEstimates(role) {
  return role === 'coordinator' || role === 'admin';
}

const stamp = (s) => String(s?.ai_generated_at || s?.created_at || '');

export function aiSnapshotsFor(snapshots, eventId) {
  return (snapshots || [])
    .filter((s) => s.estimate_source === AI_SOURCE && s.event_id === eventId)
    .sort((a, b) => stamp(b).localeCompare(stamp(a)));
}

export function latestAiSnapshot(snapshots, eventId) {
  return aiSnapshotsFor(snapshots, eventId)[0] || null;
}

export function formatGeneratedAt(ts) {
  if (!ts) return 'Unknown date';
  const d = new Date(ts);
  return isNaN(d.getTime()) ? 'Unknown date' : d.toLocaleString();
}
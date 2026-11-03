// Recent check-in activity (Phase 3).
//
// One flat, newest-first list of arrivals: QR check-ins and manual check-ins
// (both registration rows) plus walk-in entries. Each item carries the
// participant label, how the arrival was recorded, when, and which staff member
// recorded it.
//
// Coordinator/admin only — the calling function is responsible for that check.
// Labels come from the stored profile record or from the walk-in entry itself;
// email addresses are never included, so a researcher or any other role never
// receives individual attendance identity.
export const ACTIVITY_LIMIT = 15;

export const ACTIVITY_QR = 'qr';
export const ACTIVITY_MANUAL = 'manual';
export const ACTIVITY_WALKIN = 'walk_in';

export function buildRecentActivity({ registrations = [], walkIns = [], profileName = () => null, eventTitle = () => null, limit = ACTIVITY_LIMIT }) {
  const items = [];

  for (const row of registrations) {
    if (row.check_in_status !== 'checked_in' || !row.checked_in_at) continue;
    items.push({
      kind: row.check_in_method === 'manual' ? ACTIVITY_MANUAL : ACTIVITY_QR,
      name: profileName(row.base44_user_id) || 'Registered participant',
      event_id: row.event_id,
      event_title: eventTitle(row.event_id),
      at: row.checked_in_at,
      recorded_by: profileName(row.checked_in_by_user_id),
    });
  }

  for (const row of walkIns) {
    if (row.status !== 'active' || !row.recorded_at) continue;
    items.push({
      kind: ACTIVITY_WALKIN,
      name: row.display_name || 'Walk-in guest',
      event_id: row.event_id,
      event_title: eventTitle(row.event_id),
      at: row.recorded_at,
      recorded_by: profileName(row.recorded_by_user_id),
    });
  }

  return items
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, limit);
}
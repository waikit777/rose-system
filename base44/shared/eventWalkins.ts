// Individual walk-in records (Phase 3).
//
// A walk-in is a person who arrived at an event without registering, so walk-ins
// are NEVER written into rose_event_registrations as if they had registered in
// advance. Each arrival keeps its own row in rose_event_walkins, so individual
// entries are preserved and can be corrected one by one.
//
// Cancelling a walk-in is a soft update (status + cancelled_at + who cancelled
// it): the entry and its attribution stay for audit and it simply stops counting
// towards walk-ins and total arrivals.
//
// Only minimal, non-medical information is stored: an optional display name and
// an optional note. The recording staff member and the timestamp are always
// supplied by the caller from the authenticated session and the server clock.
import { listRows, createRow, updateRow } from './supabaseRest.ts';

const TABLE = 'rose_event_walkins';
const ROW_LIMIT = 5000;

export const WALKIN_ACTIVE = 'active';
export const WALKIN_CANCELLED = 'cancelled';

// Active / ever-recorded walk-in counts for every event, in one request, so a
// list view never needs a call per event. Returns
// { [event_id]: { active, any } }. Counts only — no identity is read.
export async function countWalkInsByEvent(base44) {
  const rows = await listRows(base44, TABLE, { select: 'event_id,status', limit: ROW_LIMIT });
  const counts = {};
  for (const row of rows) {
    const entry = counts[row.event_id] || (counts[row.event_id] = { active: 0, any: 0 });
    entry.any += 1;
    if (row.status === WALKIN_ACTIVE) entry.active += 1;
  }
  return counts;
}

// The same counts for a single event: `active` decides the walk-in figure, while
// `any` (which includes cancelled rows) is only used to report how many entries
// were cancelled and therefore are not being counted.
export async function countWalkInsForEvent(base44, eventId) {
  if (!eventId) return { active: 0, any: 0 };
  const rows = await listRows(base44, TABLE, {
    filter: { event_id: eventId },
    select: 'status',
    limit: ROW_LIMIT,
  });
  return {
    active: rows.filter((r) => r.status === WALKIN_ACTIVE).length,
    any: rows.length,
  };
}

// The individual walk-in entries of one event, newest first.
export async function listWalkInsForEvent(base44, eventId) {
  if (!eventId) return [];
  return await listRows(base44, TABLE, {
    filter: { event_id: eventId },
    order: 'recorded_at',
    ascending: false,
    limit: 200,
  });
}

// Record one walk-in arrival. event_id is the event the desk is working on,
// staffUserId comes from the authenticated session and the timestamp from the
// server — none of them are taken from the request body.
export async function createWalkIn(base44, { eventId, displayName, notes, staffUserId }) {
  const now = new Date().toISOString();
  return await createRow(base44, TABLE, {
    event_id: eventId,
    display_name: displayName || null,
    notes: notes || null,
    status: WALKIN_ACTIVE,
    recorded_at: now,
    recorded_by_user_id: staffUserId,
    updated_at: now,
  });
}

// Cancel a walk-in recorded by mistake. The row is kept, never deleted.
export async function cancelWalkIn(base44, id, staffUserId) {
  const now = new Date().toISOString();
  return await updateRow(base44, TABLE, id, {
    status: WALKIN_CANCELLED,
    cancelled_at: now,
    cancelled_by_user_id: staffUserId,
    updated_at: now,
  });
}
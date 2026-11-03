import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listRows } from '../../shared/supabaseRest.ts';
import { createWalkIn, cancelWalkIn, listWalkInsForEvent, WALKIN_CANCELLED } from '../../shared/eventWalkins.ts';

// Individual walk-in records (Phase 3): a person who arrived without
// registering.
//
// Security:
// - Every action is coordinator/admin only, decided from the authenticated
//   Base44 session — a role sent in the request body is ignored.
// - event_id from the request is validated against a real, non-cancelled event.
//   The recording staff member comes from the session and the timestamp from the
//   server clock; a staff id supplied by the frontend is never stored.
// - Only an optional display name and an optional note are kept: no health
//   information, no contact details, no authentication data.
// - Cancelling is a soft update, so an accidental entry is preserved for audit
//   instead of being erased, and it stops counting towards attendance totals.
// - A walk-in is never written into rose_event_registrations, so it can never be
//   mistaken for a person who registered in advance.

const STAFF_ROLES = ['coordinator', 'admin'];
const MAX_NAME = 120;
const MAX_NOTES = 500;

async function eventById(base44, eventId) {
  if (!eventId) return null;
  const rows = await listRows(base44, 'rose_events', { filter: { id: eventId }, limit: 1 });
  return rows[0] || null;
}

// Free text is trimmed and length-capped; blank input is stored as null so an
// unnamed walk-in stays genuinely unnamed rather than an empty string.
function cleanText(value, max) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!STAFF_ROLES.includes(user.role)) {
      return Response.json({ error: 'Only coordinators and admins can manage walk-ins' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const eventId = body.event_id ? String(body.event_id) : '';

    // The walk-ins recorded for one event, newest first, including any that were
    // cancelled so the desk can see the full history.
    if (body.action === 'list') {
      if (!eventId) return Response.json({ error: 'event_id is required' }, { status: 400 });
      const items = await listWalkInsForEvent(base44, eventId);
      return Response.json({ items });
    }

    // Record one arrival. The event must exist and must not be cancelled.
    if (body.action === 'add') {
      if (!eventId) return Response.json({ error: 'event_id is required' }, { status: 400 });
      const event = await eventById(base44, eventId);
      if (!event) return Response.json({ error: 'Event not found' }, { status: 404 });
      if (event.status === 'cancelled') {
        return Response.json({ error: 'This event is cancelled — walk-ins cannot be recorded' }, { status: 400 });
      }
      const item = await createWalkIn(base44, {
        eventId,
        displayName: cleanText(body.display_name, MAX_NAME),
        notes: cleanText(body.notes, MAX_NOTES),
        staffUserId: user.id,
      });
      return Response.json({ item });
    }

    // Correct an accidental entry. The row is kept; only its status changes, so
    // the original entry, its time and the staff member stay on record.
    if (body.action === 'cancel') {
      const id = body.id ? String(body.id) : '';
      if (!id) return Response.json({ error: 'id is required' }, { status: 400 });
      const rows = await listRows(base44, 'rose_event_walkins', { filter: { id }, limit: 1 });
      const existing = rows[0];
      if (!existing) return Response.json({ error: 'Walk-in not found' }, { status: 404 });
      // Already cancelled: the original cancellation stands, nothing is rewritten.
      if (existing.status === WALKIN_CANCELLED) return Response.json({ item: existing });
      const item = await cancelWalkIn(base44, id, user.id);
      return Response.json({ item });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
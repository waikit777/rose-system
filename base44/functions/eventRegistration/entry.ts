import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listRows } from '../../shared/supabaseRest.ts';
import {
  listRegistrationsForUser,
  countActiveRegistrations,
  countActiveByEvent,
  upsertRegistration,
  cancelRegistration,
  deleteRegistration,
  issueCheckInToken,
  ACTIVE_STATUS,
  CHECKED_IN_STATUS,
} from '../../shared/eventRegistrations.ts';

// Event registration for general residents (role "user").
//
// Registration is a CONFIRMED place at an event — deliberately separate from
// rose_interest_records, which records outreach interest rather than attendance.
//
// Security:
// - base44_user_id is always derived from the authenticated Base44 session; a
//   user id supplied by the frontend is never trusted.
// - Capacity is validated server-side and re-checked after the write, so two
//   concurrent registrations cannot push an event past its capacity.
// - A unique (event_id, base44_user_id) constraint prevents duplicate
//   registrations; a cancelled user is reactivated rather than duplicated.
// - Cancellation updates status + cancelled_at and keeps the row, so history
//   is preserved. Only the caller's own registration is ever touched.
// - Only aggregate counts are returned; participant identities are never
//   exposed to other roles.

const RESIDENT = 'user';
const CLOSED_STATUSES = ['cancelled', 'completed'];

async function eventById(base44, eventId) {
  const rows = await listRows(base44, 'rose_events', { filter: { id: eventId }, limit: 1 });
  return rows[0] || null;
}

// Capacity / registered / remaining summary for one event. `capacity` may be
// null (unlimited), in which case remaining places are unknown, not zero.
function countsFor(event, registered) {
  const capacity = event.capacity == null ? null : Number(event.capacity);
  const remaining = capacity == null ? null : Math.max(0, capacity - registered);
  return {
    registered_count: registered,
    capacity,
    remaining,
    full: capacity != null && registered >= capacity,
  };
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;

    // Aggregate totals only — no participant identity is ever returned.
    if (action === 'counts') {
      const counts = await countActiveByEvent(base44);
      return Response.json({ counts });
    }

    const eventId = body.event_id ? String(body.event_id) : '';
    if (!eventId) return Response.json({ error: 'event_id is required' }, { status: 400 });

    // Capacity/remaining overview plus the caller's OWN registration status.
    // Available to every authenticated role so residents can see remaining
    // places and staff can see the totals.
    if (action === 'state') {
      const event = await eventById(base44, eventId);
      if (!event) return Response.json({ error: 'Event not found' }, { status: 404 });
      const registered = await countActiveRegistrations(base44, eventId);
      const mine = await listRegistrationsForUser(base44, user.id, eventId);
      return Response.json({
        ...countsFor(event, registered),
        my_status: mine.length ? mine[0].status : null,
      });
    }

    // Registering and cancelling are resident-only actions.
    if (user.role !== RESIDENT) {
      return Response.json({ error: 'Only residents can register for events' }, { status: 403 });
    }

    if (action === 'register') {
      const event = await eventById(base44, eventId);
      if (!event) return Response.json({ error: 'Event not found' }, { status: 404 });
      if (CLOSED_STATUSES.includes(event.status)) {
        return Response.json({ error: 'This event is not open for registration' }, { status: 400 });
      }

      const mine = await listRegistrationsForUser(base44, user.id, eventId);
      if (mine[0] && mine[0].status === ACTIVE_STATUS) {
        return Response.json({ error: 'You are already registered for this event' }, { status: 409 });
      }

      const capacity = event.capacity == null ? null : Number(event.capacity);
      const before = await countActiveRegistrations(base44, eventId);
      if (capacity != null && before >= capacity) {
        return Response.json({ error: 'This event is full' }, { status: 409 });
      }

      const row = await upsertRegistration(base44, eventId, user.id);

      // Re-check after the write: if a concurrent registration filled the last
      // place, back this one out rather than exceeding capacity.
      const after = await countActiveRegistrations(base44, eventId);
      if (capacity != null && after > capacity) {
        if (row && row.id) await deleteRegistration(base44, row.id);
        return Response.json({ error: 'This event is full' }, { status: 409 });
      }

      // A QR check-in token is issued for this registration. On a reactivation
      // the previous hash is replaced and the check-in state reset, so the
      // earlier QR code stops working. The raw token is returned only to the
      // resident who just registered, for their own QR code.
      const checkInToken = row && row.id ? await issueCheckInToken(base44, row.id) : null;

      return Response.json({ registration: row, check_in_token: checkInToken, ...countsFor(event, after) });
    }

    if (action === 'cancel') {
      const mine = await listRegistrationsForUser(base44, user.id, eventId);
      const active = mine.find((r) => r.status === ACTIVE_STATUS);
      if (!active) {
        return Response.json({ error: 'You have no active registration for this event' }, { status: 400 });
      }
      // A registration that has already been checked in at the door is part of
      // the event's attendance record. Cancelling it would silently remove a
      // recorded arrival, so it is refused and the row (with its check-in
      // history) is left intact.
      if (active.check_in_status === CHECKED_IN_STATUS) {
        return Response.json(
          { error: 'This registration has already been checked in and cannot be cancelled.' },
          { status: 409 }
        );
      }
      const row = await cancelRegistration(base44, active.id);
      const event = await eventById(base44, eventId);
      const after = await countActiveRegistrations(base44, eventId);
      return Response.json({
        registration: row,
        ...(event ? countsFor(event, after) : {}),
      });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
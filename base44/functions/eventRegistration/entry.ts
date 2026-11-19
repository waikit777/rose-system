import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listRows } from '../../shared/supabaseRest.ts';
import {
  listRegistrationsForUser,
  countActiveRegistrations,
  countActiveByEvent,
  issueCheckInToken,
  ACTIVE_STATUS,
  WAITLISTED_STATUS,
} from '../../shared/eventRegistrations.ts';
import {
  registerPlace,
  joinWaitlist,
  waitlistSummary,
  cancelAndPromote,
} from '../../shared/registrationWaitlist.ts';

// Event registration and waiting list for general residents (role "user").
//
// Registration is a CONFIRMED place at an event — deliberately separate from
// rose_interest_records, which records outreach interest rather than attendance.
//
// Security and correctness:
// - base44_user_id is always derived from the authenticated Base44 session; a
//   user id supplied by the frontend is never trusted.
// - Every capacity decision (register, join the waiting list, cancel, promote)
//   runs inside a Postgres function that locks the event row first, so two
//   simultaneous requests can never push an event past its capacity and a
//   released place is always offered to the waiting list before a new
//   registration.
// - One active participation state per resident per event: the table's unique
//   (event_id, base44_user_id) constraint means a resident can never hold both
//   a confirmed place and a waiting-list entry.
// - Cancellation updates status + cancelled_at and keeps the row, so history is
//   preserved. Only the caller's own entry is ever touched.
// - Only aggregate counts and the caller's own position are returned;
//   participant identities are never exposed to other roles.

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

    // Capacity/remaining overview plus the caller's OWN participation state and
    // waiting-list position. Available to every authenticated role so residents
    // can see remaining places and staff can see the totals.
    if (action === 'state') {
      const event = await eventById(base44, eventId);
      if (!event) return Response.json({ error: 'Event not found' }, { status: 404 });
      const registered = await countActiveRegistrations(base44, eventId);
      const mine = await listRegistrationsForUser(base44, user.id, eventId);
      const myRow = mine[0] || null;
      const waitlist = await waitlistSummary(base44, eventId, user.id);
      return Response.json({
        ...countsFor(event, registered),
        my_status: myRow ? myRow.status : null,
        my_position: myRow && myRow.status === WAITLISTED_STATUS ? waitlist.position : null,
        waitlist_count: waitlist.count,
        event_open: !CLOSED_STATUSES.includes(event.status),
      });
    }

    // Registering, joining the waiting list and cancelling are resident-only.
    if (user.role !== RESIDENT) {
      return Response.json({ error: 'Only residents can register for events' }, { status: 403 });
    }

    if (action === 'register') {
      const result = await registerPlace(base44, eventId, user.id);
      if (result.outcome === 'not_found') return Response.json({ error: 'Event not found' }, { status: 404 });
      if (result.outcome === 'closed') {
        return Response.json({ error: 'This event is not open for registration' }, { status: 400 });
      }
      if (result.outcome === 'already_registered') {
        return Response.json({ error: 'You are already registered for this event' }, { status: 409 });
      }
      if (result.outcome === 'already_waitlisted') {
        return Response.json({ error: 'You are on the waiting list for this event' }, { status: 409 });
      }

      const event = await eventById(base44, eventId);
      const registered = await countActiveRegistrations(base44, eventId);
      const counts = event ? countsFor(event, registered) : {};

      if (result.outcome === 'full') {
        return Response.json(
          { error: 'This event is full. You can join the waiting list instead.', ...counts },
          { status: 409 }
        );
      }
      if (result.outcome !== 'registered' || !result.registration_id) {
        return Response.json({ error: 'Registration could not be completed. Please try again.' }, { status: 409 });
      }

      // A QR check-in token is issued for this confirmed place. It is returned
      // only to the resident who just registered, for their own QR code.
      const checkInToken = await issueCheckInToken(base44, result.registration_id);
      const waitlist = await waitlistSummary(base44, eventId, user.id);
      return Response.json({
        registration_id: result.registration_id,
        check_in_token: checkInToken,
        my_status: ACTIVE_STATUS,
        waitlist_count: waitlist.count,
        ...counts,
      });
    }

    if (action === 'join_waitlist') {
      const result = await joinWaitlist(base44, eventId, user.id);
      if (result.outcome === 'not_found') return Response.json({ error: 'Event not found' }, { status: 404 });
      if (result.outcome === 'closed') {
        return Response.json({ error: 'This event is not open for registration' }, { status: 400 });
      }
      if (result.outcome === 'already_registered') {
        return Response.json({ error: 'You are already registered for this event' }, { status: 409 });
      }

      const event = await eventById(base44, eventId);
      const registered = await countActiveRegistrations(base44, eventId);
      const counts = event ? countsFor(event, registered) : {};
      const waitlist = await waitlistSummary(base44, eventId, user.id);

      // A place opened up between loading the page and pressing the button: the
      // resident can register normally instead of waiting.
      if (result.outcome === 'space_available') {
        return Response.json({ my_status: null, waitlist_count: waitlist.count, ...counts });
      }
      if (result.outcome !== 'waitlisted' && result.outcome !== 'already_waitlisted') {
        return Response.json({ error: 'The waiting list could not be updated. Please try again.' }, { status: 409 });
      }

      return Response.json({
        my_status: WAITLISTED_STATUS,
        my_position: result.waitlist_position ?? waitlist.position,
        waitlist_count: waitlist.count,
        ...counts,
      });
    }

    // Cancelling a confirmed registration and leaving the waiting list are the
    // same operation on the caller's own entry. Only a released confirmed place
    // triggers a promotion; leaving the waiting list never does.
    if (action === 'cancel') {
      const result = await cancelAndPromote(base44, eventId, user.id);
      if (result.outcome === 'not_found') return Response.json({ error: 'Event not found' }, { status: 404 });
      if (result.outcome === 'no_active') {
        return Response.json({ error: 'You have no active registration for this event' }, { status: 400 });
      }
      if (result.outcome === 'checked_in') {
        return Response.json(
          { error: 'This registration has already been checked in and cannot be cancelled.' },
          { status: 409 }
        );
      }

      const event = await eventById(base44, eventId);
      const registered = await countActiveRegistrations(base44, eventId);
      const waitlist = await waitlistSummary(base44, eventId, user.id);
      return Response.json({
        cancelled_status: result.cancelled_status,
        // Whether a waiting resident was promoted — never who they are.
        promoted: Boolean(result.promoted_user_id),
        my_status: 'cancelled',
        waitlist_count: waitlist.count,
        ...(event ? countsFor(event, registered) : {}),
      });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
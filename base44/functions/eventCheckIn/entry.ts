import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listRows } from '../../shared/supabaseRest.ts';
import { listProfilesByIds } from '../../shared/userProfiles.ts';
import {
  ACTIVE_STATUS,
  CANCELLED_STATUS,
  WAITLISTED_STATUS,
  CHECKED_IN_STATUS,
  CHECK_IN_METHOD_MANUAL,
  CHECK_IN_METHOD_QR,
  listRegistrationsForUser,
  listActiveRegistrationsForEvent,
  registrationReference,
  issueCheckInToken,
  hashCheckInToken,
  findRegistrationByTokenHash,
  markCheckedIn,
} from '../../shared/eventRegistrations.ts';

// QR check-in (Phase 1) — token issue for the resident, token validation for
// coordinator/admin scanners.
//
// Security:
// - Both operations derive everything from the authenticated Base44 session.
//   A user id, registration id, role or check-in status supplied by the
//   frontend is never treated as proof of anything.
// - A resident can only ever retrieve the token of their OWN registration.
// - Only a SHA-256 hash of the token is stored, the raw token is never logged,
//   and the QR payload carries no personal data.
// - The check-in write is conditional on the registration still being
//   unchecked, so a repeated scan cannot record a second arrival.
// - Outcomes returned to the scanner are fixed messages; no database or
//   internal error detail is ever passed to the client.

const STAFF_ROLES = ['coordinator', 'admin'];
const TOKEN_PREFIX = 'rose_checkin_';
const MAX_TOKEN_LENGTH = 128;

const OUTCOME = {
  invalid: { result: 'invalid', message: 'Invalid QR code' },
  cancelled: { result: 'cancelled', message: 'Registration cancelled — check-in not allowed' },
  // A waiting-list entry holds no confirmed place, so it can never check in.
  waitlisted: { result: 'not_registered', message: 'On the waiting list — check-in not allowed' },
  invalidState: {
    result: 'invalid_state',
    message: 'Check-in could not be completed. Please contact a coordinator.',
  },
};

// The desk search only runs on a real query: an empty box returns nothing rather
// than the event's whole attendee list.
const MIN_QUERY_LENGTH = 2;
const SEARCH_LIMIT = 20;

// Only enough of an email to confirm which record a search matched. The full
// address is used for matching but never returned to the client, so a search
// result carries no more identity than the desk needs.
function maskEmail(email) {
  if (!email || typeof email !== 'string') return null;
  const [local, domain] = email.split('@');
  if (!domain || !local) return null;
  const hidden = '*'.repeat(Math.max(1, Math.min(6, local.length - 1)));
  return `${local.slice(0, 1)}${hidden}@${domain}`;
}

// An arrival that was already recorded is reported as it stands: the original
// time and method are shown and never overwritten.
function alreadyCheckedIn(registration, displayName, event) {
  return {
    result: 'already_checked_in',
    display_name: displayName,
    event_title: event ? event.title : null,
    checked_in_at: registration ? registration.checked_in_at || null : null,
    check_in_method: registration ? registration.check_in_method || null : null,
  };
}

async function eventById(base44, eventId) {
  if (!eventId) return null;
  const rows = await listRows(base44, 'rose_events', { filter: { id: eventId }, limit: 1 });
  return rows[0] || null;
}

// The name shown to the coordinator after a scan comes from the stored profile
// record. No email or other identity detail is returned.
async function displayNameFor(base44, base44UserId) {
  if (!base44UserId) return null;
  const profiles = await listProfilesByIds(base44, [base44UserId]);
  const profile = profiles.get(base44UserId);
  return profile && profile.display_name ? profile.display_name : null;
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));

    // --- The resident's own QR code ---------------------------------------
    // The token for the caller's own active registration. A token the caller
    // already holds is re-used while it is still the stored one, so reopening
    // the QR does not invalidate the code the resident may already be showing.
    if (body.action === 'qr') {
      const eventId = body.event_id ? String(body.event_id) : '';
      if (!eventId) return Response.json({ error: 'event_id is required' }, { status: 400 });

      const mine = await listRegistrationsForUser(base44, user.id, eventId);
      const active = mine.find((row) => row.status === ACTIVE_STATUS);
      if (!active) {
        const waitlisted = mine.find((row) => row.status === WAITLISTED_STATUS);
        return Response.json({
          error: waitlisted
            ? 'You are on the waiting list. A check-in QR code is issued once you are promoted to a confirmed registration.'
            : 'You have no active registration for this event',
        }, { status: 400 });
      }

      const event = await eventById(base44, eventId);
      const state = {
        registration_id: active.id,
        check_in_status: active.check_in_status || 'not_checked_in',
        checked_in_at: active.checked_in_at || null,
        event_title: event ? event.title : null,
      };
      if (state.check_in_status === CHECKED_IN_STATUS) return Response.json({ ...state, token: null });

      const held = typeof body.token === 'string' ? body.token : '';
      if (held && active.qr_token_hash && (await hashCheckInToken(held)) === active.qr_token_hash) {
        return Response.json({ ...state, token: held, issued: false });
      }

      const token = await issueCheckInToken(base44, active.id);
      return Response.json({ ...state, token, issued: true });
    }

    // --- Scanning, for coordinators and admins ----------------------------
    if (body.action === 'scan') {
      // The role is read from the session. Any role sent in the body is ignored.
      if (!STAFF_ROLES.includes(user.role)) {
        return Response.json({ error: 'Only coordinators and admins can check participants in' }, { status: 403 });
      }

      const token = typeof body.token === 'string' ? body.token.trim() : '';
      if (!token || token.length > MAX_TOKEN_LENGTH || !token.startsWith(TOKEN_PREFIX)) {
        return Response.json(OUTCOME.invalid);
      }

      const tokenHash = await hashCheckInToken(token);
      const registration = await findRegistrationByTokenHash(base44, tokenHash);
      if (!registration) return Response.json(OUTCOME.invalid);

      if (registration.status !== ACTIVE_STATUS) {
        if (registration.status === CANCELLED_STATUS) return Response.json(OUTCOME.cancelled);
        if (registration.status === WAITLISTED_STATUS) return Response.json(OUTCOME.waitlisted);
        return Response.json(OUTCOME.invalidState);
      }

      const event = await eventById(base44, registration.event_id);
      if (!event || event.status === 'cancelled') return Response.json(OUTCOME.invalidState);

      const displayName = await displayNameFor(base44, registration.base44_user_id);

      if (registration.check_in_status === CHECKED_IN_STATUS) {
        return Response.json(alreadyCheckedIn(registration, displayName, event));
      }

      const updated = await markCheckedIn(base44, registration.id, user.id);
      if (!updated) {
        // A simultaneous scan of the same code recorded the check-in first —
        // report the original check-in rather than writing a second one.
        const current = await findRegistrationByTokenHash(base44, tokenHash);
        return Response.json(alreadyCheckedIn(current || registration, displayName, event));
      }

      return Response.json({
        result: 'success',
        display_name: displayName,
        event_title: event.title,
        checked_in_at: updated.checked_in_at,
        check_in_method: updated.check_in_method || CHECK_IN_METHOD_QR,
      });
    }

    // --- Manual check-in, for coordinators and admins ----------------------
    // The desk searches the selected event's active registrations. Only a
    // display name, a masked email and the registration reference come back.
    if (body.action === 'manual_search') {
      if (!STAFF_ROLES.includes(user.role)) {
        return Response.json({ error: 'Only coordinators and admins can check participants in' }, { status: 403 });
      }
      const eventId = body.event_id ? String(body.event_id) : '';
      if (!eventId) return Response.json({ error: 'event_id is required' }, { status: 400 });
      const query = typeof body.query === 'string' ? body.query.trim() : '';
      if (query.length < MIN_QUERY_LENGTH) return Response.json({ results: [] });

      const registrations = await listActiveRegistrationsForEvent(base44, eventId);
      const profiles = await listProfilesByIds(base44, registrations.map((r) => r.base44_user_id));
      const needle = query.toLowerCase();

      const results = registrations
        .map((row) => ({ row, profile: profiles.get(row.base44_user_id) || null }))
        .filter(({ row, profile }) => {
          const name = profile && profile.display_name ? profile.display_name : '';
          const email = profile && profile.email ? profile.email : '';
          return name.toLowerCase().includes(needle)
            || email.toLowerCase().includes(needle)
            || String(registrationReference(row.id) || '').toLowerCase() === needle;
        })
        .slice(0, SEARCH_LIMIT)
        .map(({ row, profile }) => ({
          registration_id: row.id,
          reference: registrationReference(row.id),
          display_name: profile && profile.display_name ? profile.display_name : null,
          email_masked: maskEmail(profile && profile.email),
          check_in_status: row.check_in_status || 'not_checked_in',
          checked_in_at: row.checked_in_at || null,
          check_in_method: row.check_in_method || null,
        }));

      return Response.json({ results });
    }

    // --- Manual check-in, for coordinators and admins ----------------------
    // The registration must belong to the event the desk is working on, must
    // still be active and must not already be checked in. The write is
    // conditional on the row still being unchecked, so two desks acting on the
    // same registration can never record two arrivals.
    if (body.action === 'manual') {
      if (!STAFF_ROLES.includes(user.role)) {
        return Response.json({ error: 'Only coordinators and admins can check participants in' }, { status: 403 });
      }
      const eventId = body.event_id ? String(body.event_id) : '';
      const registrationId = body.registration_id ? String(body.registration_id) : '';
      if (!eventId || !registrationId) {
        return Response.json({ error: 'event_id and registration_id are required' }, { status: 400 });
      }

      const rows = await listRows(base44, 'rose_event_registrations', { filter: { id: registrationId }, limit: 1 });
      const registration = rows[0];
      if (!registration) return Response.json({ result: 'invalid', message: 'Registration not found' }, { status: 404 });
      // A registration can only ever be checked in for its own event.
      if (registration.event_id !== eventId) {
        return Response.json({ error: 'This registration is not for the selected event' }, { status: 400 });
      }
      if (registration.status !== ACTIVE_STATUS) {
        if (registration.status === CANCELLED_STATUS) return Response.json(OUTCOME.cancelled);
        if (registration.status === WAITLISTED_STATUS) return Response.json(OUTCOME.waitlisted);
        return Response.json(OUTCOME.invalidState);
      }

      const event = await eventById(base44, eventId);
      if (!event || event.status === 'cancelled') return Response.json(OUTCOME.invalidState);

      const displayName = await displayNameFor(base44, registration.base44_user_id);
      if (registration.check_in_status === CHECKED_IN_STATUS) {
        return Response.json(alreadyCheckedIn(registration, displayName, event));
      }

      const updated = await markCheckedIn(base44, registration.id, user.id, CHECK_IN_METHOD_MANUAL);
      if (!updated) {
        const current = (await listRows(base44, 'rose_event_registrations', { filter: { id: registrationId }, limit: 1 }))[0];
        return Response.json(alreadyCheckedIn(current || registration, displayName, event));
      }

      return Response.json({
        result: 'success',
        display_name: displayName,
        event_title: event.title,
        checked_in_at: updated.checked_in_at,
        check_in_method: CHECK_IN_METHOD_MANUAL,
      });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    // Internal failures are reported generically: no database, token or auth
    // detail is ever returned to the client or written to the response.
    return Response.json({ ...OUTCOME.invalidState, status: 'invalid_state' }, { status: 500 });
  }
}
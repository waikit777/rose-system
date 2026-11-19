// Helpers for the rose_event_registrations table.
//
// A registration is a CONFIRMED place at an event — a different concept from an
// interest record (which records outreach interest, not attendance). All access
// goes through the existing secure server-side pattern: the backend calls
// PostgREST with the project's service_role key, while the table itself has RLS
// enabled with no public policies so nothing else can reach it.
//
// Only non-secret fields are read or written. The Base44 user id is always
// supplied by the caller from the authenticated session, never from a request
// body, and no participant identity is ever returned to other roles.
import { listRows, upsertRow, updateRow, updateRowWhere, deleteRow } from './supabaseRest.ts';
import { getSupabase } from './supabaseClient.ts';

const TABLE = 'rose_event_registrations';

export const ACTIVE_STATUS = 'registered';
export const CANCELLED_STATUS = 'cancelled';
// A waiting-list entry holds no confirmed place: it is never counted towards
// capacity, never issued a check-in token and never treated as an attendee.
export const WAITLISTED_STATUS = 'waitlisted';

// Registration rows for one user, optionally narrowed to a single event.
export async function listRegistrationsForUser(base44, base44UserId, eventId) {
  const filter = { base44_user_id: base44UserId };
  if (eventId) filter.event_id = eventId;
  return await listRows(base44, TABLE, { filter, limit: 500 });
}

// Number of active (confirmed) registrations for a single event.
export async function countActiveRegistrations(base44, eventId) {
  const rows = await listRows(base44, TABLE, {
    filter: { event_id: eventId, status: ACTIVE_STATUS },
    select: 'id',
    limit: 2000,
  });
  return rows.length;
}

// Active registration totals per event, in one request, so list views never
// need a call per event. Returns { [event_id]: count }. Aggregates only —
// no participant identity is included.
export async function countActiveByEvent(base44) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const url = new URL(`https://${projectRef}.supabase.co/rest/v1/${TABLE}`);
  url.searchParams.set('select', 'event_id');
  url.searchParams.set('status', `eq.${ACTIVE_STATUS}`);
  url.searchParams.set('limit', '5000');
  const res = await fetch(url, {
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase list ${TABLE} failed: ${res.status}`);
  const rows = await res.json();
  const counts = {};
  for (const r of rows) counts[r.event_id] = (counts[r.event_id] || 0) + 1;
  return counts;
}

// Confirm (or re-confirm) a place for (event, user). The unique
// (event_id, base44_user_id) constraint lets PostgREST merge into an existing
// row, so a user who cancelled earlier is reactivated instead of duplicated.
export async function upsertRegistration(base44, eventId, base44UserId) {
  const now = new Date().toISOString();
  return await upsertRow(
    base44,
    TABLE,
    {
      event_id: eventId,
      base44_user_id: base44UserId,
      status: ACTIVE_STATUS,
      registered_at: now,
      cancelled_at: null,
      updated_at: now,
    },
    { onConflict: 'event_id,base44_user_id' }
  );
}

// Cancel a registration: status + cancelled_at are updated and the row is
// kept, so cancellation history is preserved. The row is never deleted.
export async function cancelRegistration(base44, id) {
  const now = new Date().toISOString();
  return await updateRow(base44, TABLE, id, {
    status: CANCELLED_STATUS,
    cancelled_at: now,
    updated_at: now,
  });
}

// Remove a registration row outright. Used only to back out a just-created
// registration that lost a capacity race — never for a user cancellation.
export async function deleteRegistration(base44, id) {
  return await deleteRow(base44, TABLE, id);
}

// Active registrations for one event. Used by the manual check-in search and by
// the recent-activity list. No participant identity is included here: callers
// resolve display names from the stored profile records themselves.
export async function listActiveRegistrationsForEvent(base44, eventId, opts = {}) {
  if (!eventId) return [];
  return await listRows(base44, TABLE, {
    filter: { event_id: eventId, status: ACTIVE_STATUS },
    limit: opts.limit || 2000,
  });
}

// A short, human-readable reference for a registration (the first 8 characters
// of its id). It identifies the registration at the desk without exposing any
// participant detail, and is derived the same way wherever it is shown or
// searched for, so a reference typed into the search box always matches.
export function registrationReference(registrationId) {
  if (!registrationId) return null;
  return String(registrationId).replace(/-/g, '').slice(0, 8).toUpperCase();
}

// ---------------------------------------------------------------------------
// QR check-in tokens
//
// The QR code carries only an opaque token: no email, name, user id, event id
// or registration id is encoded in it. Only a SHA-256 hash of the token is
// stored, so the table itself can never be used to produce a working code, and
// the raw token is only ever returned to the resident who owns the
// registration. Tokens are never logged.
// ---------------------------------------------------------------------------

export const CHECKED_IN_STATUS = 'checked_in';
export const NOT_CHECKED_IN_STATUS = 'not_checked_in';
export const CHECK_IN_METHOD_QR = 'qr';
// Phase 3: a check-in recorded at the desk instead of by scanning a QR code.
export const CHECK_IN_METHOD_MANUAL = 'manual';

const TOKEN_PREFIX = 'rose_checkin_';

// 32 random bytes from the platform CSPRNG, hex encoded.
function randomCheckInToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let hex = '';
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0');
  return TOKEN_PREFIX + hex;
}

// SHA-256 of a token, hex encoded. The same function is used when a token is
// issued and when one is scanned, so the stored hash is the only lookup key.
export async function hashCheckInToken(token) {
  const bytes = new TextEncoder().encode(String(token));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Issue a fresh token for a registration: the stored hash is replaced, so any
// code issued before this moment stops working, and the check-in state is reset.
// Returns the raw token, for the owner's own QR code only.
export async function issueCheckInToken(base44, registrationId) {
  const token = randomCheckInToken();
  const now = new Date().toISOString();
  await updateRow(base44, TABLE, registrationId, {
    qr_token_hash: await hashCheckInToken(token),
    qr_issued_at: now,
    check_in_status: NOT_CHECKED_IN_STATUS,
    checked_in_at: null,
    checked_in_by_user_id: null,
    check_in_method: null,
    updated_at: now,
  });
  return token;
}

// The registration a scanned token belongs to, or null when nothing matches.
export async function findRegistrationByTokenHash(base44, tokenHash) {
  if (!tokenHash) return null;
  const rows = await listRows(base44, TABLE, { filter: { qr_token_hash: tokenHash }, limit: 1 });
  return rows[0] || null;
}

// Record the check-in. The update only applies while the row is still
// unchecked, so a repeated or simultaneous scan (or a second desk) cannot record
// a second arrival. Returns the updated row, or null when it was already checked
// in — the caller then reports the original check-in instead of overwriting it.
// The method records how the arrival was captured (QR scan or manual desk
// check-in) and the staff id is the authenticated caller's, never a request body.
export async function markCheckedIn(base44, registrationId, staffUserId, method = CHECK_IN_METHOD_QR) {
  const now = new Date().toISOString();
  const rows = await updateRowWhere(
    base44,
    TABLE,
    { id: registrationId, check_in_status: NOT_CHECKED_IN_STATUS },
    {
      check_in_status: CHECKED_IN_STATUS,
      checked_in_at: now,
      checked_in_by_user_id: staffUserId,
      check_in_method: method,
      updated_at: now,
    }
  );
  return rows[0] || null;
}
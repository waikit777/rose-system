// Waiting list and automatic promotion for event registrations.
//
// All capacity decisions are made inside Postgres functions that take a row
// lock on the event before they count, claim or promote, so two simultaneous
// registrations or cancellations can never push an event past its capacity.
// This module only sequences those calls and decides who is eligible.
import { listRows, rpc } from './supabaseRest.ts';
import { listProfilesByIds } from './userProfiles.ts';
import { WAITLISTED_STATUS } from './eventRegistrations.ts';

const TABLE = 'rose_event_registrations';
const EVENTS = 'rose_events';
const APP_URL = 'https://rose-reach-flow.base44.app';

// FIFO order: the earliest waitlisted_at first, ties broken by row id so the
// order is stable and deterministic for identical timestamps.
function byWaitlistOrder(a, b) {
  const at = a.waitlisted_at || '';
  const bt = b.waitlisted_at || '';
  if (at !== bt) return at < bt ? -1 : 1;
  return a.id < b.id ? -1 : 1;
}

// The event's waiting list in FIFO order. No identity is returned to any
// caller: only the owning resident ever sees their own position.
export async function listWaitlist(base44, eventId) {
  if (!eventId) return [];
  const rows = await listRows(base44, TABLE, {
    filter: { event_id: eventId, status: WAITLISTED_STATUS },
    select: 'id,event_id,base44_user_id,waitlisted_at,created_at',
    limit: 1000,
  });
  return rows.sort(byWaitlistOrder);
}

// Waiting list size and the caller's own place in the queue.
export async function waitlistSummary(base44, eventId, userId) {
  const rows = await listWaitlist(base44, eventId);
  const index = rows.findIndex((row) => row.base44_user_id === userId);
  return { count: rows.length, position: index >= 0 ? index + 1 : null };
}

// A waitlisted resident stays eligible while their account is still an active
// resident account. A missing profile is treated as unknown, not as ineligible.
export async function eligibleCandidates(base44, eventId) {
  const rows = await listWaitlist(base44, eventId);
  if (rows.length === 0) return [];
  const profiles = await listProfilesByIds(base44, rows.map((row) => row.base44_user_id));
  return rows.filter((row) => {
    const profile = profiles.get(row.base44_user_id);
    if (!profile) return true;
    const activeAccount = !profile.status || profile.status === 'active';
    const stillResident = !profile.role_snapshot || profile.role_snapshot === 'user';
    return activeAccount && stillResident;
  });
}

// --- Transactional operations ------------------------------------------------

// Claim a confirmed place. Returns { outcome, registration_id } where outcome is
// registered | full | closed | already_registered | already_waitlisted.
export async function registerPlace(base44, eventId, userId) {
  const rows = await rpc(base44, 'rose_register_place', { p_event: eventId, p_user: userId });
  return rows[0] || { outcome: 'error', registration_id: null };
}

// Join the waiting list. Returns { outcome, registration_id, waitlist_position }
// where outcome is waitlisted | space_available | closed | already_registered |
// already_waitlisted.
export async function joinWaitlist(base44, eventId, userId) {
  const rows = await rpc(base44, 'rose_join_waitlist', { p_event: eventId, p_user: userId });
  return rows[0] || { outcome: 'error', registration_id: null, waitlist_position: null };
}

// Cancel the caller's own confirmed registration or waiting-list entry. When a
// confirmed place is released, the first eligible candidate is promoted inside
// the same transaction, so the place can never be taken by a new registration.
export async function cancelRegistration(base44, eventId, userId, candidateIds) {
  const rows = await rpc(base44, 'rose_cancel_registration', {
    p_event: eventId,
    p_user: userId,
    p_candidates: candidateIds,
  });
  return rows[0] || { outcome: 'error', cancelled_status: null, promoted_user_id: null };
}

// Promote as many eligible candidates as the event has free places for.
export async function promoteWaitlisted(base44, eventId, candidateIds) {
  if (!candidateIds || candidateIds.length === 0) return [];
  return await rpc(base44, 'rose_promote_waitlist', {
    p_event: eventId,
    p_candidates: candidateIds,
  });
}

// --- Notification ------------------------------------------------------------

// Sent only after the promotion has been persisted, and only to the promoted
// resident. Nothing about the resident who cancelled is included.
export async function notifyPromotion(base44, eventId, userId) {
  const events = await listRows(base44, EVENTS, { filter: { id: eventId }, limit: 1 });
  const event = events[0];
  if (!event) return false;

  const profiles = await listProfilesByIds(base44, [userId]);
  const profile = profiles.get(userId);
  if (!profile || !profile.email) return false;

  const firstName = profile.display_name ? String(profile.display_name).split(' ')[0] : 'there';
  const location = event.venue_name || event.location || 'Venue to be confirmed';

  await base44.asServiceRole.integrations.Core.SendEmail({
    to: profile.email,
    template_name: 'RegistrationConfirmed',
    category: 'transactional',
    variables: {
      first_name: firstName,
      event_title: event.title || 'the event',
      event_date: event.event_date || 'Date to be confirmed',
      event_location: location,
      app_url: APP_URL,
    },
  });
  return true;
}

// Notify every resident promoted by one operation. A delivery failure never
// undoes a promotion that is already committed.
async function notifyPromoted(base44, eventId, userIds) {
  for (const userId of userIds) {
    if (!userId) continue;
    try {
      await notifyPromotion(base44, eventId, userId);
    } catch {
      // The registration stands; the resident still sees it in ROSE.
    }
  }
}

// --- Callers -----------------------------------------------------------------

// A confirmed resident cancels: cancel, promote one eligible waitlisted
// resident atomically, then notify the promoted resident.
export async function cancelAndPromote(base44, eventId, userId) {
  const candidates = await eligibleCandidates(base44, eventId);
  const result = await cancelRegistration(base44, eventId, userId, candidates.map((row) => row.id));
  if (result.promoted_user_id) {
    await notifyPromoted(base44, eventId, [result.promoted_user_id]);
  }
  return result;
}

// Event capacity was raised: fill the new places from the waiting list, in
// order, and notify each resident promoted.
export async function promoteAfterCapacityChange(base44, eventId) {
  const candidates = await eligibleCandidates(base44, eventId);
  if (candidates.length === 0) return [];
  const promoted = await promoteWaitlisted(base44, eventId, candidates.map((row) => row.id));
  await notifyPromoted(base44, eventId, promoted.map((row) => row.promoted_user_id));
  return promoted;
}
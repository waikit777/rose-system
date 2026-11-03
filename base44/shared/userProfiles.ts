// Shared helpers for the rose_user_profiles Supabase table.
// Base44 is the authentication source of truth; this table stores only
// non-secret application profile metadata (display name, role snapshot).
// Identity (base44_user_id, email, role) is always derived from the
// authenticated Base44 session on the server side — never trusted from
// the client. No passwords, hashes, tokens, or secrets are ever written.
import { listRows, upsertRow } from './supabaseRest.ts';
import { getSupabase } from './supabaseClient.ts';

const TABLE = 'rose_user_profiles';

// Resolve a safe display-name fallback from the Base44 session, using no
// secrets and no PII beyond what the session already exposes.
function fallbackName(user, providedName) {
  if (providedName && String(providedName).trim()) return String(providedName).trim();
  if (user.full_name && String(user.full_name).trim()) return String(user.full_name).trim();
  if (user.display_name && String(user.display_name).trim()) return String(user.display_name).trim();
  if (user.email) return String(user.email).split('@')[0];
  return null;
}

// The self-declared gender options ROSE accepts. Stored as a short code; the
// label shown in the UI lives in src/lib/profileOptions.js. Gender is optional
// and is never used for authentication, authorisation or access control.
export const PROFILE_GENDERS = ['male', 'female', 'non_binary', 'prefer_not_to_say'];

// Canonical gender code, '' for "not specified", or null when the value is not
// one of the supported options.
export function normalizeGender(value) {
  if (value === null || value === undefined) return '';
  const raw = String(value).trim();
  if (!raw) return '';
  return PROFILE_GENDERS.includes(raw) ? raw : null;
}

export const MAX_AVATAR_URL_LENGTH = 500;
// ROSE file storage hosts (the platform's own storage). A photo uploaded
// through ROSE storage is served from one of these.
const AVATAR_HOSTS = ['base44.app', 'media.base44.com', 'static.wixstatic.com'];
const AVATAR_HOST_SUFFIXES = ['.base44.app', '.wixstatic.com'];
const AVATAR_FILE_EXT = /\.(jpe?g|png|webp)$/i;
const isStorageHost = (host) =>
  AVATAR_HOSTS.includes(host) || AVATAR_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));

// A profile photo is stored only as a reference. Accept a secure URL on ROSE's
// own file storage that points at an image file; anything else (data URIs,
// other hosts, executables, scripts) is refused. null/'' clears the photo.
export function validateAvatarUrl(value) {
  if (value === null || value === undefined) return { ok: true, value: null };
  const raw = String(value).trim();
  if (!raw) return { ok: true, value: null };
  if (raw.length > MAX_AVATAR_URL_LENGTH) {
    return { ok: false, error: 'Profile photo link is too long' };
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, error: 'Profile photo link is not valid' };
  }
  if (url.protocol !== 'https:') {
    return { ok: false, error: 'Profile photo must use a secure https link' };
  }
  if (!isStorageHost(url.hostname)) {
    return { ok: false, error: 'Profile photo must be uploaded through ROSE storage' };
  }
  if (!AVATAR_FILE_EXT.test(url.pathname)) {
    return { ok: false, error: 'Profile photo must be a JPEG, PNG or WebP image' };
  }
  return { ok: true, value: raw };
}

// Upsert the current user's profile row. Derives id/email/role from the
// authenticated Base44 user. Does not overwrite an existing display_name
// unless overwriteName is true. Returns the upserted row.
// gender / avatarUrl are only written when the caller passes them: undefined
// leaves the stored value untouched, while '' / null clears it.
export async function syncUserProfile(base44, user, opts = {}) {
  const { overwriteName = false, displayName = null, gender, avatarUrl } = opts;
  const existing = await listRows(base44, TABLE, { filter: { base44_user_id: user.id }, limit: 1 });
  const row = {
    base44_user_id: user.id,
    email: user.email || null,
    role_snapshot: user.role || null,
    status: 'active',
    updated_at: new Date().toISOString(),
  };
  if (overwriteName) {
    row.display_name = fallbackName(user, displayName);
  } else if (existing[0] && existing[0].display_name) {
    row.display_name = existing[0].display_name; // preserve existing
  } else {
    row.display_name = fallbackName(user, null); // backfill new/empty
  }
  if (gender !== undefined) row.gender = gender || null;
  if (avatarUrl !== undefined) row.avatar_url = avatarUrl || null;
  return await upsertRow(base44, TABLE, row, { onConflict: 'base44_user_id' });
}

// Fetch profile rows for a set of Base44 user IDs. Returns a Map keyed by
// base44_user_id for quick merging into assignee lists.
export async function listProfilesByIds(base44, ids) {
  if (!ids || ids.length === 0) return new Map();
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const url = new URL(`https://${projectRef}.supabase.co/rest/v1/${TABLE}`);
  url.searchParams.set('select', 'base44_user_id,display_name,email,role_snapshot,status');
  url.searchParams.set('base44_user_id', `in.(${ids.join(',')})`);
  const res = await fetch(url, {
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase list ${TABLE} failed: ${res.status}`);
  const rows = await res.json();
  const map = new Map();
  for (const r of rows) map.set(r.base44_user_id, r);
  return map;
}

// List active Community Leader profiles eligible for outreach task
// assignment. Returns only the non-secret fields the UI needs. Base44
// remains the authentication/authorization source of truth; role_snapshot
// is a non-authoritative copy used only for display, never for granting
// access. No passwords, tokens, or secrets are read or returned.
export async function listActiveAssigneeProfiles(base44) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const url = new URL(`https://${projectRef}.supabase.co/rest/v1/${TABLE}`);
  url.searchParams.set('select', 'base44_user_id,display_name,email,role_snapshot,status');
  url.searchParams.set('status', 'eq.active');
  url.searchParams.set('role_snapshot', 'eq.community_leader');
  url.searchParams.set('order', 'display_name.asc');
  url.searchParams.set('limit', '500');
  const res = await fetch(url, {
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase list ${TABLE} failed: ${res.status}`);
  return await res.json();
}

// Validate that a base44_user_id maps to an active Community Leader profile.
// Used for server-side validation when assigning outreach tasks — the
// frontend dropdown filter is not trusted. Returns the profile row when
// valid, or null otherwise. No secrets are read or returned.
export async function getActiveCommunityLeaderProfile(base44, base44UserId) {
  if (!base44UserId) return null;
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const url = new URL(`https://${projectRef}.supabase.co/rest/v1/${TABLE}`);
  url.searchParams.set('select', 'base44_user_id,display_name,email,role_snapshot,status');
  url.searchParams.set('base44_user_id', `eq.${base44UserId}`);
  url.searchParams.set('status', 'eq.active');
  url.searchParams.set('role_snapshot', 'eq.community_leader');
  url.searchParams.set('limit', '1');
  const res = await fetch(url, {
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase lookup ${TABLE} failed: ${res.status}`);
  const rows = await res.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

// List all active profiles (every role) for the admin user-management view.
// Returns only non-secret fields. role_snapshot is a non-authoritative copy
// for display; Base44 remains the role source of truth. No secrets are read.
export async function listAllActiveProfiles(base44) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const url = new URL(`https://${projectRef}.supabase.co/rest/v1/${TABLE}`);
  url.searchParams.set('select', 'base44_user_id,display_name,email,role_snapshot,status');
  url.searchParams.set('status', 'eq.active');
  url.searchParams.set('order', 'role_snapshot.asc');
  url.searchParams.set('limit', '500');
  const res = await fetch(url, {
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase list ${TABLE} failed: ${res.status}`);
  return await res.json();
}

// Best-effort count of admin profiles for the last-admin guard. Uses the
// role_snapshot projection (the authoritative Base44 role cannot be listed
// from a backend function) — accurate for users who have logged in or had
// their role synced. No secrets are read.
export async function countAdminProfiles(base44) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const url = new URL(`https://${projectRef}.supabase.co/rest/v1/${TABLE}`);
  url.searchParams.set('select', 'base44_user_id');
  url.searchParams.set('status', 'eq.active');
  url.searchParams.set('role_snapshot', 'eq.admin');
  url.searchParams.set('limit', '500');
  const res = await fetch(url, {
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase count ${TABLE} failed: ${res.status}`);
  const rows = await res.json();
  return Array.isArray(rows) ? rows.length : 0;
}

// Upsert a target user's profile row after an authoritative Base44 role
// change. Preserves the existing display_name; sets email/role_snapshot/status
// from the Base44 user object. Does not touch authentication or identity.
export async function upsertProfileForTarget(base44, targetUser) {
  const existing = await listRows(base44, TABLE, {
    filter: { base44_user_id: targetUser.id },
    limit: 1,
    select: 'base44_user_id,display_name,email',
  });
  const prev = existing[0] || null;
  const row = {
    base44_user_id: targetUser.id,
    email: targetUser.email || (prev && prev.email) || null,
    role_snapshot: targetUser.role || null,
    status: 'active',
    updated_at: new Date().toISOString(),
  };
  row.display_name = (prev && prev.display_name) || fallbackName(targetUser, null);
  return await upsertRow(base44, TABLE, row, { onConflict: 'base44_user_id' });
}
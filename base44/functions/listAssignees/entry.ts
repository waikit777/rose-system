import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listActiveAssigneeProfiles } from '../../shared/userProfiles.ts';

// Lists assignees for outreach task dropdowns, sourced from the
// rose_user_profiles Supabase projection (not base44.asServiceRole.entities.User,
// which is unavailable in backend functions).
//
// Authorization is derived from the authenticated Base44 session only — never
// from role_snapshot. Only coordinators/admins may list assignees. The returned
// role_snapshot is a non-authoritative copy for display/sorting only; protected
// actions elsewhere still verify the live Base44 user and role.
// No passwords, tokens, or secrets are read or returned.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'coordinator' && user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const profiles = await listActiveAssigneeProfiles(base44);

    // Map to the shape the UI expects. `id` is the base44_user_id so the
    // selected value is stored directly as community_leader_id. display_name is
    // the primary label; the email username (not the full address) is the
    // fallback when display_name is missing. Only active Community Leaders
    // are returned (coordinators/admins/researchers are excluded).
    const assignees = profiles
      .map((p) => ({
        id: p.base44_user_id,
        display_name: (p.display_name && String(p.display_name).trim())
          ? String(p.display_name).trim()
          : (p.email ? String(p.email).split('@')[0] : null),
        email: p.email || null,
        role: p.role_snapshot || null,
        status: p.status || null,
      }))
      .filter((a) => a.id)
      .sort((a, b) => (a.display_name || '').localeCompare(b.display_name || ''));

    return Response.json({ assignees });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
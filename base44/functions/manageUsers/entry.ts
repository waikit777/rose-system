import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import {
  listAllActiveProfiles,
  countAdminProfiles,
  upsertProfileForTarget,
} from '../../shared/userProfiles.ts';

// Admin-only user management.
//   action: 'list'       -> returns active ROSE profiles for the management table
//   action: 'updateRole' -> changes a target user's authoritative Base44 role,
//                           then syncs rose_user_profiles.role_snapshot
//
// Safety:
// - The caller must be an admin, verified via base44.auth.me() on every call.
// - A role submitted by the frontend is never trusted without this check.
// - Base44 remains the single source of truth for roles; Supabase only holds a
//   non-authoritative snapshot. We update Base44 FIRST and only sync the
//   snapshot after that succeeds.
// - We never change email, identity, passwords, or tokens.
// - Last-admin guard (best-effort via profile snapshots) prevents demoting the
//   only remaining admin.
const ROLES = ['admin', 'coordinator', 'community_leader', 'researcher', 'user'];

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    let body = {};
    try { body = await req.json() || {}; } catch { body = {}; }
    const action = body.action;

    if (action === 'list') {
      const users = await listAllActiveProfiles(base44);
      return Response.json({ users });
    }

    if (action === 'updateRole') {
      const target_user_id = body.target_user_id ? String(body.target_user_id) : '';
      const new_role = body.new_role ? String(body.new_role) : '';
      if (!target_user_id) {
        return Response.json({ error: 'target_user_id is required' }, { status: 400 });
      }
      if (!ROLES.includes(new_role)) {
        return Response.json({ error: 'Invalid role' }, { status: 400 });
      }

      // Read the target's current authoritative role from Base44.
      let target;
      try {
        target = await base44.asServiceRole.entities.User.get(target_user_id);
      } catch (e) {
        return Response.json({ error: 'User not found' }, { status: 404 });
      }
      if (!target || !target.id) {
        return Response.json({ error: 'User not found' }, { status: 404 });
      }
      const currentRole = target.role || null;

      // Last-admin guard: prevent demoting the only remaining admin.
      if (currentRole === 'admin' && new_role !== 'admin') {
        const adminCount = await countAdminProfiles(base44);
        if (adminCount <= 1) {
          return Response.json({
            error: 'Cannot remove the last administrator. Promote another user to admin first.',
          }, { status: 400 });
        }
      }

      // 1) Update the authoritative Base44 role.
      await base44.asServiceRole.entities.User.update(target_user_id, { role: new_role });

      // 2) Only after that succeeds, sync the non-authoritative snapshot.
      const profile = await upsertProfileForTarget(base44, {
        id: target.id,
        email: target.email,
        full_name: target.full_name,
        role: new_role,
      });

      return Response.json({
        ok: true,
        user: { id: target.id, email: target.email, previous_role: currentRole, new_role },
        profile,
      });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
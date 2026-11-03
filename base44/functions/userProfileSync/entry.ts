import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { syncUserProfile } from '../../shared/userProfiles.ts';

// Sync the authenticated Base44 user's application profile into Supabase
// (rose_user_profiles). Base44 remains the auth/role source of truth; this
// table stores only non-secret profile metadata.
//
// Request body: { display_name?: string, overwrite?: boolean }
// - No args / overwrite=false: backfill — create the row if missing, never
//   overwrite an existing display_name. Called on sign-in for existing users.
// - display_name + overwrite=true: set the display_name (used at registration).
//
// Identity (base44_user_id, email, role) is always derived from the
// authenticated session via base44.auth.me() — never from the request body.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const profile = await syncUserProfile(base44, user, {
      overwriteName: !!body.overwrite,
      displayName: body.display_name || null,
    });
    return Response.json({ profile });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
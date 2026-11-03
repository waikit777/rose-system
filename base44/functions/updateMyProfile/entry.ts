import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { syncUserProfile, normalizeGender, validateAvatarUrl } from '../../shared/userProfiles.ts';

// Lets any authenticated user update their OWN profile in rose_user_profiles:
// display name, optional gender, and a profile photo reference. The
// base44_user_id is always derived from the authenticated Base44 session — a
// client-supplied user id is never read, so one user can never change another's
// profile. Only the fields present in the request body are modified; email, role
// and authentication credentials are never written here (the row's email/role
// are merely re-projected from the session). A profile photo is accepted only as
// an image URL on ROSE storage — never image bytes, and no passwords, tokens or
// secrets are read or written.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body = {};
    try { body = await req.json() || {}; } catch { body = {}; }

    const opts = { overwriteName: false };

    if (body.display_name !== undefined) {
      const display_name = String(body.display_name ?? '').trim();
      if (!display_name) {
        return Response.json({ error: 'Display name cannot be empty' }, { status: 400 });
      }
      if (display_name.length > 100) {
        return Response.json({ error: 'Display name must be 100 characters or fewer' }, { status: 400 });
      }
      opts.overwriteName = true;
      opts.displayName = display_name;
    }

    if (body.gender !== undefined) {
      const gender = normalizeGender(body.gender);
      if (gender === null) {
        return Response.json({ error: 'Choose one of the listed gender options' }, { status: 400 });
      }
      opts.gender = gender; // '' means "not specified"
    }

    if (body.avatar_url !== undefined) {
      const checked = validateAvatarUrl(body.avatar_url);
      if (!checked.ok) return Response.json({ error: checked.error }, { status: 400 });
      opts.avatarUrl = checked.value; // null removes the photo
    }

    if (!opts.overwriteName && opts.gender === undefined && opts.avatarUrl === undefined) {
      return Response.json({ error: 'Nothing to update' }, { status: 400 });
    }

    const profile = await syncUserProfile(base44, user, opts);
    return Response.json({ profile });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}